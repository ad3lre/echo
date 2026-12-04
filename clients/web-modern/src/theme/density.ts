import { useSyncExternalStore } from 'react';
import type { DensityChoice } from '../user-settings/types';

export type DensityId = 'compact' | 'comfortable' | 'spacious';

const STORAGE_KEY = 'echo-modern-density';

export function densityIdFromChoice(choice: DensityChoice): DensityId {
  if (choice === 'Compact') return 'compact';
  if (choice === 'Spacious') return 'spacious';
  return 'comfortable';
}

export function densityChoiceFromId(id: DensityId): DensityChoice {
  if (id === 'compact') return 'Compact';
  if (id === 'spacious') return 'Spacious';
  return 'Comfortable';
}

export function readStoredDensity(): DensityChoice | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'Compact' || raw === 'Comfortable' || raw === 'Spacious') {
      return raw;
    }
    if (raw === 'compact' || raw === 'comfortable' || raw === 'spacious') {
      return densityChoiceFromId(raw);
    }
  } catch {
    /* ignore */
  }
  return null;
}

/** Sets `data-echo-density` on `<html>`. Comfortable removes the attribute (baseline). */
export function applyDensity(choice: DensityChoice): void {
  if (typeof document === 'undefined') return;
  const id = densityIdFromChoice(choice);
  if (id === 'comfortable') {
    delete document.documentElement.dataset.echoDensity;
  } else {
    document.documentElement.dataset.echoDensity = id;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    /* ignore */
  }
}

export function initDensity(
  fallback: DensityChoice = 'Comfortable',
): DensityChoice {
  const choice = readStoredDensity() ?? fallback;
  applyDensity(choice);
  return choice;
}

export function getDocumentDensity(): DensityId {
  if (typeof document === 'undefined') return 'comfortable';
  const raw = document.documentElement.dataset.echoDensity;
  if (raw === 'compact' || raw === 'spacious') return raw;
  return 'comfortable';
}

function subscribeDocumentDensity(onStoreChange: () => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-echo-density'],
  });
  return () => observer.disconnect();
}

/** Live density id from `html[data-echo-density]` (comfortable when unset). */
export function useDensity(): DensityId {
  return useSyncExternalStore(
    subscribeDocumentDensity,
    getDocumentDensity,
    () => 'comfortable',
  );
}

/** Avatar sizes that track density. */
export function densityAvatars(id: DensityId | DensityChoice): {
  dm: number;
  dmSidebar: number;
  voice: number;
  msg: number;
  member: number;
  vcTile: number;
  footer: number;
} {
  const resolved =
    id === 'Compact' || id === 'Comfortable' || id === 'Spacious'
      ? densityIdFromChoice(id)
      : id;
  if (resolved === 'compact') {
    return {
      dm: 36,
      dmSidebar: 32,
      voice: 18,
      msg: 36,
      member: 28,
      vcTile: 56,
      footer: 28,
    };
  }
  if (resolved === 'spacious') {
    return {
      dm: 52,
      dmSidebar: 44,
      voice: 24,
      msg: 40,
      member: 36,
      vcTile: 80,
      footer: 36,
    };
  }
  return {
    dm: 48,
    dmSidebar: 40,
    voice: 22,
    msg: 40,
    member: 32,
    vcTile: 72,
    footer: 32,
  };
}
