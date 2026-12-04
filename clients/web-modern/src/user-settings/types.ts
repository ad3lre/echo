export type UserSettingsSection =
  | 'Profile'
  | 'Account'
  | 'Friends'
  | 'Notifications'
  | 'Sounds'
  | 'Data & Privacy'
  | 'Discord'
  | 'Google'
  | 'Style'
  | 'Accessibility'
  | 'Voice & Video'
  | 'Keybinds'
  | 'Time & Language'
  | 'Advanced'
  | 'Echo+'
  | 'Subscriptions'
  | 'Terms & policies'
  | 'Report abuse'
  | 'Formatting guide'
  | 'Log out';

export type UserSettingsGroupLabel =
  | 'User'
  | 'External apps'
  | 'App'
  | 'Payment'
  | 'Legal'
  | 'Session';

export type UserSettingsSectionGroup = {
  label: UserSettingsGroupLabel;
  items: UserSettingsSection[];
};

/** Mirrors Echo `USER_SETTINGS_SECTION_GROUPS`. */
export const USER_SETTINGS_SECTION_GROUPS: UserSettingsSectionGroup[] = [
  {
    label: 'User',
    items: [
      'Profile',
      'Account',
      'Friends',
      'Notifications',
      'Sounds',
      'Data & Privacy',
    ],
  },
  { label: 'External apps', items: ['Discord', 'Google'] },
  {
    label: 'App',
    items: [
      'Style',
      'Accessibility',
      'Voice & Video',
      'Keybinds',
      'Time & Language',
      'Advanced',
    ],
  },
  { label: 'Payment', items: ['Echo+', 'Subscriptions'] },
  {
    label: 'Legal',
    items: ['Terms & policies', 'Report abuse', 'Formatting guide'],
  },
  { label: 'Session', items: ['Log out'] },
];

export const USER_SETTINGS_SECTION_COPY: Record<UserSettingsSection, string> = {
  Profile:
    'Shape how people see you across Echo with profile, status, and identity details.',
  Account:
    'Control sign-in details, security, and session management from one place.',
  Friends:
    'Choose who can add you as a friend and how strangers can start direct or message requests.',
  'Terms & policies':
    'Read Echo’s privacy policy, terms of service, and community guidelines.',
  'Report abuse':
    'Report a user or message for spam, harassment, or other policy violations.',
  'Formatting guide':
    'How Markdown and math in chat messages are parsed, styled, and limited.',
  Discord:
    'Link your Discord account to Echo for profile import and a consistent identity across apps.',
  Google: 'Link your Google account for sign-in across Echo.',
  'Log out': 'End this session on this device. You can sign in again anytime.',
  'Data & Privacy':
    'Export your account data and manage removal. Friend and DM request preferences are under Friends.',
  Style:
    'Tune the app look, spacing, and visual treatment to match your setup.',
  Accessibility:
    'Adjust readability, motion, and interaction behavior for comfort and clarity.',
  'Voice & Video':
    'Choose devices and call behavior for voice chats, recordings, and camera use.',
  Notifications:
    'Personal defaults for this browser: desktop alerts, sounds, badges, and mentions. Combine with per-server overrides in the server menu.',
  Sounds:
    'Control all app sounds in one place: master on/off, per-sound toggles, preview, and volume sliders.',
  Keybinds: 'Review shortcuts and customize the actions you use most often.',
  'Time & Language':
    'Set language, region, timezone, and timestamp formatting preferences.',
  'Echo+':
    'Unlock bigger uploads, higher quality streaming, and exclusive perks with Echo+ and Echo Black.',
  Subscriptions:
    'Track plan status, renewals, payment methods, invoices, and what is included in your subscription.',
  Advanced: 'Optional developer shortcuts for this browser.',
};

/** Echo theme ids (capitalized like Echo `EchoThemeId`). */
export type ThemeChoice = 'Amoled' | 'Dark' | 'Light' | 'Sunny';
export type DensityChoice = 'Compact' | 'Comfortable' | 'Spacious';
export type EchoPlanId = 'free' | 'plus' | 'black';
export type BillingCycle = 'monthly' | 'yearly';
export type VoiceProcessingMode = 'krisp' | 'browser' | 'native';
export type VideoQualityPreset = '720p' | '480p' | '360p' | '180p';
export type KrispQuality = 'low' | 'medium' | 'high';

/** Mirrors Echo `EchoSoundId` / `ECHO_SOUND_SOURCE_FILES`. */
export type SoundEventId =
  | 'streamStart'
  | 'streamEnd'
  | 'videoStart'
  | 'videoEnd'
  | 'streamJoinSelf'
  | 'streamViewerArrive'
  | 'joinVoiceChannel'
  | 'streamViewerLeave'
  | 'pttOn'
  | 'pttOff'
  | 'vcMute'
  | 'vcUnmute'
  | 'vcDeafen'
  | 'vcUndeafen'
  | 'pingActive'
  | 'pingDirectMention'
  | 'pingDm'
  | 'pingEveryone'
  | 'leaveVc';

/** Mirrors Echo `KeybindActionId`. */
export type KeybindActionId =
  | 'voice.toggleMute'
  | 'voice.toggleDeafen'
  | 'navigation.quickSwitcher'
  | 'navigation.openSearch'
  | 'navigation.markChannelRead'
  | 'navigation.selectRailServer1'
  | 'navigation.selectRailServer2'
  | 'navigation.selectRailServer3'
  | 'navigation.selectRailServer4'
  | 'navigation.selectRailServer5'
  | 'composer.bold'
  | 'composer.italic'
  | 'composer.inlineCode'
  | 'composer.strike'
  | 'composer.spoiler'
  | 'paper.toggleSourceView';

export type UserSettingsState = {
  /* Profile */
  displayName: string;
  username: string;
  bio: string;
  bannerSrc?: string;
  avatarSrc?: string;
  bannerColor: string;
  bannerPositionY: number;
  useSolidBannerFallback: boolean;
  blurBanner: boolean;
  blackoutBanner: boolean;
  refractionBanner: boolean;
  /** Hydrated for shell/rail; not shown on Echo Profile settings pane. */
  customStatus: string;

  /* Account */
  email: string;
  emailVerified: boolean;
  phone: string;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;

  /* Friends — Echo privacySettings names */
  friendRequests: boolean;
  allowMessages: boolean;
  showLastOnline: boolean;

  /* Notifications — Echo notificationSettings names */
  desktopAlerts: boolean;
  unreadBadge: boolean;
  mentionHighlights: boolean;
  ringtoneId: string;

  /* Sounds */
  soundsEnabled: boolean;
  masterVolume: number;
  soundEnabled: Record<SoundEventId, boolean>;
  soundVolume: Record<SoundEventId, number>;

  /* Style */
  theme: ThemeChoice;
  syncSystemTheme: boolean;
  density: DensityChoice;
  saturateAccents: boolean;
  serversAlwaysOn: boolean;
  extendedServerList: boolean;
  railPlacement: 'left' | 'top';
  /** Soft app mark in the rail / PWA-style chrome. */
  appIconId: 'mark' | 'rounded' | 'blobs' | 'guild';
  /** Vibrant accent swatch id → CSS --accent*. */
  accentId: 'indigo' | 'coral' | 'teal' | 'amber' | 'rose' | 'mint';

  /* Accessibility */
  highContrast: boolean;
  dyslexiaFont: boolean;
  showMessageSpacing: boolean;
  solidGlass: boolean;
  reducedMotion: boolean;
  fontScale: number;

  /* Voice & Video */
  inputDevice: string;
  outputDevice: string;
  cameraDevice: string;
  inputVolume: number;
  outputVolume: number;
  echoCancellation: boolean;
  noiseSuppression: boolean;
  /** Krisp BVC / voice isolation. */
  useBVC: boolean;
  krispQuality: KrispQuality;
  autoGainControl: boolean;
  mirrorCamera: boolean;
  videoQuality: VideoQualityPreset;
  voiceProcessingMode: VoiceProcessingMode;
  inputSensitivity: number;
  outboundGateEnabled: boolean;

  /* Keybinds */
  keybinds: Record<KeybindActionId, string>;
  imageViewerScrollPan: boolean;

  /* Time & Language */
  language: string;
  timeZone: string;

  /* Advanced */
  developerMode: boolean;
  bugHunterMode: boolean;
  /** Soft realtime simulation over seed data (no websocket). */
  liveMode: boolean;
  /** Demo: force ServerDownGate (also ?down=1). */
  demoServerDown: boolean;

  /* Integrations */
  discordLinked: boolean;
  googleLinked: boolean;

  /* Payment */
  plan: EchoPlanId;
  billingCycle: BillingCycle;
  echoPlusInterest: boolean;
};

/** Coming-soon flags — mirrors Echo `features/settings/data.ts`. */
export const THEMES_SELECTION_COMING_SOON = false;
/** Soft interest / fake checkout still demo — plan cards are live chrome. */
export const ECHO_PLUS_COMING_SOON = true;
/** Soft demo enable flows ship; real SMS / TOTP stay local-only. */
export const PHONE_VERIFICATION_COMING_SOON = false;
export const TWO_FACTOR_AUTH_COMING_SOON = false;

export const ECHO_SOUND_IDS: SoundEventId[] = [
  'streamStart',
  'streamEnd',
  'videoStart',
  'videoEnd',
  'streamJoinSelf',
  'streamViewerArrive',
  'joinVoiceChannel',
  'streamViewerLeave',
  'pttOn',
  'pttOff',
  'vcMute',
  'vcUnmute',
  'vcDeafen',
  'vcUndeafen',
  'pingActive',
  'pingDirectMention',
  'pingDm',
  'pingEveryone',
  'leaveVc',
];

export const KEYBIND_ACTION_ORDER: KeybindActionId[] = [
  'voice.toggleMute',
  'voice.toggleDeafen',
  'navigation.quickSwitcher',
  'navigation.openSearch',
  'navigation.markChannelRead',
  'navigation.selectRailServer1',
  'navigation.selectRailServer2',
  'navigation.selectRailServer3',
  'navigation.selectRailServer4',
  'navigation.selectRailServer5',
  'composer.bold',
  'composer.italic',
  'composer.inlineCode',
  'composer.strike',
  'composer.spoiler',
  'paper.toggleSourceView',
];

const DEFAULT_KEYBINDS: Record<KeybindActionId, string> = {
  'voice.toggleMute': 'Ctrl+Shift+M',
  'voice.toggleDeafen': 'Ctrl+Shift+D',
  'navigation.quickSwitcher': 'Ctrl+K',
  'navigation.openSearch': 'Ctrl+F',
  'navigation.markChannelRead': '',
  'navigation.selectRailServer1': 'Ctrl+Shift+1',
  'navigation.selectRailServer2': 'Ctrl+Shift+2',
  'navigation.selectRailServer3': 'Ctrl+Shift+3',
  'navigation.selectRailServer4': 'Ctrl+Shift+4',
  'navigation.selectRailServer5': 'Ctrl+Shift+5',
  'composer.bold': 'Ctrl+B',
  'composer.italic': 'Ctrl+I',
  'composer.inlineCode': 'Ctrl+E',
  'composer.strike': 'Ctrl+Shift+S',
  'composer.spoiler': 'Ctrl+Shift+H',
  'paper.toggleSourceView': 'Ctrl+Alt+M',
};

export function defaultUserSettings(seed?: {
  displayName?: string;
  username?: string;
  email?: string;
  bio?: string;
  bannerSrc?: string;
  avatarSrc?: string;
  bannerColor?: string;
  customStatus?: string;
}): UserSettingsState {
  const soundEnabled = Object.fromEntries(
    ECHO_SOUND_IDS.map((id) => [id, true]),
  ) as Record<SoundEventId, boolean>;
  const soundVolume = Object.fromEntries(
    ECHO_SOUND_IDS.map((id) => [id, 100]),
  ) as Record<SoundEventId, number>;

  return {
    displayName: seed?.displayName ?? 'You',
    username: seed?.username ?? 'devuser',
    bio: seed?.bio ?? 'Building Echo Modern — soft shells, no hard edges.',
    bannerSrc: seed?.bannerSrc,
    avatarSrc: seed?.avatarSrc,
    bannerColor:
      seed?.bannerColor ?? 'linear-gradient(135deg, #5865f2, #00a8fc)',
    bannerPositionY: 50,
    useSolidBannerFallback: false,
    blurBanner: false,
    blackoutBanner: false,
    refractionBanner: false,
    customStatus: seed?.customStatus ?? 'Shipping soft surfaces',

    email: seed?.email ?? 'you',
    emailVerified: true,
    phone: '',
    phoneVerified: false,
    twoFactorEnabled: false,

    friendRequests: true,
    allowMessages: true,
    showLastOnline: true,

    desktopAlerts: true,
    unreadBadge: true,
    mentionHighlights: true,
    ringtoneId: 'echo-chime',

    soundsEnabled: true,
    masterVolume: 100,
    soundEnabled,
    soundVolume,

    theme: 'Dark',
    syncSystemTheme: true,
    density: 'Comfortable',
    saturateAccents: false,
    serversAlwaysOn: false,
    extendedServerList: false,
    railPlacement: 'left',
    appIconId: 'mark',
    accentId: 'indigo',

    highContrast: false,
    dyslexiaFont: false,
    showMessageSpacing: true,
    solidGlass: false,
    reducedMotion: false,
    fontScale: 100,

    inputDevice: 'default',
    outputDevice: 'default',
    cameraDevice: 'default',
    inputVolume: 100,
    outputVolume: 100,
    echoCancellation: true,
    noiseSuppression: true,
    useBVC: false,
    krispQuality: 'medium',
    autoGainControl: true,
    mirrorCamera: true,
    videoQuality: '720p',
    voiceProcessingMode: 'browser',
    inputSensitivity: 40,
    outboundGateEnabled: false,

    keybinds: { ...DEFAULT_KEYBINDS },
    imageViewerScrollPan: true,

    language: 'en-US',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',

    developerMode: false,
    bugHunterMode: false,
    liveMode: false,
    demoServerDown: false,

    discordLinked: false,
    googleLinked: false,

    plan: 'free',
    billingCycle: 'monthly',
    echoPlusInterest: false,
  };
}

export const SOUND_EVENT_LABELS: Record<SoundEventId, string> = {
  streamStart: 'Stream start',
  streamEnd: 'Stream end',
  videoStart: 'Camera on',
  videoEnd: 'Camera off',
  streamJoinSelf: 'Join stream',
  streamViewerArrive: 'Viewer arrives',
  joinVoiceChannel: 'Join voice',
  streamViewerLeave: 'Viewer leaves',
  pttOn: 'Push-to-talk start',
  pttOff: 'Push-to-talk stop',
  vcMute: 'Mute',
  vcUnmute: 'Unmute',
  vcDeafen: 'Deafen',
  vcUndeafen: 'Undeafen',
  pingActive: 'Active ping',
  pingDirectMention: 'Direct mention',
  pingDm: 'DM ping',
  pingEveryone: 'Everyone ping',
  leaveVc: 'Leave voice',
};

export const KEYBIND_ACTION_LABELS: Record<KeybindActionId, string> = {
  'voice.toggleMute': 'Toggle mute',
  'voice.toggleDeafen': 'Toggle deafen',
  'navigation.quickSwitcher': 'Quick switcher',
  'navigation.openSearch': 'Search',
  'navigation.markChannelRead': 'Mark channel as read',
  'navigation.selectRailServer1': 'Server rail slot 1',
  'navigation.selectRailServer2': 'Server rail slot 2',
  'navigation.selectRailServer3': 'Server rail slot 3',
  'navigation.selectRailServer4': 'Server rail slot 4',
  'navigation.selectRailServer5': 'Server rail slot 5',
  'composer.bold': 'Bold',
  'composer.italic': 'Italic',
  'composer.inlineCode': 'Inline code',
  'composer.strike': 'Strikethrough',
  'composer.spoiler': 'Spoiler',
  'paper.toggleSourceView': 'Paper source view',
};

export const THEME_OPTIONS: Array<{ id: ThemeChoice; label: string }> = [
  { id: 'Amoled', label: 'Amoled' },
  { id: 'Dark', label: 'Dark' },
  { id: 'Light', label: 'Light' },
  { id: 'Sunny', label: 'Sunny' },
];

export const DENSITY_OPTIONS: Array<{
  id: DensityChoice;
  label: string;
  desc: string;
}> = [
  {
    id: 'Compact',
    label: 'Compact',
    desc: 'Tight channel rows, DMs, and messages',
  },
  {
    id: 'Comfortable',
    label: 'Comfortable',
    desc: 'Default spacing — what you have now',
  },
  {
    id: 'Spacious',
    label: 'Spacious',
    desc: 'A little more room between rows',
  },
];
