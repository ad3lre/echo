/**
 * Build ServerPanelModel channel structure from a SeedSnapshot (v2 import).
 */
import type {
  ServerPanelModel,
  ChannelCategoryGroup,
} from '../server-panel/types';
import { publicAsset } from '../media';
import type { SeedChannel, SeedSnapshot } from './types';
import { displayCategoryTitle } from './discord/iconHeuristics';

function asText(ch: SeedChannel) {
  return { id: ch.id, name: ch.name, iconKey: ch.iconKey };
}

function asForum(ch: SeedChannel) {
  return { id: ch.id, name: ch.name, iconKey: ch.iconKey };
}

function asVoice(ch: SeedChannel) {
  return { id: ch.id, name: ch.name, iconKey: ch.iconKey };
}

function sortChannels(a: SeedChannel, b: SeedChannel): number {
  return (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name);
}

/** Map snapshot → panel channel lists + Discord-faithful categories. */
export function buildServerPanelFromSnapshot(
  snapshot: SeedSnapshot,
  options?: {
    dms?: ServerPanelModel['dms'];
    self?: ServerPanelModel['self'];
  },
): ServerPanelModel {
  const channels = [...snapshot.channels].sort(sortChannels);
  const textChannels = channels.filter((c) => c.type === 'text').map(asText);
  const forumChannels = channels.filter((c) => c.type === 'forum').map(asForum);
  const voiceChannels = channels.filter((c) => c.type === 'voice').map(asVoice);

  const categories = [...(snapshot.categories ?? [])].sort(
    (a, b) => a.position - b.position || a.name.localeCompare(b.name),
  );

  const rootChannels = channels.filter((c) => !c.categoryId).sort(sortChannels);

  const channelCategories: ChannelCategoryGroup[] = [];

  // Uncategorized roots as a synthetic top group when present.
  if (rootChannels.length) {
    channelCategories.push({
      id: `${snapshot.serverId}-cat-root`,
      title: 'Info',
      textChannels: rootChannels.filter((c) => c.type === 'text').map(asText),
      forumChannels: rootChannels
        .filter((c) => c.type === 'forum')
        .map(asForum),
      voiceChannels: rootChannels
        .filter((c) => c.type === 'voice')
        .map(asVoice),
    });
  }

  for (const cat of categories) {
    const kids = channels
      .filter((c) => c.categoryId === cat.id)
      .sort(sortChannels);
    if (!kids.length) continue;
    channelCategories.push({
      id: cat.id,
      title: displayCategoryTitle(cat.name),
      textChannels: kids.filter((c) => c.type === 'text').map(asText),
      forumChannels: kids.filter((c) => c.type === 'forum').map(asForum),
      voiceChannels: kids.filter((c) => c.type === 'voice').map(asVoice),
    });
  }

  // Drop empty buckets from the synthetic root group.
  const cleaned = channelCategories
    .map((group) => ({
      ...group,
      textChannels: group.textChannels?.length ? group.textChannels : undefined,
      forumChannels: group.forumChannels?.length
        ? group.forumChannels
        : undefined,
      voiceChannels: group.voiceChannels?.length
        ? group.voiceChannels
        : undefined,
    }))
    .filter(
      (group) =>
        (group.textChannels?.length ?? 0) +
          (group.forumChannels?.length ?? 0) +
          (group.voiceChannels?.length ?? 0) >
        0,
    );

  return {
    id: snapshot.serverId,
    name: snapshot.serverName,
    subtitle:
      snapshot.guild?.description?.slice(0, 48) ?? 'Official Echo Server…',
    bannerSrc: snapshot.guild?.bannerSrc ?? publicAsset('banner-echo.jpg'),
    iconSrc: snapshot.guild?.iconSrc ?? publicAsset('server-echo.png'),
    textChannels,
    forumChannels,
    voiceChannels,
    channelCategories: cleaned.length ? cleaned : undefined,
    dms: options?.dms ?? [],
    self: options?.self ?? { name: 'You', email: 'you' },
  };
}
