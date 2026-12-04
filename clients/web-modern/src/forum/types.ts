export type ForumSort = 'latest_activity' | 'creation_date';

export type ForumViewMode = 'grid' | 'list';

export type ForumPost = {
  id: string;
  forumChannelId: string;
  title: string;
  preview: string;
  authorId: string;
  createdAt: string;
  lastActivityAt: string;
  messageCount: number;
  pinned?: boolean;
  /** Closed after discussion — moderators can reopen. */
  locked?: boolean;
  /**
   * When false, this post never accepts replies (announcement-style).
   * Distinct from `locked` (which implies a thread that was open).
   * Defaults to true when omitted.
   */
  repliesAllowed?: boolean;
  archived?: boolean;
  /** Soft topic chips for hub filtering. */
  tags?: string[];
  coverImageUrl?: string;
};

export type ForumCreatorDefaults = {
  managePostFlags: boolean;
  deleteOwnPost: boolean;
  moderateMessagesInOwnPost: boolean;
};
