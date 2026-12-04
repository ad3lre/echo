import type { UserSettingsSection } from '../user-settings/types';
import type { ServerSettingsSection } from '../server-settings/types';
import type { RailSelection } from './LeftRail';
import type { WorkspaceView } from '../views/types';

/** App location mirrored to the History API under Vite `base` (/echo/). */
export type AppLocation = {
  activeId: RailSelection;
  channelId: string | null;
  inviteCode: string | null;
  settings: UserSettingsSection | null;
  guildSettings: ServerSettingsSection | null;
};

const USER_SETTINGS_SLUGS: Record<string, UserSettingsSection> = {
  profile: 'Profile',
  account: 'Account',
  friends: 'Friends',
  notifications: 'Notifications',
  sounds: 'Sounds',
  'data-privacy': 'Data & Privacy',
  'data & privacy': 'Data & Privacy',
  discord: 'Discord',
  google: 'Google',
  style: 'Style',
  accessibility: 'Accessibility',
  'voice-video': 'Voice & Video',
  'voice & video': 'Voice & Video',
  keybinds: 'Keybinds',
  'time-language': 'Time & Language',
  'time & language': 'Time & Language',
  advanced: 'Advanced',
  'echo+': 'Echo+',
  subscriptions: 'Subscriptions',
  legal: 'Terms & policies',
  'terms-policies': 'Terms & policies',
  'terms & policies': 'Terms & policies',
  'report-abuse': 'Report abuse',
  'report abuse': 'Report abuse',
  formatting: 'Formatting guide',
  'formatting-guide': 'Formatting guide',
  'formatting guide': 'Formatting guide',
  logout: 'Log out',
  'log-out': 'Log out',
  'log out': 'Log out',
};

const GUILD_SETTINGS_SLUGS: Record<string, ServerSettingsSection> = {
  overview: 'Overview',
  members: 'Members',
  roles: 'Roles',
  security: 'Security',
  access: 'Access',
  bans: 'Bans',
  'audit-log': 'Audit Log',
  'audit log': 'Audit Log',
  danger: 'Danger Zone',
  'danger-zone': 'Danger Zone',
  'danger zone': 'Danger Zone',
};

function basePath(): string {
  const raw = import.meta.env.BASE_URL || '/';
  return raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

/** Strip Vite base so `/echo/channels/@me` → `/channels/@me`. */
export function pathWithinBase(pathname = window.location.pathname): string {
  const base = basePath();
  let path = pathname;
  if (base && path.startsWith(base)) {
    path = path.slice(base.length) || '/';
  }
  if (!path.startsWith('/')) path = `/${path}`;
  return path;
}

export function parseUserSettingsParam(
  raw: string | null,
): UserSettingsSection | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  if (USER_SETTINGS_SLUGS[key]) return USER_SETTINGS_SLUGS[key];
  const match = Object.values(USER_SETTINGS_SLUGS).find(
    (section) => section.toLowerCase() === key,
  );
  return match ?? null;
}

export function parseGuildSettingsParam(
  raw: string | null,
): ServerSettingsSection | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  if (GUILD_SETTINGS_SLUGS[key]) return GUILD_SETTINGS_SLUGS[key];
  const match = Object.values(GUILD_SETTINGS_SLUGS).find(
    (section) => section.toLowerCase() === key,
  );
  return match ?? null;
}

export function slugForUserSettings(section: UserSettingsSection): string {
  return section.toLowerCase().replace(/\s+/g, '-').replace(/&/g, '');
}

export function slugForGuildSettings(section: ServerSettingsSection): string {
  return section.toLowerCase().replace(/\s+/g, '-');
}

export function parseLocation(
  pathname = window.location.pathname,
  search = window.location.search,
): AppLocation {
  const path = pathWithinBase(pathname);
  const params = new URLSearchParams(search);
  const settings = parseUserSettingsParam(params.get('settings'));
  const guildSettings = parseGuildSettingsParam(params.get('guild_settings'));

  const inviteMatch = path.match(/^\/invite\/([^/]+)\/?$/i);
  if (inviteMatch?.[1]) {
    return {
      activeId: 'explore',
      channelId: null,
      inviteCode: decodeURIComponent(inviteMatch[1]),
      settings,
      guildSettings,
    };
  }

  if (path === '/' || path === '') {
    return {
      activeId: 'home',
      channelId: null,
      inviteCode: null,
      settings,
      guildSettings,
    };
  }

  if (path === '/explore' || path.startsWith('/explore/')) {
    return {
      activeId: 'explore',
      channelId: null,
      inviteCode: null,
      settings,
      guildSettings,
    };
  }

  const channelsMatch = path.match(/^\/channels\/([^/]+)(?:\/([^/]+))?\/?$/i);
  if (channelsMatch) {
    const serverSeg = decodeURIComponent(channelsMatch[1] ?? '');
    const channelSeg = channelsMatch[2]
      ? decodeURIComponent(channelsMatch[2])
      : null;
    if (serverSeg === '@me') {
      return {
        activeId: 'home',
        channelId: null,
        inviteCode: null,
        settings,
        guildSettings,
      };
    }
    return {
      activeId: serverSeg,
      channelId: channelSeg,
      inviteCode: null,
      settings,
      guildSettings,
    };
  }

  return {
    activeId: 'home',
    channelId: null,
    inviteCode: null,
    settings,
    guildSettings,
  };
}

export function buildPath(loc: {
  activeId: RailSelection;
  channelId?: string | null;
  inviteCode?: string | null;
}): string {
  const base = basePath();
  if (loc.inviteCode) {
    return `${base}/invite/${encodeURIComponent(loc.inviteCode)}`;
  }
  if (loc.activeId === 'home') {
    return `${base}/channels/@me`;
  }
  if (loc.activeId === 'explore') {
    return `${base}/explore`;
  }
  if (loc.channelId) {
    return `${base}/channels/${encodeURIComponent(loc.activeId)}/${encodeURIComponent(loc.channelId)}`;
  }
  return `${base}/channels/${encodeURIComponent(loc.activeId)}`;
}

export function buildSearch(opts: {
  settings?: UserSettingsSection | null;
  guildSettings?: ServerSettingsSection | null;
}): string {
  const params = new URLSearchParams();
  if (opts.settings) {
    params.set('settings', slugForUserSettings(opts.settings));
  }
  if (opts.guildSettings) {
    params.set('guild_settings', slugForGuildSettings(opts.guildSettings));
  }
  const raw = params.toString();
  return raw ? `?${raw}` : '';
}

export function replaceAppUrl(
  loc: {
    activeId: RailSelection;
    channelId?: string | null;
    inviteCode?: string | null;
    settings?: UserSettingsSection | null;
    guildSettings?: ServerSettingsSection | null;
  },
  mode: 'push' | 'replace' = 'replace',
): void {
  const url = `${buildPath(loc)}${buildSearch({
    settings: loc.settings ?? null,
    guildSettings: loc.guildSettings ?? null,
  })}`;
  const state = { echo: true };
  if (mode === 'push') {
    window.history.pushState(state, '', url);
  } else {
    window.history.replaceState(state, '', url);
  }
}

/** Resolve a channel id from a server panel into a WorkspaceView when possible. */
export function viewForChannelId(
  channelId: string,
  server: {
    textChannels: { id: string; name: string; iconKey?: string }[];
    voiceChannels: { id: string; name: string; iconKey?: string }[];
    forumChannels?: { id: string; name: string; iconKey?: string }[];
  },
): WorkspaceView | null {
  const text = server.textChannels.find((row) => row.id === channelId);
  if (text) {
    return {
      kind: 'text',
      channelId: text.id,
      name: text.name,
      iconKey: text.iconKey,
    };
  }
  const voice = server.voiceChannels.find((row) => row.id === channelId);
  if (voice) {
    return {
      kind: 'voice',
      channelId: voice.id,
      name: voice.name,
      iconKey: voice.iconKey,
    };
  }
  const forum = server.forumChannels?.find((row) => row.id === channelId);
  if (forum) {
    return {
      kind: 'forum',
      channelId: forum.id,
      name: forum.name,
      iconKey: forum.iconKey,
    };
  }
  return null;
}
