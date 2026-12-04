import type { ChatMember } from './types';

/** Discord / Echo-style typing copy for 1, 2, or many peers. */
export function typingLabel(typers: Pick<ChatMember, 'name'>[]): string {
  const n = typers.length;
  if (n === 0) return '';
  if (n === 1) return `${typers[0]!.name} is typing…`;
  if (n === 2) {
    return `${typers[0]!.name} and ${typers[1]!.name} are typing…`;
  }
  return 'Several people are typing…';
}
