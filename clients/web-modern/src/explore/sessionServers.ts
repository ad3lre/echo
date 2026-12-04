import { publicAsset } from '../media';
import type { ServerPanelModel } from '../server-panel/types';
import { SERVER_PANELS } from '../server-panel/demoData';
import type { RailServer } from '../shell/LeftRail';
import { exploreDirectory, type ExploreListing } from './demoExplore';

/** Demo vanity / invite codes → explore listing id. */
const VANITY_TO_LISTING: Record<string, string> = {
  orchid: 'd-orchid',
  'orchid-lab': 'd-orchid',
  kiln: 'd-kiln',
  'kiln-club': 'd-kiln',
  northwind: 'd-northwind',
  folio: 'd-folio',
  signal: 'd-signal',
  'signal-yard': 'd-signal',
  grove: 'd-grove',
  typefoundry: 'd-ledgerlab',
  ledgerlab: 'd-ledgerlab',
  echo: 's5',
  atlas: 's1',
  harbor: 's2',
  nova: 's3',
  drift: 's4',
  pulse: 's6',
  ledger: 's7',
  canvas: 's8',
};

export function normalizeInviteCode(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+\/(?:invite\/)?/i, '')
    .replace(/^invite\//i, '')
    .replace(/\/+$/, '')
    .replace(/\s+/g, '-');
}

export function listingForInviteCode(code: string): ExploreListing | null {
  const key = normalizeInviteCode(code);
  if (!key) return null;
  const directory = exploreDirectory();
  const byVanity = VANITY_TO_LISTING[key];
  if (byVanity) {
    return directory.find((row) => row.id === byVanity) ?? null;
  }
  const byId = directory.find((row) => row.id === key || row.id === `d-${key}`);
  if (byId) return byId;
  const byName = directory.find(
    (row) =>
      row.name.toLowerCase().replace(/\s+/g, '-') === key ||
      row.name.toLowerCase() === key,
  );
  return byName ?? null;
}

function slugifyName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
}

export function makeServerId(name: string): string {
  const slug = slugifyName(name) || 'server';
  return `u-${slug}-${Date.now().toString(36)}`;
}

/** Ensure a joined / created community has a soft panel model. */
export function ensureServerPanel(input: {
  id: string;
  name: string;
  iconSrc?: string;
  bannerSrc?: string;
  subtitle?: string;
}): ServerPanelModel {
  const existing = SERVER_PANELS[input.id];
  if (existing) return existing;

  const iconSrc = input.iconSrc ?? publicAsset('server-echo.png');
  const bannerSrc = input.bannerSrc ?? publicAsset('banner-echo.jpg');
  const panel: ServerPanelModel = {
    id: input.id,
    name: input.name,
    subtitle: input.subtitle ?? 'A new soft community',
    bannerSrc,
    iconSrc,
    textChannels: [
      { id: `${input.id}-general`, name: 'general' },
      { id: `${input.id}-lounge`, name: 'lounge' },
    ],
    forumChannels: [],
    voiceChannels: [{ id: `${input.id}-v-hangout`, name: 'hangout' }],
    dms: [],
    self: {
      name: 'You',
      email: 'you',
    },
  };
  SERVER_PANELS[input.id] = panel;
  return panel;
}

export function railServerFromListing(listing: ExploreListing): RailServer {
  ensureServerPanel({
    id: listing.id,
    name: listing.name,
    iconSrc: listing.iconSrc,
    bannerSrc: listing.bannerSrc,
    subtitle: listing.blurb,
  });
  return {
    id: listing.id,
    name: listing.name,
    src: listing.iconSrc,
  };
}

export function railServerFromCreate(input: {
  name: string;
  iconSrc?: string | null;
}): RailServer {
  const id = makeServerId(input.name);
  const iconSrc = input.iconSrc || publicAsset('server-echo.png');
  ensureServerPanel({
    id,
    name: input.name.trim(),
    iconSrc,
    subtitle: 'Created in Echo Modern',
  });
  return { id, name: input.name.trim(), src: iconSrc };
}

/** Mark directory row joined for soft Explore UI (mutates demo list). */
export function markListingJoined(listingId: string): void {
  const row = exploreDirectory().find((item) => item.id === listingId);
  if (row) row.joined = true;
}
