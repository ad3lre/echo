const STORAGE_KEY = 'echo-modern-signed-in';
const DEVICE_ALERT_KEY = 'echo-modern-new-device-alert';
const WELCOME_BACK_KEY = 'echo-modern-welcome-back-shown';

export function readSignedIn(): boolean {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeSignedIn(value: boolean): void {
  try {
    if (value) window.sessionStorage.setItem(STORAGE_KEY, '1');
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** Fire at most once per browser tab session. */
export function consumeNewDeviceAlert(): boolean {
  try {
    if (window.sessionStorage.getItem(DEVICE_ALERT_KEY) === '1') return false;
    window.sessionStorage.setItem(DEVICE_ALERT_KEY, '1');
    return true;
  } catch {
    return true;
  }
}

export function readWelcomeBackPending(): boolean {
  try {
    return window.sessionStorage.getItem(WELCOME_BACK_KEY) !== '1';
  } catch {
    return true;
  }
}

export function markWelcomeBackShown(): void {
  try {
    window.sessionStorage.setItem(WELCOME_BACK_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function clearWelcomeSessionFlags(): void {
  try {
    window.sessionStorage.removeItem(WELCOME_BACK_KEY);
    window.sessionStorage.removeItem(DEVICE_ALERT_KEY);
  } catch {
    /* ignore */
  }
}
