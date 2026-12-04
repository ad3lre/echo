import type { UserSettingsSection } from './types';

/** Mirrors Echo `@shared/integrationKillSwitches` (demo defaults: on). */
export const GOOGLE_INTEGRATION_ENABLED = true;
/** YouTube settings integration is permanently dropped. */
export const YOUTUBE_INTEGRATION_ENABLED = false;

/**
 * Whether a settings section should appear in the sidebar / accept deep links.
 * Mirrors Echo `settingsSectionVisibility.ts`.
 */
export function isSettingsSectionVisibleForUser(
  section: UserSettingsSection,
  user?: { hasActiveSubscription?: boolean } | null,
): boolean {
  if (section === 'Subscriptions') {
    return user?.hasActiveSubscription === true;
  }
  if (section === 'Google') return GOOGLE_INTEGRATION_ENABLED;
  return true;
}
