import type {
  ChannelKind,
  ChannelPermissionDef,
  ChannelPermissionKey,
} from './types';

export const CHANNEL_PERMISSION_GROUPS = [
  'Access',
  'Messaging',
  'Media & links',
  'Reactions & emoji',
  'Mentions',
  'Apps & commands',
  'Polls',
  'Threads',
  'Voice',
  'Voice moderation',
  'Activities & events',
] as const;

export type ChannelPermissionGroup = (typeof CHANNEL_PERMISSION_GROUPS)[number];

export const GENERAL_PERMISSION_DEFS: ChannelPermissionDef[] = [
  { key: 'viewChannel', label: 'View channel', group: 'Access' },
  { key: 'manageChannel', label: 'Manage channel', group: 'Access' },
  { key: 'managePermissions', label: 'Manage permissions', group: 'Access' },
  { key: 'manageWebhooks', label: 'Manage webhooks', group: 'Access' },
  { key: 'createInvite', label: 'Create invite', group: 'Access' },
];

export const VOICE_ONLY_PERMISSION_DEFS: ChannelPermissionDef[] = [
  { key: 'connect', label: 'Connect', group: 'Voice' },
  { key: 'speak', label: 'Speak', group: 'Voice' },
  { key: 'useVoiceActivity', label: 'Use Voice Activity', group: 'Voice' },
  { key: 'video', label: 'Video', group: 'Voice' },
  { key: 'prioritySpeaker', label: 'Use priority speaker', group: 'Voice' },
  { key: 'stream', label: 'Stream', group: 'Voice' },
  { key: 'requestToSpeak', label: 'Request to speak', group: 'Voice' },
  { key: 'muteMembers', label: 'Mute members', group: 'Voice moderation' },
  { key: 'deafenMembers', label: 'Deafen members', group: 'Voice moderation' },
  { key: 'moveMembers', label: 'Move members', group: 'Voice moderation' },
  {
    key: 'useEmbeddedActivities',
    label: 'Use activities',
    group: 'Activities & events',
  },
  {
    key: 'useSoundboard',
    label: 'Use soundboard',
    group: 'Activities & events',
  },
  {
    key: 'useExternalSounds',
    label: 'Use external sounds',
    group: 'Activities & events',
  },
  { key: 'createEvents', label: 'Create events', group: 'Activities & events' },
  { key: 'manageEvents', label: 'Manage events', group: 'Activities & events' },
];

/** Full text-channel permission list (Echo parity; Threads hidden in editor UI). */
export const TEXT_PERMISSION_DEFS: ChannelPermissionDef[] = [
  ...GENERAL_PERMISSION_DEFS,
  { key: 'sendMessages', label: 'Send messages', group: 'Messaging' },
  {
    key: 'readMessageHistory',
    label: 'Read message history',
    group: 'Messaging',
  },
  { key: 'manageMessages', label: 'Manage messages', group: 'Messaging' },
  { key: 'bypassSlowmode', label: 'Bypass slowmode', group: 'Messaging' },
  {
    key: 'sendTTS',
    label: 'Send text-to-speech messages',
    group: 'Messaging',
  },
  { key: 'embedLinks', label: 'Embed links', group: 'Media & links' },
  { key: 'attachFiles', label: 'Attach files', group: 'Media & links' },
  {
    key: 'sendVoiceMessages',
    label: 'Send voice messages',
    group: 'Media & links',
  },
  { key: 'addReactions', label: 'Add reactions', group: 'Reactions & emoji' },
  {
    key: 'useExternalEmoji',
    label: 'Use external emoji',
    group: 'Reactions & emoji',
  },
  {
    key: 'useExternalStickers',
    label: 'Use external stickers',
    group: 'Reactions & emoji',
  },
  { key: 'mentionEveryone', label: 'Mention all roles', group: 'Mentions' },
  {
    key: 'useApplicationCommands',
    label: 'Use application commands',
    group: 'Apps & commands',
  },
  {
    key: 'useExternalApps',
    label: 'Use external apps',
    group: 'Apps & commands',
  },
  { key: 'createPolls', label: 'Create polls', group: 'Polls' },
  {
    key: 'sendMessagesInThreads',
    label: 'Send messages in threads',
    group: 'Threads',
  },
  {
    key: 'createPublicThreads',
    label: 'Create public threads',
    group: 'Threads',
  },
  {
    key: 'createPrivateThreads',
    label: 'Create private threads',
    group: 'Threads',
  },
  { key: 'manageThreads', label: 'Manage threads', group: 'Threads' },
];

export const VOICE_PERMISSION_DEFS: ChannelPermissionDef[] = [
  ...GENERAL_PERMISSION_DEFS,
  ...VOICE_ONLY_PERMISSION_DEFS,
];

/** Category defaults: text messaging + voice rows (Echo `CHANNEL_PERMISSION_DEFS_CATEGORY`). */
export const CATEGORY_PERMISSION_DEFS: ChannelPermissionDef[] = [
  ...TEXT_PERMISSION_DEFS,
  ...VOICE_ONLY_PERMISSION_DEFS,
];

export type PermissionSurface = ChannelKind | 'category';

/** Echo editor hides Threads group in channel overwrite UI. */
export function permissionDefsForKind(
  kind: PermissionSurface,
): ChannelPermissionDef[] {
  const defs =
    kind === 'category'
      ? CATEGORY_PERMISSION_DEFS
      : kind === 'voice'
        ? VOICE_PERMISSION_DEFS
        : TEXT_PERMISSION_DEFS;
  return defs.filter((def) => def.group !== 'Threads');
}

export function groupPermissionDefs(
  defs: ChannelPermissionDef[],
): Array<[string, ChannelPermissionDef[]]> {
  const map = new Map<string, ChannelPermissionDef[]>();
  for (const def of defs) {
    const bucket = map.get(def.group) ?? [];
    bucket.push(def);
    map.set(def.group, bucket);
  }
  return CHANNEL_PERMISSION_GROUPS.filter((group) => map.has(group)).map(
    (group) => [group, map.get(group)!],
  );
}

export const ALL_PERMISSION_KEYS = [
  ...TEXT_PERMISSION_DEFS,
  ...VOICE_ONLY_PERMISSION_DEFS,
].map((def) => def.key) as ChannelPermissionKey[];
