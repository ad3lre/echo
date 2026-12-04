import { RotateCcw, Search, Smile, Sparkles, X } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { ChannelGlyph } from '../channel-icons/ChannelGlyph';
import {
  curatedIcons,
  ensureIconCatalogLoaded,
  isCatalogLoaded,
  isDefaultTextChannelIconKey,
  makeEmojiIconKey,
  searchIconCatalog,
  type ChannelKindForIcon,
  type IconCatalogEntry,
} from '../channel-icons';
import {
  ensureEmojiCategoriesLoaded,
  getEmojiCategories,
  searchEmojis,
} from '../chat/emoji/emojiData';
import type { EmojiEntry } from '../chat/emoji/emojiTypes';
import './channel-icon-picker.css';

type ChannelIconPickerProps = {
  name: string;
  kind: ChannelKindForIcon;
  iconKey: string;
  onChange: (iconKey: string) => void;
  /** Compact trigger for create-channel name row. */
  compact?: boolean;
};

type PopTab = 'icons' | 'emoji';

function curatedFallbackEntries(): IconCatalogEntry[] {
  return (Object.entries(curatedIcons) as [string, string][]).map(
    ([id, url]) => ({
      id,
      url,
      label: id,
    }),
  );
}

export function ChannelIconPicker({
  name,
  kind,
  iconKey,
  onChange,
  compact = false,
}: ChannelIconPickerProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<PopTab>('icons');
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [emojiReady, setEmojiReady] = useState(false);
  const [catalogReady, setCatalogReady] = useState(() => isCatalogLoaded());
  const [pos, setPos] = useState<CSSProperties>({});
  const panelRef = useRef<HTMLDivElement>(null);

  const trimmedKey = iconKey.trim();
  const atTextDefault =
    kind !== 'voice' && isDefaultTextChannelIconKey(trimmedKey);

  useEffect(() => {
    if (!query.trim()) {
      setDebounced('');
      return;
    }
    const t = setTimeout(() => setDebounced(query), 140);
    return () => clearTimeout(t);
  }, [query]);

  useLayoutEffect(() => {
    if (!open) return;
    setQuery('');
    setDebounced('');
    setTab('icons');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void ensureIconCatalogLoaded()
      .then(() => {
        if (!cancelled) setCatalogReady(true);
      })
      .catch(() => {
        if (!cancelled) setCatalogReady(isCatalogLoaded());
      });
    void ensureEmojiCategoriesLoaded()
      .then(() => {
        if (!cancelled) setEmojiReady(true);
      })
      .catch(() => {
        if (!cancelled) setEmojiReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const updatePos = () => {
    const anchor = triggerRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = Math.min(360, window.innerWidth - 16);
    const height = Math.min(380, window.innerHeight - 24);
    let left = rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    let top = rect.bottom + 8;
    if (top + height > window.innerHeight - 8) {
      top = Math.max(8, rect.top - height - 8);
    }
    setPos({
      position: 'fixed',
      left: Math.round(left),
      top: Math.round(top),
      width: Math.round(width),
      maxHeight: height,
      /* Above .cs-root (160) — same band as SoftSelect. */
      zIndex: 180,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePos();
    const onScroll = (event: Event) => {
      const t = event.target;
      if (t instanceof Node && panelRef.current?.contains(t)) return;
      updatePos();
    };
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, tab, emojiReady]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const iconHits = useMemo(() => {
    const hits = catalogReady
      ? searchIconCatalog(debounced, debounced ? 120 : 96)
      : [];
    if (hits.length > 0) return hits;
    const fallback = curatedFallbackEntries();
    const q = debounced.trim().toLowerCase();
    if (!q) return fallback;
    return fallback.filter((entry) =>
      `${entry.label} ${entry.id}`.toLowerCase().includes(q),
    );
  }, [debounced, open, catalogReady]);

  const emojiHits = useMemo(() => {
    if (!emojiReady) return [];
    if (debounced) return searchEmojis(debounced, 80);
    const cats = getEmojiCategories();
    const out: EmojiEntry[] = [];
    for (const cat of cats) {
      for (const e of cat.emojis.slice(0, 24)) {
        out.push(e);
        if (out.length >= 96) return out;
      }
    }
    return out;
  }, [emojiReady, debounced]);

  const glyph = (
    <ChannelGlyph
      channel={{
        name,
        type: kind,
        // Keep empty / hashtag as the real # default — don't substitute "message".
        iconKey:
          kind === 'forum'
            ? trimmedKey || 'messageAlt'
            : atTextDefault
              ? undefined
              : trimmedKey || undefined,
      }}
      size={compact ? 18 : 22}
    />
  );

  const popover = open
    ? createPortal(
        <div
          ref={panelRef}
          className="cip-pop"
          style={pos}
          role="dialog"
          aria-label="Channel icon picker"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="cip-pop-head">
            <div className="cip-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'icons'}
                className={`cip-tab${tab === 'icons' ? ' is-active' : ''}`}
                onClick={() => setTab('icons')}
              >
                <Sparkles strokeWidth={2} /> Icons
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'emoji'}
                className={`cip-tab${tab === 'emoji' ? ' is-active' : ''}`}
                onClick={() => setTab('emoji')}
              >
                <Smile strokeWidth={2} /> Emoji
              </button>
            </div>
            <button
              type="button"
              className="cip-close"
              aria-label="Close"
              onClick={() => setOpen(false)}
            >
              <X strokeWidth={2.25} />
            </button>
          </div>
          <label className="cip-search">
            <Search strokeWidth={2} />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'icons' ? 'Search Echo icons' : 'Search emoji'
              }
            />
          </label>
          <div className="cip-body">
            {tab === 'icons' ? (
              <div className="cip-grid">
                {iconHits.map((entry) => {
                  const stem = entry.id.replace(/\.svg$/i, '');
                  const isHashtagEntry = stem.toLowerCase() === 'hashtag';
                  const selected =
                    trimmedKey === entry.id ||
                    trimmedKey === stem ||
                    (atTextDefault && isHashtagEntry);
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      className={`cip-cell${selected ? ' is-active' : ''}`}
                      title={entry.label}
                      aria-label={entry.label}
                      onClick={() => {
                        // Persist the real default as empty so the shell shows Lucide #.
                        if (isHashtagEntry) {
                          onChange('');
                        } else {
                          onChange(entry.id);
                        }
                        setOpen(false);
                      }}
                    >
                      <img
                        className="cip-cell-img is-invert"
                        src={entry.url}
                        alt=""
                        draggable={false}
                      />
                    </button>
                  );
                })}
                {iconHits.length === 0 ? (
                  <p className="cip-empty">No icons match.</p>
                ) : null}
              </div>
            ) : !emojiReady ? (
              <p className="cip-empty">Loading emoji…</p>
            ) : (
              <div className="cip-grid">
                {emojiHits.map((entry) => (
                  <button
                    key={entry.slug}
                    type="button"
                    className="cip-cell"
                    title={entry.name}
                    aria-label={entry.name}
                    onClick={() => {
                      onChange(makeEmojiIconKey(entry.emoji));
                      setOpen(false);
                    }}
                    dangerouslySetInnerHTML={{ __html: entry.html }}
                  />
                ))}
                {emojiHits.length === 0 ? (
                  <p className="cip-empty">No emoji match.</p>
                ) : null}
              </div>
            )}
          </div>
        </div>,
        document.body,
      )
    : null;

  if (compact) {
    return (
      <div className="cip cip-compact">
        <button
          ref={triggerRef}
          type="button"
          className="cip-compact-trigger"
          aria-label="Change channel icon"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen((v) => !v)}
        >
          {glyph}
        </button>
        {popover}
      </div>
    );
  }

  return (
    <div className="cip">
      <span className="cs-field-label">Channel icon</span>
      <div className="cip-card">
        <button
          ref={triggerRef}
          type="button"
          className="cip-trigger"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen((v) => !v)}
        >
          {glyph}
          <span className="cip-trigger-copy">
            <strong>Change icon</strong>
            <span>Echo icons or emoji</span>
          </span>
        </button>
        {trimmedKey && !atTextDefault ? (
          <button
            type="button"
            className="cip-reset"
            aria-label="Reset channel icon"
            title="Reset"
            onClick={() => onChange('')}
          >
            <RotateCcw strokeWidth={2.25} aria-hidden />
          </button>
        ) : null}
      </div>
      {popover}
    </div>
  );
}
