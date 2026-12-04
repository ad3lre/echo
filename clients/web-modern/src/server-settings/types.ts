export type ServerNotificationLevel =
  | 'all'
  /** Alias for all-messages rail glyph wiring / legacy Echo. */
  | 'all_messages'
  | 'mentions'
  | 'mentions_direct'
  | 'none';

export const SERVER_NOTIFICATION_OPTIONS: Array<{
  value: ServerNotificationLevel;
  label: string;
  description: string;
}> = [
  {
    value: 'all',
    label: 'All messages',
    description: 'Get notified for every message in this server.',
  },
  {
    value: 'mentions',
    label: 'Only @mentions',
    description: 'Only when someone mentions you or a role you have.',
  },
  {
    value: 'mentions_direct',
    label: 'Direct mentions',
    description: 'Only when someone @mentions you directly.',
  },
  {
    value: 'none',
    label: 'Nothing',
    description: 'Mute this server — no notifications.',
  },
];

export type ServerSettingsSection =
  | 'Overview'
  | 'Members'
  | 'Roles'
  | 'Security'
  | 'Access'
  | 'Bans'
  | 'Audit Log'
  | 'Danger Zone';

export type ServerSettingsGroup =
  | 'General'
  | 'Community'
  | 'Access'
  | 'Safety'
  | 'Danger zone';

export type ServerSettingsSectionGroup = {
  label: ServerSettingsGroup;
  items: ServerSettingsSection[];
};

export const SERVER_SETTINGS_SECTION_GROUPS: ServerSettingsSectionGroup[] = [
  {
    label: 'General',
    items: ['Overview'],
  },
  {
    label: 'Community',
    items: ['Members', 'Roles'],
  },
  {
    label: 'Access',
    items: ['Security', 'Access'],
  },
  {
    label: 'Safety',
    items: ['Bans', 'Audit Log'],
  },
  {
    label: 'Danger zone',
    items: ['Danger Zone'],
  },
];

export const SERVER_SETTINGS_SECTION_COPY: Record<
  ServerSettingsSection,
  string
> = {
  Overview: 'Manage branding and the core information members see first.',
  Members: 'Members, roles, profiles, and moderation shortcuts.',
  Roles:
    'Review the role ladder, member distribution, and default permissions.',
  Security: 'Verification gates and guest access for who can participate.',
  Access:
    'Who can discover and join this server, plus optional join applications.',
  Bans: 'Banned members, reasons, and moderation ownership.',
  'Audit Log': 'Administrative actions and moderation events.',
  'Danger Zone': 'High-risk actions for ownership, archival, and deletion.',
};

export type ServerJoinMode = 'public' | 'invite' | 'private';

export type ServerSettingsState = {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  vanityCode: string;
  /** Soft discovery tags shown on the server card. */
  tags: string[];
  /** Text channel id new members land in. */
  welcomeChannelId: string;
  bannerSrc?: string;
  iconSrc?: string;
  /** Soften the channel-header banner with frosted blur. */
  bannerBlur: boolean;
  /** Darken the channel-header banner for readability. */
  bannerBlackout: boolean;
  publicDiscoverable: boolean;
  verificationLevel: 'none' | 'email' | 'joined' | 'verified';
  defaultNotifications: ServerNotificationLevel;
  joinMode: ServerJoinMode;
  requireEmail: boolean;
  requirePhone: boolean;
  require2fa: boolean;
  requireMature: boolean;
  allowGuests: boolean;
  applicationsEnabled: boolean;
  /** Short-text questions applicants answer when join applications are on. */
  applicationQuestions: string[];
};

export function defaultServerSettings(input: {
  id: string;
  name: string;
  subtitle?: string;
}): ServerSettingsState {
  return {
    id: input.id,
    name: input.name,
    subtitle: input.subtitle ?? '',
    description: '',
    vanityCode: input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    tags: [],
    welcomeChannelId: '',
    bannerBlur: false,
    bannerBlackout: false,
    publicDiscoverable: false,
    verificationLevel: 'none',
    defaultNotifications: 'all',
    joinMode: 'public',
    requireEmail: false,
    requirePhone: false,
    require2fa: false,
    requireMature: false,
    allowGuests: false,
    applicationsEnabled: false,
    applicationQuestions: ['Why do you want to join?'],
  };
}
