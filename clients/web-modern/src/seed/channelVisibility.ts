/**
 * Discord VIEW_CHANNEL visibility for a normal (@everyone) member.
 * Mirrors how private team / partner / log channels are gated in the export.
 */
import type {
  SeedCategory,
  SeedChannel,
  SeedPermissionOverwrite,
  SeedSnapshot,
} from './types';

/** Discord permission bit: VIEW_CHANNEL */
export const DISCORD_VIEW_CHANNEL = 1n << 10n;

function parseBitfield(raw: string | undefined): bigint {
  if (!raw) return 0n;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return 0n;
  try {
    return BigInt(trimmed);
  } catch {
    return 0n;
  }
}

/** True when an @everyone overwrite explicitly denies VIEW_CHANNEL. */
export function everyoneDeniedView(
  overwrites: SeedPermissionOverwrite[] | undefined,
): boolean {
  if (!overwrites?.length) return false;
  for (const row of overwrites) {
    if (row.targetType !== 'everyone') continue;
    const deny = parseBitfield(row.deny);
    if ((deny & DISCORD_VIEW_CHANNEL) === DISCORD_VIEW_CHANNEL) return true;
  }
  return false;
}

/**
 * Channels a normal member can see: not denied at channel or parent category.
 * Curated channels without Discord overwrites stay visible.
 */
export function isChannelVisibleToNormalMember(
  channel: SeedChannel,
  categoriesById: Map<string, SeedCategory>,
): boolean {
  if (everyoneDeniedView(channel.overwrites)) return false;
  if (channel.categoryId) {
    const cat = categoriesById.get(channel.categoryId);
    if (cat && everyoneDeniedView(cat.overwrites)) return false;
  }
  return true;
}

/** Snapshot subset as seen by a normal (@everyone) viewer. */
export function filterSnapshotForNormalViewer(
  snapshot: SeedSnapshot,
): SeedSnapshot {
  const categoriesById = new Map(
    (snapshot.categories ?? []).map((c) => [c.id, c]),
  );
  const channels = snapshot.channels.filter((ch) =>
    isChannelVisibleToNormalMember(ch, categoriesById),
  );
  const visibleIds = new Set(channels.map((c) => c.id));
  const usedCategoryIds = new Set(
    channels.map((c) => c.categoryId).filter((id): id is string => !!id),
  );
  const categories = (snapshot.categories ?? []).filter((c) => {
    if (everyoneDeniedView(c.overwrites)) return false;
    return usedCategoryIds.has(c.id);
  });
  const forumPosts = (snapshot.forumPosts ?? []).filter((p) =>
    visibleIds.has(p.forumChannelId),
  );

  return {
    ...snapshot,
    categories,
    channels,
    forumPosts,
    mentionChannelNames: channels.map((c) => c.name),
    voiceSideChats: snapshot.voiceSideChats
      ? Object.fromEntries(
          Object.entries(snapshot.voiceSideChats).filter(([id]) =>
            visibleIds.has(id),
          ),
        )
      : undefined,
  };
}
