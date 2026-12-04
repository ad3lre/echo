import { allowDemoFallback } from '../live/demoGuard';
import { publicAsset } from '../media';
import type { RailServer } from '../shell/LeftRail';

/** Servers that stay on the primary rail (max five). Echo first; Nova lives in Other. */
export const PRIMARY_RAIL_IDS = ['s5', 's1', 's2', 's4', 's6'] as const;

/** Joined servers that live in the Explore / other-servers panel. */
export const EXTRA_SERVERS: readonly RailServer[] = [
  {
    id: 's3',
    name: 'Nova',
    src: publicAsset('server-nova.jpg'),
  },
  {
    id: 's7',
    name: 'Ledger',
    src: publicAsset('server-harbor.jpg'),
  },
  {
    id: 's8',
    name: 'Canvas',
    src: publicAsset('server-drift.jpg'),
  },
] as const;

export type ExploreListing = {
  id: string;
  name: string;
  blurb: string;
  tags: string[];
  memberCount: number;
  onlineCount?: number;
  /** Soft “how lively” score for Trendy sort (0–1000+). */
  activity?: number;
  /** People currently in voice — Voice priority sort. */
  voiceOccupancy?: number;
  /** ISO date used for Recent sort (join / listing freshness). */
  joinedAt?: string;
  iconSrc: string;
  bannerSrc: string;
  /** Already in primary or extra rail. */
  joined: boolean;
  /** Shown in the left recommended list. */
  recommended?: boolean;
  /** Featured in the Explore top-right spotlight. */
  featured?: boolean;
};

/** Soft Explore directory sort — labels inspired by classic Echo. */
export type ExploreSortMode =
  | 'relevance'
  | 'trendy'
  | 'members'
  | 'recent'
  | 'voice';

export const EXPLORE_SORT_OPTIONS: Array<{
  value: ExploreSortMode;
  label: string;
}> = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'trendy', label: 'Trendy' },
  { value: 'members', label: 'Members' },
  { value: 'recent', label: 'Recent' },
  { value: 'voice', label: 'Voice priority' },
];

/** Stable demo hash so missing sort fields stay deterministic. */
function stableDemoHash(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Resolve sort metrics, inventing stable demo values when omitted. */
export function exploreSortMetrics(row: ExploreListing): {
  activity: number;
  voiceOccupancy: number;
  joinedAt: string;
} {
  const hash = stableDemoHash(row.id);
  const month = String(1 + (hash % 12)).padStart(2, '0');
  const day = String(1 + (hash % 28)).padStart(2, '0');
  const hour = String(hash % 24).padStart(2, '0');
  return {
    activity:
      row.activity ??
      (row.onlineCount ?? 0) * 3 + (hash % 400) + (row.featured ? 180 : 0),
    voiceOccupancy:
      row.voiceOccupancy ??
      (row.tags.includes('voice') || row.tags.includes('events')
        ? 28 + (hash % 72)
        : hash % 18),
    joinedAt: row.joinedAt ?? `2026-${month}-${day}T${hour}:00:00`,
  };
}

export function sortExploreListings(
  rows: ExploreListing[],
  mode: ExploreSortMode,
): ExploreListing[] {
  const copy = [...rows];
  if (mode === 'relevance') {
    return copy.sort((a, b) => {
      const rank = (row: ExploreListing) =>
        (row.featured ? 4 : 0) +
        (row.recommended ? 2 : 0) +
        (row.joined ? 0 : 1);
      const delta = rank(b) - rank(a);
      if (delta !== 0) return delta;
      return b.memberCount - a.memberCount;
    });
  }
  if (mode === 'members') {
    return copy.sort((a, b) => b.memberCount - a.memberCount);
  }
  if (mode === 'trendy') {
    return copy.sort(
      (a, b) => exploreSortMetrics(b).activity - exploreSortMetrics(a).activity,
    );
  }
  if (mode === 'recent') {
    return copy.sort((a, b) =>
      exploreSortMetrics(b).joinedAt.localeCompare(
        exploreSortMetrics(a).joinedAt,
      ),
    );
  }
  return copy.sort(
    (a, b) =>
      exploreSortMetrics(b).voiceOccupancy -
      exploreSortMetrics(a).voiceOccupancy,
  );
}

export const EXPLORE_DIRECTORY: ExploreListing[] = [
  {
    id: 's5',
    name: 'Echo',
    blurb: 'Official Echo server — soft chat, voice, and community tools.',
    tags: ['community', 'tech', 'friends'],
    memberCount: 73420,
    onlineCount: 842,
    activity: 980,
    voiceOccupancy: 46,
    joinedAt: '2024-03-12T10:00:00',
    iconSrc: publicAsset('server-echo.png'),
    bannerSrc: publicAsset('banner-echo.jpg'),
    joined: true,
    featured: true,
  },
  {
    id: 's1',
    name: 'Atlas',
    blurb: 'Maps and build notes.',
    tags: ['community', 'tech'],
    memberCount: 1842,
    onlineCount: 214,
    activity: 610,
    voiceOccupancy: 12,
    joinedAt: '2025-06-18T14:00:00',
    iconSrc: publicAsset('server-atlas.jpg'),
    bannerSrc: publicAsset('banner-atlas.jpg'),
    joined: true,
  },
  {
    id: 's2',
    name: 'Harbor',
    blurb: 'Shipping and ops.',
    tags: ['tech', 'friends'],
    memberCount: 926,
    onlineCount: 88,
    activity: 440,
    voiceOccupancy: 4,
    joinedAt: '2025-09-02T09:00:00',
    iconSrc: publicAsset('server-harbor.jpg'),
    bannerSrc: publicAsset('banner-harbor.jpg'),
    joined: true,
  },
  {
    id: 's4',
    name: 'Drift',
    blurb: 'Sketches and critique.',
    tags: ['art', 'friends'],
    memberCount: 641,
    onlineCount: 53,
    activity: 380,
    voiceOccupancy: 7,
    joinedAt: '2025-11-21T16:00:00',
    iconSrc: publicAsset('server-drift.jpg'),
    bannerSrc: publicAsset('banner-drift.jpg'),
    joined: true,
  },
  {
    id: 's6',
    name: 'Pulse',
    blurb: 'Voice rooms and events.',
    tags: ['music', 'community'],
    memberCount: 3088,
    onlineCount: 412,
    activity: 880,
    voiceOccupancy: 94,
    joinedAt: '2025-04-08T12:00:00',
    iconSrc: publicAsset('server-pulse.jpg'),
    bannerSrc: publicAsset('banner-pulse.jpg'),
    joined: true,
  },
  {
    id: 's3',
    name: 'Nova',
    blurb: 'Product bets and reviews.',
    tags: ['tech', 'community'],
    memberCount: 2104,
    onlineCount: 190,
    activity: 705,
    voiceOccupancy: 18,
    joinedAt: '2025-08-14T11:00:00',
    iconSrc: publicAsset('server-nova.jpg'),
    bannerSrc: publicAsset('banner-nova.jpg'),
    joined: true,
  },
  {
    id: 's7',
    name: 'Ledger',
    blurb: 'Maker finance notes.',
    tags: ['tech', 'friends'],
    memberCount: 1540,
    onlineCount: 97,
    activity: 320,
    voiceOccupancy: 3,
    joinedAt: '2026-01-09T08:00:00',
    iconSrc: publicAsset('server-harbor.jpg'),
    bannerSrc: publicAsset('explore/banner-ledger.jpg'),
    joined: true,
  },
  {
    id: 's8',
    name: 'Canvas',
    blurb: 'Design hangouts.',
    tags: ['art', 'friends'],
    memberCount: 872,
    onlineCount: 61,
    activity: 510,
    voiceOccupancy: 22,
    joinedAt: '2026-02-22T15:00:00',
    iconSrc: publicAsset('server-drift.jpg'),
    bannerSrc: publicAsset('explore/banner-canvas.jpg'),
    joined: true,
  },
  {
    id: 'd-orchid',
    name: 'Orchid Lab',
    blurb: 'Science and UI experiments.',
    tags: ['tech', 'community'],
    memberCount: 412,
    onlineCount: 38,
    activity: 760,
    voiceOccupancy: 9,
    joinedAt: '2026-11-28T10:00:00',
    iconSrc: publicAsset('server-nova.jpg'),
    bannerSrc: publicAsset('explore/banner-orchid.jpg'),
    joined: false,
    recommended: true,
  },
  {
    id: 'd-kiln',
    name: 'Kiln Club',
    blurb: 'Ceramics and glaze notes.',
    tags: ['art', 'friends'],
    memberCount: 268,
    onlineCount: 22,
    activity: 290,
    voiceOccupancy: 2,
    joinedAt: '2026-10-05T13:00:00',
    iconSrc: publicAsset('server-atlas.jpg'),
    bannerSrc: publicAsset('explore/banner-kiln.jpg'),
    joined: false,
    recommended: true,
  },
  {
    id: 'd-northwind',
    name: 'Northwind',
    blurb: 'Weather and outdoors.',
    tags: ['community', 'friends'],
    memberCount: 1195,
    onlineCount: 104,
    activity: 670,
    voiceOccupancy: 31,
    joinedAt: '2026-09-16T07:00:00',
    iconSrc: publicAsset('server-pulse.jpg'),
    bannerSrc: publicAsset('explore/banner-northwind.jpg'),
    joined: false,
    recommended: true,
  },
  {
    id: 'd-folio',
    name: 'Folio',
    blurb: 'Portfolio reviews.',
    tags: ['art', 'tech'],
    memberCount: 2206,
    onlineCount: 176,
    activity: 840,
    voiceOccupancy: 15,
    joinedAt: '2026-12-01T18:00:00',
    iconSrc: publicAsset('server-echo.png'),
    bannerSrc: publicAsset('explore/banner-folio.jpg'),
    joined: false,
    recommended: true,
  },
  {
    id: 'd-signal',
    name: 'Signal Yard',
    blurb: 'Radio and audio builds.',
    tags: ['music', 'tech'],
    memberCount: 734,
    onlineCount: 49,
    activity: 550,
    voiceOccupancy: 41,
    joinedAt: '2026-08-19T20:00:00',
    iconSrc: publicAsset('server-pulse.jpg'),
    bannerSrc: publicAsset('explore/banner-signal.jpg'),
    joined: false,
  },
  {
    id: 'd-grove',
    name: 'Grove',
    blurb: 'Gardening and plant care.',
    tags: ['community', 'friends'],
    memberCount: 1588,
    onlineCount: 120,
    activity: 480,
    voiceOccupancy: 6,
    joinedAt: '2026-07-03T09:00:00',
    iconSrc: publicAsset('server-atlas.jpg'),
    bannerSrc: publicAsset('explore/banner-grove.jpg'),
    joined: false,
  },
  {
    id: 'd-arcade',
    name: 'Arcade Alley',
    blurb: 'Co-op nights and soft speedruns.',
    tags: ['gaming', 'friends'],
    memberCount: 4820,
    onlineCount: 610,
    activity: 910,
    voiceOccupancy: 88,
    joinedAt: '2026-05-14T19:00:00',
    iconSrc: publicAsset('server-nova.jpg'),
    bannerSrc: publicAsset('explore/banner-arcade.jpg'),
    joined: false,
    recommended: true,
  },
  {
    id: 'd-ledgerlab',
    name: 'Typefoundry',
    blurb: 'Fonts and lettering.',
    tags: ['art', 'community'],
    memberCount: 981,
    onlineCount: 71,
    activity: 395,
    voiceOccupancy: 5,
    joinedAt: '2026-11-11T11:00:00',
    iconSrc: publicAsset('server-drift.jpg'),
    bannerSrc: publicAsset('explore/banner-type.jpg'),
    joined: false,
  },
];

/** Live Explore directory is not wired yet — never invent mock communities. */
export function exploreDirectory(): ExploreListing[] {
  if (!allowDemoFallback()) return [];
  return EXPLORE_DIRECTORY;
}

export function recommendedListings(): ExploreListing[] {
  return exploreDirectory().filter((row) => row.recommended && !row.joined);
}

/** Official Echo — always the Explore hero / side featured. */
export function officialListing(): ExploreListing | undefined {
  const directory = exploreDirectory();
  return (
    directory.find((row) => row.id === 's5') ??
    directory.find((row) => row.tags.includes('community') && row.featured)
  );
}

export function featuredListing(): ExploreListing | undefined {
  const directory = exploreDirectory();
  return officialListing() ?? directory.find((row) => row.featured);
}

export function formatMemberCount(count: number): string {
  if (count >= 1000) {
    const value = count / 1000;
    return `${value >= 10 ? Math.round(value) : value.toFixed(1).replace(/\.0$/, '')}k`;
  }
  return count.toLocaleString();
}
