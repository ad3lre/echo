import { plainMarkdown } from './markdown/parseMessageMarkdown';
import type { ChatMessage } from './types';

export type PinnedMessagePreview = {
  id: string;
  authorId: string;
  authorName: string;
  preview: string;
  time: string;
  day: string;
};

type ChannelPinState = {
  seeded: boolean;
  ids: Set<string>;
};

/** Local-only pin store (per channel). Demo / session — not persisted. */
const channelPins = new Map<string, ChannelPinState>();
const pinListeners = new Set<() => void>();
let pinEpoch = 0;

function notifyPins() {
  pinEpoch += 1;
  for (const listener of pinListeners) listener();
}

export function subscribePinnedMessages(listener: () => void): () => void {
  pinListeners.add(listener);
  return () => pinListeners.delete(listener);
}

export function getPinnedMessagesEpoch(): number {
  return pinEpoch;
}

/** Seed demo pins once per channel (keeps user toggles). */
export function ensureChannelPinsSeeded(
  channelId: string,
  demoMessageIds: string[],
) {
  let state = channelPins.get(channelId);
  if (!state) {
    channelPins.set(channelId, {
      seeded: true,
      ids: new Set(demoMessageIds),
    });
    notifyPins();
    return;
  }
  if (state.seeded) return;
  for (const id of demoMessageIds) state.ids.add(id);
  state.seeded = true;
  notifyPins();
}

export function getPinnedMessageIds(channelId: string): string[] {
  const state = channelPins.get(channelId);
  return state ? [...state.ids] : [];
}

export function isMessagePinned(channelId: string, messageId: string): boolean {
  return channelPins.get(channelId)?.ids.has(messageId) ?? false;
}

/** @returns whether the message is pinned after the toggle. */
export function togglePinnedMessage(
  channelId: string,
  messageId: string,
): boolean {
  let state = channelPins.get(channelId);
  if (!state) {
    state = { seeded: true, ids: new Set() };
    channelPins.set(channelId, state);
  }
  if (state.ids.has(messageId)) {
    state.ids.delete(messageId);
    notifyPins();
    return false;
  }
  state.ids.add(messageId);
  notifyPins();
  return true;
}

function previewText(message: ChatMessage): string {
  if (message.poll) return `Poll · ${message.poll.question}`;
  const clean =
    plainMarkdown(message.text) || message.text.replace(/\s+/g, ' ').trim();
  if (clean) return clean.length > 96 ? `${clean.slice(0, 95)}…` : clean;
  if (message.attachments?.length) {
    return `Attachment${message.attachments.length > 1 ? 's' : ''}`;
  }
  return 'Message';
}

/** Pick 2–4 demo pins from channel history (stable per message list). */
export function selectDemoPinnedMessages(
  messages: ChatMessage[],
): ChatMessage[] {
  const candidates = messages.filter(
    (row) =>
      !row.system && (row.text.trim() || row.poll || row.attachments?.length),
  );
  if (candidates.length === 0) return [];

  const pinnedKeyword = candidates.filter((row) =>
    /\bpin(ned|ning)?\b/i.test(row.text),
  );
  const picks: ChatMessage[] = [];
  const seen = new Set<string>();

  const push = (row: ChatMessage | undefined) => {
    if (!row || seen.has(row.id)) return;
    seen.add(row.id);
    picks.push(row);
  };

  for (const row of pinnedKeyword.slice(0, 2)) push(row);

  const indexes =
    candidates.length >= 8
      ? [
          1,
          Math.floor(candidates.length / 3),
          Math.floor((candidates.length * 2) / 3),
        ]
      : candidates.length >= 4
        ? [0, 2, candidates.length - 1]
        : candidates.map((_, index) => index);

  for (const index of indexes) {
    if (picks.length >= 4) break;
    push(candidates[index]);
  }

  while (picks.length < Math.min(2, candidates.length)) {
    push(candidates[picks.length]);
  }

  return picks.slice(0, 4);
}

export function toPinnedPreviews(
  messages: ChatMessage[],
  resolveAuthor: (authorId: string) => { name: string },
): PinnedMessagePreview[] {
  return messages.map((message) => {
    const author = resolveAuthor(message.authorId);
    return {
      id: message.id,
      authorId: message.authorId,
      authorName: author.name,
      preview: previewText(message),
      time: message.time,
      day: message.day,
    };
  });
}
