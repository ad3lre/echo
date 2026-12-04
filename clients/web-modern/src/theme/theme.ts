/**
 * Theme preference + DOM contract (aligned with Echo web).
 *
 * Canonical `data-theme` is only `"light"` | `"dark"`.
 * Sunny / Amoled are runtime variants:
 *   html[data-theme="light"][data-echo-light-variant="sunny"]
 *   html[data-theme="dark"][data-echo-dark-variant="amoled"]
 */

export type ThemePreference = 'Amoled' | 'Dark' | 'Light' | 'Sunny';
export type CanonicalThemeId = 'light' | 'dark';
export type DarkVariantId = 'default' | 'amoled';
export type LightVariantId = 'default' | 'sunny';

/** @deprecated Prefer ThemePreference — kept for call sites that only need light/dark. */
export type ThemeId = CanonicalThemeId;

const STORAGE_KEY = 'echo-modern-theme';
const SYNC_STORAGE_KEY = 'echo-modern-theme-sync';

export const THEME_CYCLE: ThemePreference[] = [
  'Amoled',
  'Dark',
  'Light',
  'Sunny',
];

/** Manual fallback when nothing is stored and OS detection is unavailable. */
export const DEFAULT_THEME: ThemePreference = 'Dark';

export function normalizeThemePreference(input: unknown): ThemePreference {
  const v = typeof input === 'string' ? input.trim() : '';
  if (v === 'Amoled' || v === 'Dark' || v === 'Light' || v === 'Sunny') {
    return v;
  }
  // Legacy storage: bare canonical ids
  if (v === 'light') return 'Light';
  if (v === 'dark') return 'Dark';
  if (v === 'sunny') return 'Sunny';
  if (v === 'amoled') return 'Amoled';
  return DEFAULT_THEME;
}

export function resolveCanonicalTheme(
  preference: ThemePreference,
): CanonicalThemeId {
  return preference === 'Light' || preference === 'Sunny' ? 'light' : 'dark';
}

export function resolveDarkVariant(preference: ThemePreference): DarkVariantId {
  return preference === 'Amoled' ? 'amoled' : 'default';
}

export function resolveLightVariant(
  preference: ThemePreference,
): LightVariantId {
  return preference === 'Sunny' ? 'sunny' : 'default';
}

/** When OS sync only flips light↔dark, keep Amoled/Sunny if the scheme matches. */
export function resolveEffectivePreference(
  preference: ThemePreference,
  syncWithSystem: boolean,
): ThemePreference {
  if (!syncWithSystem || typeof window.matchMedia !== 'function') {
    return preference;
  }
  const systemLight = window.matchMedia(
    '(prefers-color-scheme: light)',
  ).matches;
  if (systemLight) {
    return preference === 'Sunny' ? 'Sunny' : 'Light';
  }
  return preference === 'Amoled' ? 'Amoled' : 'Dark';
}

export function readStoredTheme(): ThemePreference | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw == null) return null;
    return normalizeThemePreference(raw);
  } catch {
    return null;
  }
}

export function persistThemePreference(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      normalizeThemePreference(preference),
    );
  } catch {
    /* ignore */
  }
}

/** `null` = never set (first visit). */
export function readStoredSyncSystemTheme(): boolean | null {
  try {
    const raw = window.localStorage.getItem(SYNC_STORAGE_KEY);
    if (raw === '1' || raw === 'true') return true;
    if (raw === '0' || raw === 'false') return false;
  } catch {
    /* ignore */
  }
  return null;
}

export function persistSyncSystemTheme(on: boolean): void {
  try {
    window.localStorage.setItem(SYNC_STORAGE_KEY, on ? '1' : '0');
  } catch {
    /* ignore */
  }
}

/** OS light → Light, otherwise Dark (never Sunny / Amoled). */
export function systemThemePreference(): ThemePreference {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: light)').matches
  ) {
    return 'Light';
  }
  return 'Dark';
}

/** Theme currently painted on `<html>` (may differ from stored choice when syncing). */
export function getThemePreference(): ThemePreference {
  const attr = document.documentElement.dataset.theme;
  if (attr === 'light') {
    return document.documentElement.dataset.echoLightVariant === 'sunny'
      ? 'Sunny'
      : 'Light';
  }
  if (attr === 'dark') {
    return document.documentElement.dataset.echoDarkVariant === 'amoled'
      ? 'Amoled'
      : 'Dark';
  }
  return readStoredTheme() ?? DEFAULT_THEME;
}

/** Canonical light/dark currently on `<html>`. */
export function getTheme(): CanonicalThemeId {
  const attr = document.documentElement.dataset.theme;
  return attr === 'light' ? 'light' : 'dark';
}

function applyBrowserChromeColor(
  canonical: CanonicalThemeId,
  darkVariant: DarkVariantId,
  lightVariant: LightVariantId,
): void {
  if (typeof document === 'undefined') return;
  const hex =
    canonical === 'light'
      ? lightVariant === 'sunny'
        ? '#ffe9b0'
        : '#f3f5f8'
      : darkVariant === 'amoled'
        ? '#000000'
        : '#101218';
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', hex);
}

export function applyThemePreference(
  preference: ThemePreference,
  options?: { persist?: boolean },
): ThemePreference {
  const next = normalizeThemePreference(preference);
  const canonical = resolveCanonicalTheme(next);
  const darkVariant = resolveDarkVariant(next);
  const lightVariant = resolveLightVariant(next);
  const root = document.documentElement;

  root.dataset.theme = canonical;

  if (canonical === 'dark' && darkVariant === 'amoled') {
    root.dataset.echoDarkVariant = 'amoled';
  } else {
    delete root.dataset.echoDarkVariant;
  }

  if (canonical === 'light' && lightVariant === 'sunny') {
    root.dataset.echoLightVariant = 'sunny';
  } else {
    delete root.dataset.echoLightVariant;
  }

  applyBrowserChromeColor(canonical, darkVariant, lightVariant);

  // Sync remaps must not overwrite the user's remembered choice.
  if (options?.persist !== false) {
    persistThemePreference(next);
  }

  return next;
}

/**
 * Apply a canonical light/dark id (used by legacy call sites).
 * Preserves the matching variant when possible (Sunny stays Sunny on light).
 */
export function applyTheme(theme: CanonicalThemeId | ThemePreference): void {
  if (theme === 'light' || theme === 'dark') {
    const current = getThemePreference();
    if (theme === 'light') {
      applyThemePreference(current === 'Sunny' ? 'Sunny' : 'Light');
    } else {
      applyThemePreference(current === 'Amoled' ? 'Amoled' : 'Dark');
    }
    return;
  }
  applyThemePreference(theme);
}

export function initTheme(): ThemePreference {
  const stored = readStoredTheme();
  const syncStored = readStoredSyncSystemTheme();

  if (stored == null) {
    // First visit: follow system with normal Light / Dark.
    persistSyncSystemTheme(true);
    const system = systemThemePreference();
    return applyThemePreference(system);
  }

  const syncOn = syncStored ?? false;
  const effective = resolveEffectivePreference(stored, syncOn);
  return applyThemePreference(effective, { persist: false });
}

/** Shift+W cycles Amoled → Dark → Light → Sunny. */
export function toggleTheme(): ThemePreference {
  const stored = readStoredTheme() ?? getThemePreference();
  const idx = THEME_CYCLE.indexOf(stored);
  const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length] ?? 'Dark';
  persistSyncSystemTheme(false);
  return applyThemePreference(next);
}

/** Shift+W cycles theme. Ignores when typing in fields. */
export function isThemeHotkey(event: KeyboardEvent): boolean {
  if (!event.shiftKey) return false;
  if (event.altKey || event.metaKey || event.ctrlKey) return false;
  if (event.code !== 'KeyW' && event.key.toLowerCase() !== 'w') return false;
  const target = event.target as HTMLElement | null;
  if (!target) return true;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return false;
  if (target.isContentEditable) return false;
  return true;
}
