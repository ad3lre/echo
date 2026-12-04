export type ModerationAction = 'kick' | 'timeout' | 'ban';

export const MODERATION_ACTION_LABEL: Record<ModerationAction, string> = {
  kick: 'Kick',
  timeout: 'Timeout',
  ban: 'Ban',
};

export const MODERATION_ACTION_CONSEQUENCE: Record<ModerationAction, string> = {
  kick: 'They’ll be removed from the server but can rejoin with an invite.',
  timeout: 'They won’t be able to send messages or join voice for a while.',
  ban: 'They’ll be removed and blocked from rejoining until unbanned.',
};

export type ReportReasonId =
  | 'spam'
  | 'harassment'
  | 'hate'
  | 'violence'
  | 'other';

export const REPORT_REASON_OPTIONS: Array<{
  id: ReportReasonId;
  label: string;
}> = [
  { id: 'spam', label: 'Spam' },
  { id: 'harassment', label: 'Harassment' },
  { id: 'hate', label: 'Hate' },
  { id: 'violence', label: 'Violence' },
  { id: 'other', label: 'Other' },
];
