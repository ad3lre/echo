import type { LiveCategory, LiveServer, LiveWorkspace } from '../api';
import { resolveMediaUrl } from '../media';
import type { RailServer } from '../shell/LeftRail';
import type {
  ChannelCategoryGroup,
  ForumChannel,
  ServerPanelModel,
  TextChannel,
  VoiceChannel,
} from '../server-panel/types';

function channelType(raw?: string): 'text' | 'voice' | 'forum' | 'other' {
  const t = (raw ?? '').toLowerCase();
  if (t === 'voice' || t === 'stage') return 'voice';
  if (t === 'forum') return 'forum';
  if (t === 'text' || t === 'announcement' || !t) return 'text';
  return 'other';
}

function categoriesToGroups(cats: LiveCategory[]): ChannelCategoryGroup[] {
  return cats.map((cat) => {
    const textChannels: TextChannel[] = [];
    const voiceChannels: VoiceChannel[] = [];
    const forumChannels: ForumChannel[] = [];

    const push = (ch: { id: string; name: string; type?: string }) => {
      const kind = channelType(ch.type);
      if (kind === 'voice') voiceChannels.push({ id: ch.id, name: ch.name });
      else if (kind === 'forum')
        forumChannels.push({ id: ch.id, name: ch.name });
      else if (kind === 'text') textChannels.push({ id: ch.id, name: ch.name });
    };

    if (
      cat.textChannels?.length ||
      cat.voiceChannels?.length ||
      cat.forumChannels?.length
    ) {
      for (const ch of cat.textChannels ?? []) push(ch);
      for (const ch of cat.voiceChannels ?? [])
        push({ ...ch, type: ch.type ?? 'voice' });
      for (const ch of cat.forumChannels ?? [])
        push({ ...ch, type: ch.type ?? 'forum' });
    } else {
      for (const ch of cat.channels ?? []) push(ch);
    }

    return {
      id: cat.id,
      title: cat.name,
      textChannels: textChannels.length ? textChannels : undefined,
      voiceChannels: voiceChannels.length ? voiceChannels : undefined,
      forumChannels: forumChannels.length ? forumChannels : undefined,
    };
  });
}

function flattenChannels(groups: ChannelCategoryGroup[]) {
  const textChannels: TextChannel[] = [];
  const voiceChannels: VoiceChannel[] = [];
  const forumChannels: ForumChannel[] = [];
  for (const group of groups) {
    if (group.textChannels) textChannels.push(...group.textChannels);
    if (group.voiceChannels) voiceChannels.push(...group.voiceChannels);
    if (group.forumChannels) forumChannels.push(...group.forumChannels);
  }
  return { textChannels, voiceChannels, forumChannels };
}

export function liveServersToRail(servers: LiveServer[]): RailServer[] {
  return servers.map((server) => ({
    id: server.id,
    name: server.name,
    src: resolveMediaUrl(server.iconUrl) || '',
  }));
}

export function liveWorkspaceToPanels(
  workspace: LiveWorkspace,
  self: { name: string; email: string },
): Record<string, ServerPanelModel> {
  const panels: Record<string, ServerPanelModel> = {};
  for (const server of workspace.servers) {
    const cats = workspace.categoriesByServer[server.id] ?? [];
    const channelCategories = categoriesToGroups(cats);
    const flat = flattenChannels(channelCategories);
    panels[server.id] = {
      id: server.id,
      name: server.name,
      subtitle: server.description || 'Server',
      bannerSrc: resolveMediaUrl(server.bannerUrl),
      iconSrc: resolveMediaUrl(server.iconUrl),
      textChannels: flat.textChannels,
      voiceChannels: flat.voiceChannels,
      forumChannels: flat.forumChannels.length ? flat.forumChannels : undefined,
      channelCategories: channelCategories.length
        ? channelCategories
        : undefined,
      dms: [],
      self,
    };
  }
  return panels;
}
