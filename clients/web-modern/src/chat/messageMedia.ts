import {
  applyGifProvidersToMessage,
  enrichMessageGifs,
  extractGifShareUrls,
  resolveGifMediaUrl,
  syncResolveGifMediaUrl,
} from './gifProviders';
import { resolveLinkEmbeds } from './linkEmbeds';
import type { ChatAttachment, ChatLinkEmbed, ChatMessage } from './types';

/** Sync: embeds + GIF attachments for outgoing / hydrated messages. */
export function resolveMessageMedia(
  text: string,
  attachments?: ChatAttachment[],
): {
  text: string;
  attachments?: ChatAttachment[];
  embeds?: ChatLinkEmbed[];
} {
  const embeds = resolveLinkEmbeds(text);
  return applyGifProvidersToMessage({
    text,
    ...(attachments?.length ? { attachments } : {}),
    ...(embeds.length ? { embeds } : {}),
  });
}

/** Async: finish resolving Tenor/Klipy share links to media CDN URLs. */
export async function resolveMessageMediaAsync(
  text: string,
  attachments?: ChatAttachment[],
): Promise<{
  text: string;
  attachments?: ChatAttachment[];
  embeds?: ChatLinkEmbed[];
}> {
  const shares = extractGifShareUrls(text);
  await Promise.all(
    shares.map(async (share) => {
      if (syncResolveGifMediaUrl(share)) return;
      await resolveGifMediaUrl(share);
    }),
  );
  return resolveMessageMedia(text, attachments);
}

export async function enrichChatMessage(
  message: ChatMessage,
): Promise<ChatMessage> {
  return enrichMessageGifs(message);
}
