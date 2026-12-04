import { publicAsset, sizedAssetUrl } from '../../media';
import type { MediaBrowseCategory, MediaItem } from './types';

function asset(path: string): string {
  return publicAsset(path);
}

function gif(
  id: string,
  file: string,
  title: string,
  tags: string[],
): MediaItem {
  const url = asset(`attachments/${file}`);
  const thumb = sizedAssetUrl(url, 280);
  return {
    id,
    kind: 'gif',
    url,
    thumbUrl: thumb,
    previewUrl: thumb,
    title,
    tags,
  };
}

function image(
  id: string,
  path: string,
  title: string,
  tags: string[],
): MediaItem {
  const url = asset(path);
  const thumb = sizedAssetUrl(url, 280);
  return {
    id,
    kind: 'image',
    url,
    thumbUrl: thumb,
    previewUrl: thumb,
    title,
    tags,
  };
}

export const GIF_BROWSE_CATEGORIES: readonly MediaBrowseCategory[] = [
  { slug: 'trending', name: 'Trending', query: '', navEmoji: '🔥' },
  { slug: 'reactions', name: 'Reactions', query: 'reactions', navEmoji: '😂' },
  { slug: 'love', name: 'Love', query: 'love heart soft', navEmoji: '❤️' },
  {
    slug: 'celebrate',
    name: 'Celebrate',
    query: 'celebration party',
    navEmoji: '🎉',
  },
  { slug: 'atlas', name: 'Atlas', query: 'maps peaks trail', navEmoji: '🗺️' },
  { slug: 'harbor', name: 'Harbor', query: 'ship dock harbor', navEmoji: '⚓' },
  { slug: 'soft', name: 'Soft', query: 'soft sketch quiet', navEmoji: '☁️' },
  {
    slug: 'pulse',
    name: 'Pulse',
    query: 'stage launch rhythm',
    navEmoji: '⚡',
  },
] as const;

export const IMAGE_BROWSE_CATEGORIES: readonly MediaBrowseCategory[] = [
  {
    slug: 'nature',
    name: 'Nature',
    query: 'clouds quiet nature',
    navEmoji: '🌿',
  },
  { slug: 'space', name: 'Space', query: 'nova sparks orbit', navEmoji: '🌌' },
  {
    slug: 'maps',
    name: 'Maps',
    query: 'atlas cartography trail',
    navEmoji: '🧭',
  },
  {
    slug: 'architecture',
    name: 'Spaces',
    query: 'stage harbor docks',
    navEmoji: '🏛️',
  },
  {
    slug: 'design',
    name: 'Design',
    query: 'sketch brand wash',
    navEmoji: '🎨',
  },
  {
    slug: 'events',
    name: 'Events',
    query: 'event summit ship',
    navEmoji: '📅',
  },
  { slug: 'servers', name: 'Servers', query: 'banner server', navEmoji: '🏠' },
  { slug: 'people', name: 'People', query: 'avatar profile', navEmoji: '👤' },
] as const;

const ALL_GIFS: MediaItem[] = [
  gif('g-atlas', 'atlas-wiggle.gif', 'Atlas wiggle', [
    'atlas',
    'trending',
    'reactions',
    'maps',
    'soft',
  ]),
  gif('g-pulse', 'soft-pulse.gif', 'Soft pulse', [
    'trending',
    'reactions',
    'soft',
    'pulse',
  ]),
  gif('g-react', 'react-mix.gif', 'Reaction mix', [
    'reactions',
    'trending',
    'love',
  ]),
  gif('g-celeb', 'celebrate-soft.gif', 'Soft celebrate', [
    'celebrate',
    'trending',
    'love',
    'pulse',
  ]),
  gif('g-spark', 'sparkle-loop.gif', 'Sparkle loop', [
    'celebrate',
    'love',
    'trending',
    'soft',
  ]),
  gif('g-sketch', 'sketch-wiggle.gif', 'Sketch wiggle', [
    'soft',
    'reactions',
    'atlas',
  ]),
  gif('g-stage', 'stage-pulse.gif', 'Stage pulse', [
    'pulse',
    'celebrate',
    'trending',
  ]),
  gif('g-harbor', 'harbor-bob.gif', 'Harbor bob', [
    'harbor',
    'soft',
    'trending',
  ]),
  gif('g-ship', 'ship-wave.gif', 'Ship wave', ['harbor', 'celebrate', 'pulse']),
  gif('g-trail', 'trail-blink.gif', 'Trail blink', [
    'atlas',
    'soft',
    'reactions',
  ]),
  gif('g-map', 'map-pulse.gif', 'Map pulse', [
    'atlas',
    'trending',
    'reactions',
  ]),
];

const ALL_IMAGES: MediaItem[] = [
  image('i-peaks', 'attachments/peaks-hero.jpg', 'Peaks hero', [
    'maps',
    'nature',
    'atlas',
  ]),
  image('i-map', 'attachments/map-board.jpg', 'Map board', [
    'maps',
    'design',
    'architecture',
  ]),
  image('i-trail', 'attachments/trailheads.jpg', 'Trailheads', [
    'maps',
    'nature',
  ]),
  image('i-banner', 'attachments/atlas-banner.jpg', 'Atlas banner', [
    'servers',
    'maps',
    'space',
  ]),
  image('i-docks', 'attachments/docks.jpg', 'Harbor docks', [
    'architecture',
    'events',
    'nature',
  ]),
  image('i-ship', 'attachments/ship-club.jpg', 'Ship club', [
    'events',
    'architecture',
    'design',
  ]),
  image('i-sparks', 'attachments/sparks.jpg', 'Nova sparks', [
    'space',
    'design',
    'events',
  ]),
  image('i-sketch', 'attachments/sketch.jpg', 'Sketchbook', [
    'design',
    'nature',
  ]),
  image('i-stage', 'attachments/stage.jpg', 'Pulse stage', [
    'events',
    'architecture',
    'space',
  ]),
  image('i-clouds', 'resource-drift-clouds.jpg', 'Soft clouds', [
    'nature',
    'space',
    'soft',
  ]),
  image('i-quiet', 'resource-drift-quiet.jpg', 'Quiet focus', [
    'nature',
    'design',
  ]),
  image('i-sketchbook', 'resource-drift-sketchbook.jpg', 'Drift sketch', [
    'design',
    'art',
    'nature',
  ]),
  image('i-orbit', 'resource-nova-orbit.jpg', 'Orbit', ['space', 'maps']),
  image('i-const', 'resource-nova-constellations.jpg', 'Constellations', [
    'space',
  ]),
  image('i-nsparks', 'resource-nova-sparks.jpg', 'Spark field', [
    'space',
    'events',
  ]),
  image('i-carto', 'resource-atlas-cartography.jpg', 'Cartography', [
    'maps',
    'design',
  ]),
  image('i-apeaks', 'resource-atlas-peaks.jpg', 'Atlas peaks', [
    'maps',
    'nature',
  ]),
  image('i-atrail', 'resource-atlas-trailheads.jpg', 'Atlas trails', [
    'maps',
    'nature',
  ]),
  image('i-hdocks', 'resource-harbor-docks.jpg', 'Quiet docks', [
    'architecture',
    'nature',
  ]),
  image('i-hship', 'resource-harbor-shipping.jpg', 'Shipping lane', [
    'architecture',
    'events',
  ]),
  image('i-pstage', 'resource-pulse-stage.jpg', 'Launch stage', [
    'events',
    'architecture',
  ]),
  image('i-prhythm', 'resource-pulse-rhythm.jpg', 'Rhythm wash', [
    'events',
    'design',
  ]),
  image('i-summit', 'event-summit.jpg', 'Summit event', [
    'events',
    'maps',
    'nature',
  ]),
  image('i-brand', 'event-brandwash.jpg', 'Brand wash', ['design', 'events']),
  image('i-focus', 'event-focus.jpg', 'Focus block', [
    'events',
    'nature',
    'design',
  ]),
  image('i-anniv', 'event-anniversary.jpg', 'Anniversary glow', [
    'events',
    'celebrate',
    'space',
  ]),
  image('i-shipclub', 'event-shipclub.jpg', 'Ship club night', [
    'events',
    'architecture',
  ]),
  image('i-s-atlas', 'server-atlas.jpg', 'Atlas mark', ['servers', 'maps']),
  image('i-s-harbor', 'server-harbor.jpg', 'Harbor mark', [
    'servers',
    'architecture',
  ]),
  image('i-s-nova', 'server-nova.jpg', 'Nova mark', ['servers', 'space']),
  image('i-s-drift', 'server-drift.jpg', 'Drift mark', ['servers', 'nature']),
  image('i-s-pulse', 'server-pulse.jpg', 'Pulse mark', ['servers', 'events']),
  image('i-b-atlas', 'banner-atlas.jpg', 'Atlas banner wide', [
    'servers',
    'maps',
  ]),
  image('i-b-harbor', 'banner-harbor.jpg', 'Harbor banner', [
    'servers',
    'architecture',
  ]),
  image('i-b-nova', 'banner-nova.jpg', 'Nova banner', ['servers', 'space']),
  image('i-ava', 'avatars/soft/adel.webp', 'Coral pebble', [
    'people',
    'design',
  ]),
  image('i-ava2', 'avatars/soft/ixywas.webp', 'Mist cloud', ['people']),
  image('i-ava3', 'avatars/soft/aqualett.webp', 'Aqua drop', [
    'people',
    'nature',
  ]),
  image('i-ava4', 'avatars/soft/sebbie.webp', 'Tea cup', ['people']),
  image('i-profile', 'profile-self.jpg', 'Self mark', ['people', 'servers']),
];

function matchesQuery(item: MediaItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = `${item.title} ${item.tags.join(' ')}`.toLowerCase();
  return q.split(/\s+/).every((part) => hay.includes(part));
}

function inCategory(item: MediaItem, slug: string): boolean {
  return item.tags.includes(slug);
}

export function searchMockGifs(query: string): MediaItem[] {
  const q = query.trim();
  if (!q) {
    const trending = ALL_GIFS.filter((item) => item.tags.includes('trending'));
    return trending.length ? trending : ALL_GIFS.slice(0, 8);
  }
  return ALL_GIFS.filter((item) => matchesQuery(item, q));
}

export function gifsForCategory(slug: string): MediaItem[] {
  if (slug === 'trending') {
    const trending = ALL_GIFS.filter((item) => item.tags.includes('trending'));
    const rest = ALL_GIFS.filter((item) => !item.tags.includes('trending'));
    return trending.concat(rest);
  }
  const hit = ALL_GIFS.filter((item) => inCategory(item, slug));
  return hit.length ? hit : ALL_GIFS.slice(0, 6);
}

export function searchMockImages(query: string): MediaItem[] {
  const q = query.trim();
  if (!q) return ALL_IMAGES.slice(0, 12);
  return ALL_IMAGES.filter((item) => matchesQuery(item, q));
}

export function imagesForCategory(slug: string): MediaItem[] {
  const hit = ALL_IMAGES.filter((item) => inCategory(item, slug));
  return hit.length ? hit : ALL_IMAGES.slice(0, 8);
}

export function categoryPreviewUrls(
  kind: 'gif' | 'image',
  slug: string,
  count = 2,
): string[] {
  const items =
    kind === 'gif' ? gifsForCategory(slug) : imagesForCategory(slug);
  return items.slice(0, count).map((item) => item.thumbUrl);
}

export function gifCategoryBySlug(
  slug: string,
): MediaBrowseCategory | undefined {
  return GIF_BROWSE_CATEGORIES.find((row) => row.slug === slug);
}

export function imageCategoryBySlug(
  slug: string,
): MediaBrowseCategory | undefined {
  return IMAGE_BROWSE_CATEGORIES.find((row) => row.slug === slug);
}
