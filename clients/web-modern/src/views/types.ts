import type { UtilityNavId } from '../server-panel';

export type WorkspaceView =
  | { kind: 'utility'; id: UtilityNavId }
  | {
      kind: 'text';
      channelId: string;
      name: string;
      iconKey?: string;
      /** Scroll + flash this message after opening from a notification. */
      highlightMessageId?: string;
    }
  | { kind: 'voice'; channelId: string; name: string; iconKey?: string }
  | {
      kind: 'forum';
      channelId: string;
      name: string;
      iconKey?: string;
      postId?: string;
    };
