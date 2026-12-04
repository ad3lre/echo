/** Shared with web-modern — same host, same localStorage key. */
export const UI_SHELL_STORAGE_KEY = 'echo-ui-shell';

export type UiShellId = 'classic' | 'modern';

export function readUiShellPreference(): UiShellId {
  try {
    const raw = window.localStorage.getItem(UI_SHELL_STORAGE_KEY);
    return raw === 'classic' ? 'classic' : 'modern';
  } catch {
    return 'modern';
  }
}

export function writeUiShellPreference(shell: UiShellId): void {
  try {
    window.localStorage.setItem(UI_SHELL_STORAGE_KEY, shell);
  } catch {
    /* ignore */
  }
}

export function switchUiShell(shell: UiShellId): void {
  writeUiShellPreference(shell);
  if (shell === 'modern') {
    window.location.assign('/modern/');
    return;
  }
  window.location.assign('/');
}

function isShellRootPath(pathname: string, current: UiShellId): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (current === 'modern') {
    return path === '/modern' || path === '/modern/index.html';
  }
  return path === '/' || path === '/index.html';
}

/** Soft boot redirect; skipped for deep links and `?shell=stay`. */
export function maybeRedirectToPreferredShell(
  current: UiShellId = 'classic',
): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    if (
      params.get('shell') === 'stay' ||
      params.get('noShellRedirect') === '1'
    ) {
      return false;
    }
  } catch {
    /* ignore */
  }
  if (!isShellRootPath(window.location.pathname, current)) return false;
  const preferred = readUiShellPreference();
  if (preferred === current) return false;
  if (preferred === 'modern' && current === 'classic') {
    window.location.replace('/modern/');
    return true;
  }
  if (preferred === 'classic' && current === 'modern') {
    window.location.replace('/');
    return true;
  }
  return false;
}
