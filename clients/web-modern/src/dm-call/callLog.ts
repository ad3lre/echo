import type { ChatMessage } from '../chat/types';

export type DmCallLogKind =
  | 'started'
  | 'joined'
  | 'ended'
  | 'declined'
  | 'missed';

function clockLabel(date = new Date()): string {
  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Centered system rows for DM/group call lifecycle. */
export function makeDmCallLogMessage(
  conversationId: string,
  kind: DmCallLogKind,
  opts: {
    actorName: string;
    isGroup: boolean;
    groupName?: string;
  },
): ChatMessage {
  const now = new Date();
  const noun = opts.isGroup ? 'group call' : 'call';
  const inGroup = opts.isGroup && opts.groupName ? ` in ${opts.groupName}` : '';
  const who = opts.actorName === 'You' ? 'You' : opts.actorName;

  let text: string;
  switch (kind) {
    case 'started':
      text = `📞 ${who} started a ${noun}${inGroup} · ${clockLabel(now)}`;
      break;
    case 'joined':
      text = `✅ ${who} joined the ${noun}${inGroup} · ${clockLabel(now)}`;
      break;
    case 'ended':
      text = `📴 ${who} ended the ${noun}${inGroup} · ${clockLabel(now)}`;
      break;
    case 'declined':
      text = `📵 ${who} declined the ${noun}${inGroup} · ${clockLabel(now)}`;
      break;
    case 'missed':
      text = `📵 No answer · ${noun}${inGroup} · ${clockLabel(now)}`;
      break;
  }

  return {
    id: `local_dm_call_log:${conversationId}:${kind}:${now.getTime()}`,
    authorId: 'call',
    text,
    timestamp: now.toISOString(),
    time: clockLabel(now),
    day: 'Today',
    system: true,
    systemKind: 'call',
  };
}
