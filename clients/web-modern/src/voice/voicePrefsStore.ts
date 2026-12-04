/**
 * Shared Voice & Video device prefs — settings pane + in-call menus.
 * Pattern matches dmInboxPrefs / reactionFavorites (localStorage + subscribe).
 */

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'echo-modern-voice-devices-v1';

export type VoicePrefs = {
  inputDevice: string;
  outputDevice: string;
  cameraDevice: string;
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
  useBVC: boolean;
};

const DEFAULTS: VoicePrefs = {
  inputDevice: 'default',
  outputDevice: 'default',
  cameraDevice: 'default',
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  useBVC: false,
};

type Listener = () => void;

const listeners = new Set<Listener>();

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.length > 0 ? value : fallback;
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function load(): VoicePrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULTS };
    const record = parsed as Record<string, unknown>;
    return {
      inputDevice: asString(record.inputDevice, DEFAULTS.inputDevice),
      outputDevice: asString(record.outputDevice, DEFAULTS.outputDevice),
      cameraDevice: asString(record.cameraDevice, DEFAULTS.cameraDevice),
      echoCancellation: asBool(
        record.echoCancellation,
        DEFAULTS.echoCancellation,
      ),
      noiseSuppression: asBool(
        record.noiseSuppression,
        DEFAULTS.noiseSuppression,
      ),
      autoGainControl: asBool(record.autoGainControl, DEFAULTS.autoGainControl),
      useBVC: asBool(record.useBVC, DEFAULTS.useBVC),
    };
  } catch {
    return { ...DEFAULTS };
  }
}

let prefs: VoicePrefs = load();
let snapshot: VoicePrefs = { ...prefs };

function refreshSnapshot() {
  snapshot = { ...prefs };
}

function persist(next: VoicePrefs) {
  prefs = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota / private mode */
  }
  refreshSnapshot();
  for (const listener of listeners) listener();
}

export function subscribeVoicePrefs(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Stable snapshot for useSyncExternalStore. */
export function getVoicePrefs(): VoicePrefs {
  return snapshot;
}

export function patchVoicePrefs(partial: Partial<VoicePrefs>) {
  const next = { ...prefs, ...partial };
  if (
    next.inputDevice === prefs.inputDevice &&
    next.outputDevice === prefs.outputDevice &&
    next.cameraDevice === prefs.cameraDevice &&
    next.echoCancellation === prefs.echoCancellation &&
    next.noiseSuppression === prefs.noiseSuppression &&
    next.autoGainControl === prefs.autoGainControl &&
    next.useBVC === prefs.useBVC
  ) {
    return;
  }
  persist(next);
}

export function useVoicePrefs(): VoicePrefs {
  return useSyncExternalStore(
    subscribeVoicePrefs,
    getVoicePrefs,
    getVoicePrefs,
  );
}

/** Slice of UserSettingsState that mirrors this store. */
export function voicePrefsFromSettings(state: {
  inputDevice: string;
  outputDevice: string;
  cameraDevice: string;
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
  useBVC: boolean;
}): VoicePrefs {
  return {
    inputDevice: state.inputDevice,
    outputDevice: state.outputDevice,
    cameraDevice: state.cameraDevice,
    echoCancellation: state.echoCancellation,
    noiseSuppression: state.noiseSuppression,
    autoGainControl: state.autoGainControl,
    useBVC: state.useBVC,
  };
}

export function applyVoicePrefsToSettings<T extends VoicePrefs>(
  state: T,
  prefsValue: VoicePrefs = snapshot,
): T {
  return {
    ...state,
    inputDevice: prefsValue.inputDevice,
    outputDevice: prefsValue.outputDevice,
    cameraDevice: prefsValue.cameraDevice,
    echoCancellation: prefsValue.echoCancellation,
    noiseSuppression: prefsValue.noiseSuppression,
    autoGainControl: prefsValue.autoGainControl,
    useBVC: prefsValue.useBVC,
  };
}
