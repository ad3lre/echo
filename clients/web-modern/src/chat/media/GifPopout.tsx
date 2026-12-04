import { Heart, Star } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  GIF_BROWSE_CATEGORIES,
  IMAGE_BROWSE_CATEGORIES,
  categoryPreviewUrls,
  gifCategoryBySlug,
  gifsForCategory,
  imageCategoryBySlug,
  imagesForCategory,
  searchMockGifs,
  searchMockImages,
} from './mockCatalog';
import type {
  MediaBrowseCategory,
  MediaFavorite,
  MediaItem,
  MediaTab,
} from './types';
import { mediaItemToFavorite, useMediaFavorites } from './useMediaFavorites';
import './gif-popout.css';

type GifPopoutProps = {
  open: boolean;
  anchorEl: HTMLElement | null;
  placement?: 'up' | 'down';
  onClose: () => void;
  onInsertGif: (url: string, title?: string) => void;
  onInsertImage: (url: string, title?: string) => void;
};

function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

function useDebouncedValue(value: string, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

function StarBtn({
  favorited,
  active,
  label,
  onClick,
}: {
  favorited: boolean;
  active: boolean;
  label: string;
  onClick: (event: ReactMouseEvent) => void;
}) {
  return (
    <button
      type="button"
      className={`gif-pop-star ${favorited ? 'is-on' : ''} ${active ? 'is-active' : ''}`}
      aria-label={label}
      onClick={onClick}
    >
      <Star
        className="gif-pop-star-icon"
        strokeWidth={1.75}
        fill={favorited ? 'currentColor' : 'none'}
      />
    </button>
  );
}

function CategoryTile({
  name,
  previewUrls,
  emoji,
  square,
  onClick,
  emptyIcon,
}: {
  name: string;
  previewUrls: string[];
  emoji?: string;
  square?: boolean;
  onClick: () => void;
  emptyIcon?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`gif-pop-cat ${square ? 'is-square' : ''}`}
      onClick={onClick}
    >
      {previewUrls.length > 0 ? (
        previewUrls.map((url, index) => (
          <img
            key={`${name}-${index}`}
            className={`gif-pop-cat-img ${index === 1 ? 'is-blend' : ''}`}
            src={url}
            alt=""
            loading="lazy"
            draggable={false}
          />
        ))
      ) : emptyIcon ? (
        <span className="gif-pop-cat-empty">{emptyIcon}</span>
      ) : (
        <span className="gif-pop-cat-emoji" aria-hidden>
          {emoji}
        </span>
      )}
      <span className="gif-pop-cat-label">{name}</span>
    </button>
  );
}

function MediaTile({
  item,
  favorited,
  hovered,
  reducedMotion,
  onHover,
  onLeave,
  onSelect,
  onToggleFavorite,
}: {
  item: MediaItem;
  favorited: boolean;
  hovered: boolean;
  reducedMotion: boolean;
  onHover: () => void;
  onLeave: () => void;
  onSelect: () => void;
  onToggleFavorite: (event: ReactMouseEvent) => void;
}) {
  const showAnim =
    item.kind === 'gif' &&
    !reducedMotion &&
    hovered &&
    item.previewUrl !== item.thumbUrl;
  const src =
    item.kind === 'gif' && !reducedMotion && hovered
      ? item.previewUrl
      : item.thumbUrl;

  return (
    <div
      className={`gif-pop-tile ${item.kind === 'image' ? 'is-square' : ''}`}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onFocusCapture={onHover}
      onBlurCapture={onLeave}
    >
      <button
        type="button"
        role="menuitem"
        className="gif-pop-tile-btn"
        title={item.title}
        onClick={onSelect}
      >
        <img
          className="gif-pop-tile-img"
          src={showAnim ? item.previewUrl : src}
          alt={item.title}
          loading="lazy"
        />
      </button>
      <StarBtn
        favorited={favorited}
        active={hovered}
        label={favorited ? 'Remove from favorites' : 'Add to favorites'}
        onClick={onToggleFavorite}
      />
    </div>
  );
}

export function GifPopout({
  open,
  anchorEl,
  placement = 'up',
  onClose,
  onInsertGif,
  onInsertImage,
}: GifPopoutProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({
    position: 'fixed',
    left: 0,
    top: 0,
    zIndex: 120,
  });
  const [activeTab, setActiveTab] = useState<MediaTab>('gif');
  const [browseKind, setBrowseKind] = useState<'gif' | 'image'>('gif');
  const [gifQuery, setGifQuery] = useState('');
  const [imageQuery, setImageQuery] = useState('');
  const [gifView, setGifView] = useState<'categories' | 'results'>(
    'categories',
  );
  const [imageView, setImageView] = useState<'categories' | 'results'>(
    'categories',
  );
  const [gifCategorySlug, setGifCategorySlug] = useState<string | null>(null);
  const [imageCategorySlug, setImageCategorySlug] = useState<string | null>(
    null,
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();
  const { gifFavorites, imageFavorites, isFavorite, toggleFavorite } =
    useMediaFavorites();

  const debouncedGifQuery = useDebouncedValue(gifQuery);
  const debouncedImageQuery = useDebouncedValue(imageQuery);

  const activeGifCategory = gifCategorySlug
    ? (gifCategoryBySlug(gifCategorySlug) ?? null)
    : null;
  const activeImageCategory = imageCategorySlug
    ? (imageCategoryBySlug(imageCategorySlug) ?? null)
    : null;

  const gifResults = useMemo(() => {
    const trimmed = debouncedGifQuery.trim();
    if (gifCategorySlug) {
      const cat = gifCategoryBySlug(gifCategorySlug);
      const seeded = (cat?.query ?? '').trim();
      if (!trimmed || trimmed === seeded) {
        return gifsForCategory(gifCategorySlug);
      }
    }
    return searchMockGifs(trimmed);
  }, [debouncedGifQuery, gifCategorySlug]);

  const imageResults = useMemo(() => {
    const trimmed = debouncedImageQuery.trim();
    if (imageCategorySlug) {
      const cat = imageCategoryBySlug(imageCategorySlug);
      const seeded = (cat?.query ?? '').trim();
      if (!trimmed || trimmed === seeded) {
        return imagesForCategory(imageCategorySlug);
      }
    }
    return searchMockImages(trimmed);
  }, [debouncedImageQuery, imageCategorySlug]);

  const favoritesForBrowse =
    browseKind === 'gif' ? gifFavorites : imageFavorites;
  const gifFavoritePreviewUrls = gifFavorites
    .slice(0, 2)
    .map((row) => row.thumbUrl || row.url);
  const imageFavoritePreviewUrls = imageFavorites
    .slice(0, 2)
    .map((row) => row.thumbUrl || row.url);

  const updatePosition = useCallback(() => {
    const anchor = anchorEl;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const pad = 8;
    const gap = 8;
    const width = Math.min(400, window.innerWidth - pad * 2);
    const height =
      panelRef.current?.getBoundingClientRect().height ??
      Math.min(window.innerHeight * 0.55, 416);
    let left = rect.right - width;
    left = Math.max(pad, Math.min(left, window.innerWidth - width - pad));
    let top =
      placement === 'down' ? rect.bottom + gap : rect.top - height - gap;
    if (placement === 'up' && top < pad) {
      top = Math.min(rect.bottom + gap, window.innerHeight - height - pad);
    } else if (
      placement === 'down' &&
      top + height > window.innerHeight - pad
    ) {
      top = Math.max(pad, rect.top - height - gap);
    }
    top = Math.max(pad, Math.min(top, window.innerHeight - height - pad));
    setStyle({
      position: 'fixed',
      left: Math.round(left),
      top: Math.round(top),
      width: Math.round(width),
      zIndex: 120,
    });
  }, [anchorEl, placement]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(raf);
  }, [
    open,
    updatePosition,
    activeTab,
    gifView,
    imageView,
    gifResults.length,
    imageResults.length,
    favoritesForBrowse.length,
  ]);

  useEffect(() => {
    if (!open) return;
    const onResize = () => updatePosition();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    window.visualViewport?.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('scroll', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
      window.visualViewport?.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('scroll', onResize);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (anchorEl?.contains(target)) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer, true);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer, true);
    };
  }, [open, onClose, anchorEl]);

  useEffect(() => {
    if (!open) return;
    setActiveTab('gif');
    setBrowseKind('gif');
    setGifQuery('');
    setImageQuery('');
    setGifView('categories');
    setImageView('categories');
    setGifCategorySlug(null);
    setImageCategorySlug(null);
    setHoveredId(null);
  }, [open]);

  useEffect(() => {
    const trimmed = gifQuery.trim();
    if (!trimmed) {
      if (!gifCategorySlug) setGifView('categories');
      return;
    }
    setGifView('results');
  }, [gifQuery, gifCategorySlug]);

  useEffect(() => {
    const trimmed = imageQuery.trim();
    if (!trimmed) {
      if (!imageCategorySlug) setImageView('categories');
      return;
    }
    setImageView('results');
  }, [imageQuery, imageCategorySlug]);

  if (!open) return null;

  const setTab = (tab: MediaTab) => {
    if (tab === 'gif' || tab === 'image') setBrowseKind(tab);
    setActiveTab(tab);
    if (tab === 'gif') {
      setGifView(gifQuery.trim() ? 'results' : 'categories');
    }
    if (tab === 'image') {
      setImageView(imageQuery.trim() ? 'results' : 'categories');
    }
  };

  const openGifCategory = (cat: MediaBrowseCategory) => {
    setGifCategorySlug(cat.slug);
    setGifView('results');
    setGifQuery(cat.query);
  };

  const openImageCategory = (cat: MediaBrowseCategory) => {
    setImageCategorySlug(cat.slug);
    setImageView('results');
    setImageQuery(cat.query);
  };

  const backToGifCategories = () => {
    setGifQuery('');
    setGifView('categories');
    setGifCategorySlug(null);
  };

  const backToImageCategories = () => {
    setImageQuery('');
    setImageView('categories');
    setImageCategorySlug(null);
  };

  const insertFavorite = (fav: MediaFavorite) => {
    if (fav.kind === 'gif') onInsertGif(fav.url, fav.title);
    else onInsertImage(fav.url, fav.title);
  };

  return createPortal(
    <div
      ref={panelRef}
      className="gif-popout"
      style={style}
      role="menu"
      data-chat-insert-popout
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="gif-pop-inner">
        <div className="gif-pop-tabs" role="tablist" aria-label="Media type">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'gif'}
            className={`gif-pop-tab ${activeTab === 'gif' ? 'is-active' : ''}`}
            onClick={() => setTab('gif')}
          >
            GIFs
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'image'}
            className={`gif-pop-tab ${activeTab === 'image' ? 'is-active' : ''}`}
            onClick={() => setTab('image')}
          >
            Images
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'favorites'}
            className={`gif-pop-tab is-icon ${activeTab === 'favorites' ? 'is-active' : ''}`}
            aria-label="Favorites"
            title={browseKind === 'gif' ? 'Favorite GIFs' : 'Favorite images'}
            onClick={() => setTab('favorites')}
          >
            <Heart className="gif-pop-tab-heart" strokeWidth={2} />
          </button>
        </div>

        {activeTab === 'favorites' ? (
          <div className="gif-pop-scroll">
            {favoritesForBrowse.length === 0 ? (
              <div className="gif-pop-empty">
                <Heart className="gif-pop-empty-icon" strokeWidth={1.75} />
                <p className="gif-pop-empty-title">No favorites yet</p>
                <p className="gif-pop-empty-copy">
                  {browseKind === 'gif'
                    ? 'Star GIFs to save them here'
                    : 'Star images to save them here'}
                </p>
              </div>
            ) : (
              <div className="gif-pop-grid">
                {favoritesForBrowse.map((fav) => (
                  <div
                    key={fav.id}
                    className={`gif-pop-tile ${fav.kind === 'image' ? 'is-square' : ''}`}
                    onMouseEnter={() => setHoveredId(fav.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className="gif-pop-tile-btn"
                      title={fav.title}
                      onClick={() => insertFavorite(fav)}
                    >
                      <img
                        className="gif-pop-tile-img"
                        src={
                          fav.kind === 'gif' &&
                          !reducedMotion &&
                          hoveredId === fav.id &&
                          fav.previewUrl
                            ? fav.previewUrl
                            : fav.thumbUrl
                        }
                        alt={fav.title}
                        loading="lazy"
                      />
                    </button>
                    <StarBtn
                      favorited
                      active={hoveredId === fav.id}
                      label="Remove from favorites"
                      onClick={(event) => {
                        event.stopPropagation();
                        event.preventDefault();
                        toggleFavorite(fav);
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {activeTab === 'gif' ? (
          <>
            {activeGifCategory ? (
              <button
                type="button"
                className="gif-pop-back"
                onClick={backToGifCategories}
              >
                ← {activeGifCategory.name}
              </button>
            ) : null}
            <input
              type="text"
              className="gif-pop-search"
              value={gifQuery}
              placeholder="Search GIFs"
              aria-label="Search GIFs"
              onChange={(event) => {
                setGifQuery(event.target.value);
                if (!event.target.value.trim()) setGifCategorySlug(null);
              }}
            />
            {gifView === 'categories' && !gifQuery.trim() ? (
              <div className="gif-pop-scroll">
                <div className="gif-pop-grid">
                  <CategoryTile
                    name="Favorites"
                    previewUrls={gifFavoritePreviewUrls}
                    onClick={() => setTab('favorites')}
                    emptyIcon={
                      <Heart className="gif-pop-cat-heart" strokeWidth={1.75} />
                    }
                  />
                  {GIF_BROWSE_CATEGORIES.map((cat) => (
                    <CategoryTile
                      key={cat.slug}
                      name={cat.name}
                      emoji={cat.navEmoji}
                      previewUrls={categoryPreviewUrls('gif', cat.slug)}
                      onClick={() => openGifCategory(cat)}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="gif-pop-scroll">
                {gifResults.length === 0 ? (
                  <div className="gif-pop-empty">
                    <p className="gif-pop-empty-title">No GIFs found</p>
                    <p className="gif-pop-empty-copy">
                      Try another search or category
                    </p>
                  </div>
                ) : (
                  <div className="gif-pop-grid">
                    {gifResults.map((item) => {
                      const fav = mediaItemToFavorite(item);
                      return (
                        <MediaTile
                          key={item.id}
                          item={item}
                          favorited={isFavorite(fav.id)}
                          hovered={hoveredId === item.id}
                          reducedMotion={reducedMotion}
                          onHover={() => setHoveredId(item.id)}
                          onLeave={() => setHoveredId(null)}
                          onSelect={() => onInsertGif(item.url, item.title)}
                          onToggleFavorite={(event) => {
                            event.stopPropagation();
                            event.preventDefault();
                            toggleFavorite(fav);
                          }}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        ) : null}

        {activeTab === 'image' ? (
          <>
            {activeImageCategory ? (
              <button
                type="button"
                className="gif-pop-back"
                onClick={backToImageCategories}
              >
                ← {activeImageCategory.name}
              </button>
            ) : null}
            <input
              type="text"
              className="gif-pop-search"
              value={imageQuery}
              placeholder="Search images"
              aria-label="Search images"
              onChange={(event) => {
                setImageQuery(event.target.value);
                if (!event.target.value.trim()) setImageCategorySlug(null);
              }}
            />
            {imageView === 'categories' && !imageQuery.trim() ? (
              <div className="gif-pop-scroll">
                <div className="gif-pop-grid">
                  <CategoryTile
                    name="Favorites"
                    square
                    previewUrls={imageFavoritePreviewUrls}
                    onClick={() => setTab('favorites')}
                    emptyIcon={
                      <Heart className="gif-pop-cat-heart" strokeWidth={1.75} />
                    }
                  />
                  {IMAGE_BROWSE_CATEGORIES.map((cat) => (
                    <CategoryTile
                      key={cat.slug}
                      name={cat.name}
                      emoji={cat.navEmoji}
                      square
                      previewUrls={categoryPreviewUrls('image', cat.slug, 1)}
                      onClick={() => openImageCategory(cat)}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="gif-pop-scroll">
                {imageResults.length === 0 ? (
                  <div className="gif-pop-empty">
                    <p className="gif-pop-empty-title">No images found</p>
                    <p className="gif-pop-empty-copy">
                      Try another search or category
                    </p>
                  </div>
                ) : (
                  <div className="gif-pop-grid">
                    {imageResults.map((item) => {
                      const fav = mediaItemToFavorite(item);
                      return (
                        <MediaTile
                          key={item.id}
                          item={item}
                          favorited={isFavorite(fav.id)}
                          hovered={hoveredId === item.id}
                          reducedMotion={reducedMotion}
                          onHover={() => setHoveredId(item.id)}
                          onLeave={() => setHoveredId(null)}
                          onSelect={() => onInsertImage(item.url, item.title)}
                          onToggleFavorite={(event) => {
                            event.stopPropagation();
                            event.preventDefault();
                            toggleFavorite(fav);
                          }}
                        />
                      );
                    })}
                  </div>
                )}
                {imageResults.length > 0 ? (
                  <p className="gif-pop-credit">Seeded catalog · demo media</p>
                ) : null}
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
