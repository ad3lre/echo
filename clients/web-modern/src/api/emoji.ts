import { echoFetch } from './http';

export type LiveEmojiLibraryEmoji = {
  id: string;
  serverId?: string;
  name: string;
  animated: boolean;
  imageUrl: string;
  useCount: number;
  sourceDiscordEmojiId?: string | null;
};

export type LiveEmojiLibraryPack = {
  id: string;
  name: string;
  source: 'market' | 'custom';
  marketPackId: string | null;
  position: number;
  description: string;
  listedInMarket: boolean;
  marketSettings: unknown;
  emojis: LiveEmojiLibraryEmoji[];
};

export async function fetchServerEmojiLibrary(
  serverId: string,
): Promise<{ packs: LiveEmojiLibraryPack[] }> {
  return (await echoFetch(
    `/servers/${encodeURIComponent(serverId)}/emoji-library`,
  )) as { packs: LiveEmojiLibraryPack[] };
}
