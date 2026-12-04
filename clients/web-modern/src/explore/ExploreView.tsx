import {
  ArrowRight,
  ChevronLeft,
  ChevronRightCircle,
  ChevronRight,
  Gamepad2,
  HeartHandshake,
  Music2,
  Palette,
  Search,
  Sparkles,
  Users,
  Cpu,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  directoryToExploreListings,
  fetchDirectoryServers,
  type DirectoryServer,
} from '../api';
import { SoftImage } from '../media';
import { ServerFace } from '../shell/ServerFace';
import {
  EXPLORE_SORT_OPTIONS,
  exploreDirectory,
  formatMemberCount,
  sortExploreListings,
  type ExploreListing,
  type ExploreSortMode,
} from './demoExplore';
import {
  DISCOVERY_TAGS,
  formatDiscoveryTag,
  type DiscoveryTag,
} from './discoveryTags';
import './explore.css';

const PAGE_SIZE = 8;

type ExploreViewProps = {
  onOpenJoined?: (serverId: string) => void;
  onJoin?: (listing: ExploreListing) => void;
  onOpenAddServer?: (tab?: 'create' | 'join') => void;
  /** Highlight a listing opened from the recommended rail. */
  focusListingId?: string | null;
  /** Server ids already on the user’s rail / workspace. */
  joinedIds?: readonly string[];
};

const TAG_ICONS: Record<DiscoveryTag, LucideIcon> = {
  community: Users,
  gaming: Gamepad2,
  art: Palette,
  music: Music2,
  tech: Cpu,
  friends: HeartHandshake,
};

function openListing(
  row: ExploreListing,
  onOpenJoined?: (serverId: string) => void,
  onJoin?: (listing: ExploreListing) => void,
) {
  if (row.joined) onOpenJoined?.(row.id);
  else onJoin?.(row);
}

function pickOfficial(directory: ExploreListing[]): ExploreListing | undefined {
  return (
    directory.find((row) => row.featured) ??
    [...directory].sort((a, b) => b.memberCount - a.memberCount)[0]
  );
}

function ListingCard({
  row,
  focused,
  onOpenJoined,
  onJoin,
}: {
  row: ExploreListing;
  focused: boolean;
  onOpenJoined?: (serverId: string) => void;
  onJoin?: (listing: ExploreListing) => void;
}) {
  return (
    <article
      className={`exv-card${focused ? ' is-focus' : ''}`}
      id={`exv-${row.id}`}
    >
      <div className="exv-card-banner">
        {row.bannerSrc ? (
          <SoftImage
            className="exv-card-banner-img"
            src={row.bannerSrc}
            alt=""
            width={640}
            height={240}
            displaySize={640}
            showMissing={false}
            draggable={false}
          />
        ) : (
          <span className="exv-card-banner-fallback" aria-hidden />
        )}
      </div>
      <div className="exv-card-body">
        <div className="exv-card-identity">
          <ServerFace
            className="exv-card-icon"
            name={row.name}
            src={row.iconSrc}
            size={40}
          />
          <div className="exv-card-copy">
            <h3 className="exv-card-name">{row.name}</h3>
            <p className="exv-card-blurb">{row.blurb}</p>
          </div>
        </div>
        <div className="exv-card-foot">
          <div className="exv-card-meta">
            <span>
              <Users strokeWidth={2} aria-hidden />
              {formatMemberCount(row.memberCount)}
            </span>
            {row.onlineCount ? (
              <span className="exv-online">
                <span className="exv-online-dot" aria-hidden />
                {formatMemberCount(row.onlineCount)}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            className={`exv-card-action${row.joined ? ' is-joined' : ''}`}
            onClick={() => openListing(row, onOpenJoined, onJoin)}
          >
            {row.joined ? 'Open' : 'Join'}
          </button>
        </div>
      </div>
    </article>
  );
}

export function ExploreView({
  onOpenJoined,
  onJoin,
  onOpenAddServer,
  focusListingId = null,
  joinedIds = [],
}: ExploreViewProps) {
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<ExploreSortMode>('trendy');
  const [page, setPage] = useState(1);
  const joinedKey = joinedIds.filter(Boolean).join('|');
  const joined = useMemo(
    () => new Set(joinedKey ? joinedKey.split('|') : []),
    [joinedKey],
  );
  const [liveRows, setLiveRows] = useState<DirectoryServer[] | null>(null);
  const [loadState, setLoadState] = useState<
    'idle' | 'loading' | 'ready' | 'error'
  >('idle');

  useEffect(() => {
    const demo = exploreDirectory();
    if (demo.length) {
      setLiveRows(null);
      setLoadState('ready');
      return;
    }

    let cancelled = false;
    setLoadState('loading');
    void (async () => {
      try {
        const rows = await fetchDirectoryServers();
        if (cancelled) return;
        setLiveRows(rows);
        setLoadState('ready');
      } catch {
        if (cancelled) return;
        setLiveRows([]);
        setLoadState('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const directory = useMemo(() => {
    const demo = exploreDirectory();
    if (demo.length) {
      return demo.map((row) => ({
        ...row,
        joined: joined.has(row.id) || row.joined,
      }));
    }
    if (!liveRows) return [];
    return directoryToExploreListings(liveRows, joined);
  }, [joined, liveRows]);

  const official = useMemo(() => pickOfficial(directory), [directory]);

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const name of DISCOVERY_TAGS) counts.set(name, 0);
    for (const row of directory) {
      for (const t of row.tags) {
        if (counts.has(t)) counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return DISCOVERY_TAGS.map((name) => ({
      name,
      count: counts.get(name) ?? 0,
    })).filter((row) => row.count > 0);
  }, [directory]);

  const catalog = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const hideIds = new Set(official ? [official.id] : []);
    const filtered = directory.filter((row) => {
      if (hideIds.has(row.id)) return false;
      if (tag && !row.tags.includes(tag)) return false;
      if (!needle) return true;
      return (
        row.name.toLowerCase().includes(needle) ||
        row.blurb.toLowerCase().includes(needle) ||
        row.tags.some((t) => t.includes(needle))
      );
    });
    return sortExploreListings(filtered, sort);
  }, [query, tag, official, sort, directory]);
  const bannerBiased = useMemo(() => {
    if (page !== 1) return catalog;
    const rank = new Map(catalog.map((row, index) => [row.id, index]));
    return [...catalog].sort((a, b) => {
      const aBanner = a.bannerSrc ? 1 : 0;
      const bBanner = b.bannerSrc ? 1 : 0;
      if (aBanner !== bBanner) return bBanner - aBanner;
      return (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0);
    });
  }, [catalog, page]);
  const totalPages = Math.max(1, Math.ceil(bannerBiased.length / PAGE_SIZE));
  const trending = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return bannerBiased.slice(start, start + PAGE_SIZE);
  }, [bannerBiased, page]);

  useEffect(() => {
    setPage(1);
  }, [query, tag, sort]);

  useEffect(() => {
    setPage((current) => Math.min(current, totalPages));
  }, [totalPages]);

  const recommended = useMemo(() => {
    const ids = new Set(trending.map((row) => row.id));
    const pool = directory.filter(
      (row) =>
        (row.recommended || row.featured) &&
        !row.joined &&
        row.id !== official?.id &&
        !ids.has(row.id),
    );
    const filtered = tag ? pool.filter((row) => row.tags.includes(tag)) : pool;
    const needle = query.trim().toLowerCase();
    const searched = !needle
      ? filtered
      : filtered.filter(
          (row) =>
            row.name.toLowerCase().includes(needle) ||
            row.blurb.toLowerCase().includes(needle) ||
            row.tags.some((t) => t.includes(needle)),
        );
    return sortExploreListings(searched, sort).slice(0, 8);
  }, [trending, official, tag, query, sort, directory]);

  const emptyCopy =
    loadState === 'loading'
      ? 'Loading communities…'
      : loadState === 'error'
        ? 'Couldn’t load the directory right now.'
        : query.trim() || tag
          ? 'Nothing matched.'
          : 'No communities to show yet.';

  return (
    <section className="exv" aria-label="Explore servers">
      <div className="exv-scroll">
        <header className="exv-hero">
          <div className="exv-hero-atmosphere" aria-hidden="true">
            <span className="exv-hero-orb is-a" />
            <span className="exv-hero-orb is-b" />
            <span className="exv-hero-orb is-c" />
            <span className="exv-hero-ring is-a" />
            <span className="exv-hero-ring is-b" />
            <span className="exv-hero-spark is-a" />
            <span className="exv-hero-spark is-b" />
            <span className="exv-hero-spark is-c" />
            <span className="exv-hero-spark is-d" />
          </div>
          <div className="exv-hero-copy">
            <h1 className="exv-title">Explore</h1>
            <p className="exv-lede">
              One featured server up top, then browse the rest.
            </p>
            <label className="exv-search is-wide">
              <Search strokeWidth={2} aria-hidden />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search communities…"
                aria-label="Search communities"
              />
              <kbd className="exv-search-kbd" aria-hidden>
                ⌘K
              </kbd>
            </label>
          </div>
        </header>

        <div className="exv-board">
          <div className="exv-main">
            {official ? (
              <article
                className={`exv-feature${focusListingId === official.id ? ' is-focus' : ''}`}
                id={`exv-${official.id}`}
              >
                <div className="exv-feature-copy">
                  <div className="exv-feature-text">
                    <p className="exv-feature-kicker">Official community</p>
                    <h2 className="exv-feature-name">
                      {official.name}
                      <span
                        className="exv-feature-verified"
                        aria-label="Verified"
                      >
                        <Sparkles strokeWidth={2.25} aria-hidden />
                      </span>
                    </h2>
                    <p className="exv-feature-blurb">{official.blurb}</p>
                    <div className="exv-feature-meta">
                      <span>
                        <Users strokeWidth={2} aria-hidden />
                        {formatMemberCount(official.memberCount)} members
                      </span>
                      {official.onlineCount ? (
                        <span className="exv-online">
                          <span className="exv-online-dot" aria-hidden />
                          {formatMemberCount(official.onlineCount)} online
                        </span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      className="exv-btn is-primary exv-feature-cta"
                      onClick={() =>
                        openListing(official, onOpenJoined, onJoin)
                      }
                    >
                      {official.joined ? 'Open community' : 'Join community'}
                      <ArrowRight strokeWidth={2.25} aria-hidden />
                    </button>
                  </div>
                </div>
                <div className="exv-feature-art" aria-hidden="true">
                  {official.bannerSrc || official.iconSrc ? (
                    <SoftImage
                      className="exv-feature-banner"
                      src={official.bannerSrc || official.iconSrc}
                      alt=""
                      width={720}
                      height={320}
                      displaySize={960}
                      showMissing={false}
                      draggable={false}
                    />
                  ) : (
                    <span className="exv-feature-banner-fallback" aria-hidden />
                  )}
                </div>
              </article>
            ) : null}

            <section className="exv-section" aria-labelledby="exv-trending">
              <div className="exv-section-head">
                <div className="exv-section-copy">
                  <h2 id="exv-trending" className="exv-section-title">
                    Trending communities
                  </h2>
                  <p className="exv-section-sub">{trending.length}</p>
                </div>
                <div
                  className="exv-sort"
                  role="group"
                  aria-label="Sort communities"
                >
                  {EXPLORE_SORT_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={`exv-sort-btn${sort === option.value ? ' is-active' : ''}`}
                      aria-pressed={sort === option.value}
                      onClick={() => setSort(option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              {trending.length > 0 ? (
                <>
                  <ul className="exv-grid">
                    {trending.map((row) => (
                      <li key={row.id}>
                        <ListingCard
                          row={row}
                          focused={focusListingId === row.id}
                          onOpenJoined={onOpenJoined}
                          onJoin={onJoin}
                        />
                      </li>
                    ))}
                  </ul>
                  <nav className="exv-pager" aria-label="Trending pages">
                    <button
                      type="button"
                      className="exv-pager-btn"
                      disabled={page <= 1}
                      onClick={() => setPage((value) => Math.max(1, value - 1))}
                    >
                      <ChevronLeft strokeWidth={2.25} aria-hidden />
                      Prev
                    </button>
                    <span className="exv-pager-copy">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      className="exv-pager-btn"
                      disabled={page >= totalPages}
                      onClick={() =>
                        setPage((value) => Math.min(totalPages, value + 1))
                      }
                    >
                      Next
                      <ChevronRightCircle strokeWidth={2.25} aria-hidden />
                    </button>
                  </nav>
                </>
              ) : (
                <p className="exv-empty">{emptyCopy}</p>
              )}
            </section>

            {recommended.length > 0 ? (
              <section
                className="exv-section"
                aria-labelledby="exv-recommended"
              >
                <div className="exv-section-head">
                  <div className="exv-section-copy">
                    <h2 id="exv-recommended" className="exv-section-title">
                      Recommended for you
                    </h2>
                    <p className="exv-section-sub">{recommended.length}</p>
                  </div>
                </div>
                <ul className="exv-grid">
                  {recommended.map((row) => (
                    <li key={row.id}>
                      <ListingCard
                        row={row}
                        focused={focusListingId === row.id}
                        onOpenJoined={onOpenJoined}
                        onJoin={onJoin}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <aside className="exv-aside" aria-label="Explore sidebar">
            {official ? (
              <div className="exv-side-block">
                <div className="exv-side-head">
                  <p className="exv-side-label">Featured</p>
                </div>
                <article
                  className={`exv-side-feature${focusListingId === official.id ? ' is-focus' : ''}`}
                >
                  <div className="exv-side-feature-media">
                    {official.bannerSrc || official.iconSrc ? (
                      <SoftImage
                        className="exv-side-feature-banner"
                        src={official.bannerSrc || official.iconSrc}
                        alt=""
                        width={480}
                        height={160}
                        displaySize={640}
                        showMissing={false}
                        draggable={false}
                      />
                    ) : (
                      <span
                        className="exv-side-feature-banner-fallback"
                        aria-hidden
                      />
                    )}
                  </div>
                  <div className="exv-side-feature-body">
                    <h3 className="exv-side-feature-name">{official.name}</h3>
                    <p className="exv-side-feature-blurb">{official.blurb}</p>
                    <div className="exv-side-feature-meta">
                      <span>{formatMemberCount(official.memberCount)}</span>
                      {official.onlineCount ? (
                        <span className="exv-online">
                          <span className="exv-online-dot" aria-hidden />
                          {formatMemberCount(official.onlineCount)}
                        </span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      className="exv-btn is-primary is-block"
                      onClick={() =>
                        openListing(official, onOpenJoined, onJoin)
                      }
                    >
                      {official.joined ? 'Open' : 'Join'}
                    </button>
                  </div>
                </article>
              </div>
            ) : null}

            <section className="exv-cat-panel" aria-labelledby="exv-tags-label">
              <div className="exv-cat-panel-head">
                <h2 id="exv-tags-label" className="exv-side-label">
                  Popular tags
                </h2>
                {tag ? (
                  <button
                    type="button"
                    className="exv-side-clear"
                    onClick={() => setTag(null)}
                  >
                    Clear
                  </button>
                ) : null}
              </div>
              <ul className="exv-cats" aria-label="Filter by discovery tag">
                {tagCounts.map(({ name, count }) => {
                  const Icon = TAG_ICONS[name];
                  const active = tag === name;
                  return (
                    <li key={name}>
                      <button
                        type="button"
                        className={`exv-cat${active ? ' is-active' : ''}`}
                        aria-pressed={active}
                        onClick={() =>
                          setTag((current) => (current === name ? null : name))
                        }
                      >
                        <span className="exv-cat-icon" aria-hidden>
                          <Icon strokeWidth={2} />
                        </span>
                        <span className="exv-cat-name">
                          {formatDiscoveryTag(name)}
                        </span>
                        <span className="exv-cat-count">{count}</span>
                        <ChevronRight
                          className="exv-cat-chevron"
                          strokeWidth={2.25}
                          aria-hidden
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="exv-side-cta">
              <p className="exv-side-cta-title">Find your people</p>
              <p className="exv-side-cta-copy">
                Start your own server and tag it so people can find it.
              </p>
              <button
                type="button"
                className="exv-btn is-secondary is-block"
                onClick={() => onOpenAddServer?.('create')}
              >
                Get started
              </button>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
