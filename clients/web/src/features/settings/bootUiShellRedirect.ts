import { maybeRedirectToPreferredShell } from '@/features/settings/uiShellPreference';

/**
 * Soft redirect to /modern/ when preferred. Hangs this module evaluation so
 * classic bootstrap below does not continue mounting before navigation.
 */
if (maybeRedirectToPreferredShell('classic')) {
  await new Promise<never>(() => {});
}
