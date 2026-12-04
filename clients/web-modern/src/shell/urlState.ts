/**
 * Query helpers for settings deep-links.
 *
 * Keys:
 *   settings=<UserSettingsSection>
 *   guild_settings=<ServerSettingsSection>
 *
 * App wiring lives in `shell/history.ts` + `App.tsx` (`parseLocation` /
 * `writeLocation`). Prefer those for path+query sync. These helpers remain for
 * replaceState-only query tweaks that must not push a history entry.
 */

import type { ServerSettingsSection } from '../server-settings/types';
import type { UserSettingsSection } from '../user-settings/types';
import { USER_SETTINGS_SECTION_GROUPS } from '../user-settings/types';
import { SERVER_SETTINGS_SECTION_GROUPS } from '../server-settings/types';

export const SETTINGS_QUERY_KEY = 'settings';
export const GUILD_SETTINGS_QUERY_KEY = 'guild_settings';

const USER_SECTIONS = new Set<string>(
  USER_SETTINGS_SECTION_GROUPS.flatMap((group) => group.items),
);

const GUILD_SECTIONS = new Set<string>(
  SERVER_SETTINGS_SECTION_GROUPS.flatMap((group) => group.items),
);

export type SettingsUrlState = {
  settings: UserSettingsSection | null;
  guildSettings: ServerSettingsSection | null;
};

export function parseSettingsQuery(
  search: string = typeof window !== 'undefined' ? window.location.search : '',
): SettingsUrlState {
  const params = new URLSearchParams(
    search.startsWith('?') ? search.slice(1) : search,
  );
  const settingsRaw = params.get(SETTINGS_QUERY_KEY);
  const guildRaw = params.get(GUILD_SETTINGS_QUERY_KEY);

  return {
    settings:
      settingsRaw && USER_SECTIONS.has(settingsRaw)
        ? (settingsRaw as UserSettingsSection)
        : null,
    guildSettings:
      guildRaw && GUILD_SECTIONS.has(guildRaw)
        ? (guildRaw as ServerSettingsSection)
        : null,
  };
}

/** Build a search string from current params with settings overrides. */
export function serializeSettingsQuery(
  next: {
    settings?: UserSettingsSection | null;
    guildSettings?: ServerSettingsSection | null;
  },
  search: string = typeof window !== 'undefined' ? window.location.search : '',
): string {
  const params = new URLSearchParams(
    search.startsWith('?') ? search.slice(1) : search,
  );

  if ('settings' in next) {
    if (next.settings) params.set(SETTINGS_QUERY_KEY, next.settings);
    else params.delete(SETTINGS_QUERY_KEY);
  }
  if ('guildSettings' in next) {
    if (next.guildSettings) {
      params.set(GUILD_SETTINGS_QUERY_KEY, next.guildSettings);
    } else {
      params.delete(GUILD_SETTINGS_QUERY_KEY);
    }
  }

  const raw = params.toString();
  return raw ? `?${raw}` : '';
}

function replaceSearch(search: string): void {
  if (typeof window === 'undefined') return;
  const url = `${window.location.pathname}${search}${window.location.hash}`;
  window.history.replaceState(window.history.state, '', url);
}

/** Sync user-settings query only (replaceState). Pass null to clear. */
export function replaceSettingsQuery(
  section: UserSettingsSection | null,
): void {
  replaceSearch(serializeSettingsQuery({ settings: section }));
}

/** Sync guild/server-settings query only (replaceState). Pass null to clear. */
export function replaceGuildSettingsQuery(
  section: ServerSettingsSection | null,
): void {
  replaceSearch(serializeSettingsQuery({ guildSettings: section }));
}
