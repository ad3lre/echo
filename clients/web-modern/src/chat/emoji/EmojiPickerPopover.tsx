import { Search, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  ensureEmojiCategoriesLoaded,
  getEmojiCategories,
  searchEmojis,
} from './emojiData';
import type { EmojiCategory, EmojiEntry } from './emojiTypes';
import {
  addRecentlyUsed,
  getRecentlyUsedEntries,
  subscribeRecentlyUsed,
} from './recentlyUsed';

type EmojiPickerPopoverProps = {
  open: boolean;
  anchorEl: HTMLElement | null;
  placement?: 'up' | 'down';
  customCategories?: EmojiCategory[];
  customSearchEntries?: EmojiEntry[];
  onSelect: (emoji: string) => void;
  onClose: () => void;
};

const GRID_COLS = 8;
const PHASE1 = 8;
const POPOUT_MAX_HEIGHT = 420;

export function EmojiPickerPopover({
  open,
  anchorEl,
  placement = 'up',
  customCategories = [],
  customSearchEntries = [],
  onSelect,
  onClose,
}: EmojiPickerPopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [categories, setCategories] = useState<EmojiCategory[]>([]);
  const [recentTick, setRecentTick] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  /** Skip scroll-spy briefly after a nav click so smooth scroll doesn't thrash. */
  const ignoreSpyUntil = useRef(0);
  /** Last visible anchor box — message action buttons hide on unhover (0×0). */
  const lastAnchorRect = useRef<DOMRect | null>(null);
  const [pos, setPos] = useState<CSSProperties>({
    position: 'fixed',
    left: 0,
    top: 0,
    visibility: 'hidden',
    zIndex: 120,
  });

  useEffect(() => {
    if (!open) {
      lastAnchorRect.current = null;
      return;
    }
    setQuery('');
    setDebounced('');
    setExpanded(false);
    setReady(false);
    let cancelled = false;
    void ensureEmojiCategoriesLoaded().then(() => {
      if (cancelled) return;
      setCategories(getEmojiCategories());
      setReady(true);
      requestAnimationFrame(() => setExpanded(true));
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => subscribeRecentlyUsed(() => setRecentTick((n) => n + 1)), []);

  useEffect(() => {
    if (!query.trim()) {
      setDebounced('');
      return;
    }
    const t = setTimeout(() => setDebounced(query), 150);
    return () => clearTimeout(t);
  }, [query]);

  const updatePosition = useCallback(
    (event?: Event) => {
      // Scrolling inside the picker must not re-anchor (was causing jumpiness).
      if (event) {
        const target = event.target;
        if (target instanceof Node && panelRef.current?.contains(target)) {
          return;
        }
      }

      const anchor = anchorEl;
      const panel = panelRef.current;
      if (!anchor) return;

      let rect = anchor.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) {
        // Hover action bar collapsed — keep the last good spot.
        if (!lastAnchorRect.current) return;
        rect = lastAnchorRect.current;
      } else {
        lastAnchorRect.current = rect;
      }

      const pad = 8;
      const gap = 8;
      const width = Math.min(360, window.innerWidth - pad * 2);
      const measured =
        panel?.getBoundingClientRect().height || POPOUT_MAX_HEIGHT;
      const height = Math.min(POPOUT_MAX_HEIGHT, measured);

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

      const next: CSSProperties = {
        position: 'fixed',
        left: Math.round(left),
        top: Math.round(top),
        width: Math.round(width),
        maxHeight: POPOUT_MAX_HEIGHT,
        zIndex: 120,
        visibility: 'visible',
      };
      setPos((prev) =>
        prev.left === next.left &&
        prev.top === next.top &&
        prev.width === next.width &&
        prev.visibility === next.visibility
          ? prev
          : next,
      );
    },
    [anchorEl, placement],
  );

  useLayoutEffect(() => {
    if (!open || !anchorEl) return;
    updatePosition();
    const raf = requestAnimationFrame(() => updatePosition());
    const onScroll = (event: Event) => updatePosition(event);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', onScroll, true);
    window.visualViewport?.addEventListener('resize', updatePosition);
    window.visualViewport?.addEventListener('scroll', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', onScroll, true);
      window.visualViewport?.removeEventListener('resize', updatePosition);
      window.visualViewport?.removeEventListener('scroll', onScroll);
    };
  }, [
    open,
    anchorEl,
    updatePosition,
    ready,
    expanded,
    debounced,
    categories.length,
    recentTick,
  ]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (anchorEl?.contains(target)) return;
      onClose();
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, anchorEl, onClose]);

  const recent = useMemo(() => {
    void recentTick;
    return getRecentlyUsedEntries();
  }, [recentTick]);

  const searchHits = useMemo(() => {
    if (!debounced) return [];
    const q = debounced.trim().toLowerCase();
    const custom = customSearchEntries.filter((row) =>
      `${row.name} ${row.slug}`.toLowerCase().includes(q),
    );
    const unicode = searchEmojis(debounced);
    const merged = [...custom];
    const seen = new Set(custom.map((row) => row.emoji));
    for (const row of unicode) {
      if (seen.has(row.emoji)) continue;
      merged.push(row);
    }
    return merged;
  }, [debounced, categories, customSearchEntries]);

  const browsing = useMemo(() => {
    const list: EmojiCategory[] = [];
    if (recent.length) {
      list.push({
        name: 'Frequently Used',
        slug: 'recent',
        navIconHtml: recent[0]?.html ?? '',
        emojis: recent,
      });
    }
    for (const cat of customCategories) list.push(cat);
    for (const cat of categories) list.push(cat);
    return list;
  }, [categories, customCategories, recent]);

  const updateActiveFromScroll = useCallback(() => {
    if (Date.now() < ignoreSpyUntil.current) return;
    const root = bodyRef.current;
    if (!root || browsing.length === 0) return;
    const rootRect = root.getBoundingClientRect();
    const viewTop = rootRect.top + 36;
    let active: string | null = null;
    for (const cat of browsing) {
      const section = root.querySelector<HTMLElement>(
        `[data-emoji-cat="${cat.slug}"]`,
      );
      if (!section) continue;
      const rect = section.getBoundingClientRect();
      if (rect.top <= viewTop && rect.bottom >= rootRect.top) {
        active = cat.slug;
      }
    }
    setActiveSlug(active ?? browsing[0]?.slug ?? null);
  }, [browsing]);

  useEffect(() => {
    if (!open || !ready || debounced) return;
    const root = bodyRef.current;
    if (!root) return;
    updateActiveFromScroll();
    const onScroll = () => updateActiveFromScroll();
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => root.removeEventListener('scroll', onScroll);
  }, [open, ready, debounced, expanded, browsing, updateActiveFromScroll]);

  useEffect(() => {
    if (!activeSlug || !navRef.current) return;
    const btn = navRef.current.querySelector<HTMLElement>(
      `[data-emoji-nav="${activeSlug}"]`,
    );
    btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeSlug]);

  if (!open) return null;

  function pick(entry: EmojiEntry) {
    addRecentlyUsed(entry);
    onSelect(entry.emoji);
  }

  function onSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && searchHits[0]) {
      event.preventDefault();
      pick(searchHits[0]);
    }
  }

  function scrollTo(slug: string) {
    const node = bodyRef.current?.querySelector(`[data-emoji-cat="${slug}"]`);
    ignoreSpyUntil.current = Date.now() + 450;
    setActiveSlug(slug);
    node?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  return createPortal(
    <div
      ref={panelRef}
      className="ch-emoji-pop"
      style={pos}
      role="dialog"
      aria-label="Emoji picker"
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="ch-emoji-pop-head">
        <label className="ch-emoji-search">
          <Search className="ch-emoji-search-icon" strokeWidth={2} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onSearchKey}
            placeholder="Find the perfect emoji"
            aria-label="Search emoji"
          />
        </label>
        <button
          type="button"
          className="ch-emoji-pop-close"
          aria-label="Close emoji picker"
          onClick={onClose}
        >
          <X strokeWidth={2.25} />
        </button>
      </div>

      <div className="ch-emoji-pop-main">
        {!ready || debounced ? null : (
          <nav
            ref={navRef}
            className="ch-emoji-nav"
            aria-label="Emoji categories"
          >
            {browsing.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                data-emoji-nav={cat.slug}
                className={`ch-emoji-nav-btn${activeSlug === cat.slug ? ' is-active' : ''}`}
                title={cat.name}
                aria-label={cat.name}
                aria-current={activeSlug === cat.slug ? 'true' : undefined}
                onClick={() => scrollTo(cat.slug)}
                dangerouslySetInnerHTML={{ __html: cat.navIconHtml || '•' }}
              />
            ))}
          </nav>
        )}

        {!ready ? (
          <div className="ch-emoji-pop-loading">Loading emoji…</div>
        ) : debounced ? (
          <div className="ch-emoji-pop-body">
            <p className="ch-emoji-section-label">Search results</p>
            <div className="ch-emoji-grid">
              {searchHits.map((entry) => (
                <EmojiCell key={entry.slug} entry={entry} onPick={pick} />
              ))}
              {searchHits.length === 0 ? (
                <p className="ch-emoji-empty">No emoji match that search.</p>
              ) : null}
            </div>
          </div>
        ) : (
          <div ref={bodyRef} className="ch-emoji-pop-body">
            {browsing.map((cat, index) => {
              const limit =
                !expanded && index === (recent.length ? 1 : 0)
                  ? PHASE1
                  : undefined;
              const emojis =
                limit != null ? cat.emojis.slice(0, limit) : cat.emojis;
              return (
                <section
                  key={cat.slug}
                  data-emoji-cat={cat.slug}
                  className="ch-emoji-section"
                >
                  <p className="ch-emoji-section-label">{cat.name}</p>
                  <div className="ch-emoji-grid">
                    {emojis.map((entry) => (
                      <EmojiCell
                        key={`${cat.slug}-${entry.slug}`}
                        entry={entry}
                        onPick={pick}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
      <style>{`.ch-emoji-grid{--ch-emoji-cols:${GRID_COLS}}`}</style>
    </div>,
    document.body,
  );
}

function EmojiCell({
  entry,
  onPick,
}: {
  entry: EmojiEntry;
  onPick: (entry: EmojiEntry) => void;
}) {
  return (
    <button
      type="button"
      className="ch-emoji-cell"
      title={entry.name}
      aria-label={entry.name}
      onClick={() => onPick(entry)}
      dangerouslySetInnerHTML={{ __html: entry.html }}
    />
  );
}
