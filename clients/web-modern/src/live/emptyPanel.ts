import type { ServerPanelModel } from '../server-panel/types';

export function emptyServerPanel(
  partial?: Partial<ServerPanelModel>,
): ServerPanelModel {
  return {
    id: partial?.id ?? '',
    name: partial?.name ?? 'Server',
    subtitle: partial?.subtitle ?? '',
    bannerSrc: partial?.bannerSrc,
    iconSrc: partial?.iconSrc,
    textChannels: partial?.textChannels ?? [],
    forumChannels: partial?.forumChannels,
    voiceChannels: partial?.voiceChannels ?? [],
    channelCategories: partial?.channelCategories,
    dms: partial?.dms ?? [],
    self: partial?.self ?? { name: 'You', email: 'you' },
  };
}
