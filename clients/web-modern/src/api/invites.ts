import { echoFetch } from './http';
import { resolveMediaUrl } from '../media';
import type { ExploreListing } from '../explore/demoExplore';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function readString(rec: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = rec[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function readNumber(rec: Record<string, unknown>, ...keys: string[]): number {
  for (const key of keys) {
    const value = rec[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) {
      const n = Number(value);
      if (Number.isFinite(n)) return n;
    }
  }
  return 0;
}

export type InvitePreview = {
  code: string;
  serverId: string;
  name: string;
  iconUrl: string;
  bannerUrl: string;
  description: string;
  memberCount: number;
  requiresApplication: boolean;
};

export type JoinInviteResult = {
  serverId: string;
  alreadyMember: boolean;
};

export async function fetchInvitePreview(
  code: string,
): Promise<InvitePreview | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;
  try {
    const raw = asRecord(
      await echoFetch(`/invites/${encodeURIComponent(trimmed)}/preview`),
    );
    const name = readString(raw, 'name');
    if (!name) return null;
    return {
      code: trimmed,
      serverId: readString(raw, 'serverId', 'server_id', 'id'),
      name,
      iconUrl: readString(raw, 'iconUrl', 'icon_url'),
      bannerUrl: readString(raw, 'bannerUrl', 'banner_url'),
      description: readString(raw, 'description'),
      memberCount: readNumber(raw, 'memberCount', 'member_count'),
      requiresApplication: Boolean(raw.requiresApplication),
    };
  } catch {
    return null;
  }
}

export async function joinInvite(code: string): Promise<JoinInviteResult> {
  const raw = asRecord(
    await echoFetch(`/invites/${encodeURIComponent(code.trim())}/join`, {
      method: 'POST',
    }),
  );
  return {
    serverId: readString(raw, 'serverId', 'id'),
    alreadyMember: Boolean(raw.alreadyMember),
  };
}

/** Map invite preview into Explore listing shape for InviteLandingModal. */
export function invitePreviewToListing(preview: InvitePreview): ExploreListing {
  return {
    id: preview.serverId || preview.code,
    name: preview.name,
    blurb: preview.description || 'Community on Echo.',
    tags: [],
    memberCount: preview.memberCount,
    activity: preview.memberCount,
    iconSrc: resolveMediaUrl(preview.iconUrl) || '',
    bannerSrc: resolveMediaUrl(preview.bannerUrl) || '',
    joined: false,
    featured: false,
    recommended: false,
  };
}
