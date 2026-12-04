export type ChannelKind = 'text' | 'voice' | 'forum';

export type ChannelSettingsTab =
  | 'overview'
  | 'permissions'
  | 'format'
  | 'forum_creator'
  | 'discord_sync'
  | 'danger_zone';

/** Echo category settings tabs (no Discord-import-only panels). */
export type CategorySettingsTab = 'overview' | 'permissions' | 'danger_zone';

export type ForumCreatorDefaults = {
  managePostFlags: boolean;
  deleteOwnPost: boolean;
  moderateMessagesInOwnPost: boolean;
};

export const FORUM_CREATOR_DEFAULTS: ForumCreatorDefaults = {
  managePostFlags: true,
  deleteOwnPost: true,
  moderateMessagesInOwnPost: false,
};

export type PermissionTriState = 'inherit' | 'allow' | 'deny';

export type ChannelPermissionKey =
  | 'viewChannel'
  | 'manageChannel'
  | 'managePermissions'
  | 'manageWebhooks'
  | 'createInvite'
  | 'sendMessages'
  | 'readMessageHistory'
  | 'manageMessages'
  | 'bypassSlowmode'
  | 'sendTTS'
  | 'embedLinks'
  | 'attachFiles'
  | 'sendVoiceMessages'
  | 'addReactions'
  | 'useExternalEmoji'
  | 'useExternalStickers'
  | 'mentionEveryone'
  | 'useApplicationCommands'
  | 'useExternalApps'
  | 'createPolls'
  | 'sendMessagesInThreads'
  | 'createPublicThreads'
  | 'createPrivateThreads'
  | 'manageThreads'
  | 'connect'
  | 'speak'
  | 'useVoiceActivity'
  | 'video'
  | 'prioritySpeaker'
  | 'stream'
  | 'requestToSpeak'
  | 'muteMembers'
  | 'deafenMembers'
  | 'moveMembers'
  | 'useEmbeddedActivities'
  | 'useSoundboard'
  | 'useExternalSounds'
  | 'createEvents'
  | 'manageEvents';

export type ChannelPermissionDef = {
  key: ChannelPermissionKey;
  label: string;
  group: string;
};

/** Echo overwrite row — @members base, role, or member. */
export type PermissionOverwriteTargetType = 'members' | 'role' | 'member';

export type ChannelPermissionOverride = {
  targetType: PermissionOverwriteTargetType;
  /** Required for role / member rows. */
  targetId?: string | null;
  values: Partial<Record<ChannelPermissionKey, PermissionTriState>>;
};

export type PermissionSubjectOption = {
  id: string;
  label: string;
  subtitle?: string;
  color?: string;
  avatarSrc?: string;
};

export type ChannelSettingsState = {
  id: string;
  name: string;
  kind: ChannelKind;
  categoryId: string;
  /** Echo iconKey — empty means type/name heuristic. */
  iconKey: string;
  nsfw: boolean;
  slowModeSeconds: number;
  userLimit: number;
  /** null = server default */
  bitrateKbps: number | null;
  syncWithCategory: boolean;
  overrides: ChannelPermissionOverride[];
  messageFormatTemplate: string;
  messageFormatHard: boolean;
  autoDeleteSyncedToCategory: boolean;
  autoDeleteAfterSeconds: number;
  forumCreator: ForumCreatorDefaults;
};

export type ChannelCategoryOption = {
  id: string;
  label: string;
};

export type ChannelSettingsTarget = {
  serverId: string;
  serverName: string;
  channel: ChannelSettingsState;
  categories: ChannelCategoryOption[];
  roleOptions: PermissionSubjectOption[];
  memberOptions: PermissionSubjectOption[];
};

/** Echo category settings snapshot — rename, auto-delete, permission defaults. */
export type CategorySettingsState = {
  id: string;
  name: string;
  autoDeleteAfterSeconds: number;
  overrides: ChannelPermissionOverride[];
};

export type CategorySettingsTarget = {
  serverId: string;
  serverName: string;
  category: CategorySettingsState;
  channelCount: number;
  roleOptions: PermissionSubjectOption[];
  memberOptions: PermissionSubjectOption[];
};

export const CHANNEL_TAB_COPY: Record<
  ChannelSettingsTab,
  { title: string; description: string }
> = {
  overview: {
    title: 'Overview',
    description:
      'Set the channel name, category, slowmode, and other channel options.',
  },
  permissions: {
    title: 'Permissions',
    description: 'Control who can see this channel and what they can do here.',
  },
  format: {
    title: 'Format',
    description:
      'Default text inserted in the message box. Soft: users can delete it. Hard: prefix stays and is enforced when sending text.',
  },
  forum_creator: {
    title: 'Post creators',
    description:
      'Defaults for members who start a post: extra control over their own thread without server-wide mod permissions.',
  },
  discord_sync: {
    title: 'Discord sync',
    description:
      'Read-only bridge status for this channel. Soft demo chrome — no live Discord connection.',
  },
  danger_zone: {
    title: 'Danger Zone',
    description:
      'Sensitive actions that permanently remove this channel. Proceed carefully.',
  },
};

export const CATEGORY_TAB_COPY: Record<
  CategorySettingsTab,
  { title: string; description: string }
> = {
  overview: {
    title: 'Overview',
    description:
      'Rename this category. Channels that match category permissions use the Permissions tab.',
  },
  permissions: {
    title: 'Permissions',
    description:
      'Set default permissions for this category. Channels that sync with the category use these rules.',
  },
  danger_zone: {
    title: 'Danger Zone',
    description:
      'Sensitive actions that permanently remove this category. Proceed carefully.',
  },
};

export const SLOW_MODE_OPTIONS: { label: string; value: number }[] = [
  { label: 'Off', value: 0 },
  { label: '5 seconds', value: 5 },
  { label: '10 seconds', value: 10 },
  { label: '15 seconds', value: 15 },
  { label: '30 seconds', value: 30 },
  { label: '1 minute', value: 60 },
  { label: '5 minutes', value: 300 },
  { label: '10 minutes', value: 600 },
  { label: '15 minutes', value: 900 },
  { label: '1 hour', value: 3600 },
  { label: '6 hours', value: 21600 },
  { label: '24 hours', value: 86400 },
];

export const AUTO_DELETE_OPTIONS: { label: string; value: number }[] = [
  { label: 'Off', value: 0 },
  { label: '1 hour', value: 3600 },
  { label: '24 hours', value: 86400 },
  { label: '3 days', value: 259200 },
  { label: '1 week', value: 604800 },
];

export function defaultChannelSettings(input: {
  id: string;
  name: string;
  kind: ChannelKind;
  categoryId: string;
  iconKey?: string;
}): ChannelSettingsState {
  return {
    id: input.id,
    name: input.name,
    kind: input.kind,
    categoryId: input.categoryId,
    iconKey: input.iconKey ?? '',
    nsfw: false,
    slowModeSeconds: 0,
    userLimit: 0,
    bitrateKbps: null,
    syncWithCategory: true,
    overrides: [],
    messageFormatTemplate: '',
    messageFormatHard: false,
    autoDeleteSyncedToCategory: true,
    autoDeleteAfterSeconds: 0,
    forumCreator: { ...FORUM_CREATOR_DEFAULTS },
  };
}

export function defaultCategorySettings(input: {
  id: string;
  name: string;
}): CategorySettingsState {
  return {
    id: input.id,
    name: input.name,
    autoDeleteAfterSeconds: 0,
    overrides: [],
  };
}

export function overwriteRowKey(row: ChannelPermissionOverride): string {
  if (row.targetType === 'members') return 'members';
  return `${row.targetType}:${row.targetId ?? ''}`;
}
