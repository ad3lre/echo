import { publicAsset } from '../media';

export type AccentId = 'indigo' | 'coral' | 'teal' | 'amber' | 'rose' | 'mint';

export type AccentSwatch = {
  id: AccentId;
  label: string;
  accent: string;
  hover: string;
  soft: string;
  softHover: string;
  ink: string;
  softVivid: string;
  softHoverVivid: string;
};

export const ACCENT_SWATCHES: AccentSwatch[] = [
  {
    id: 'indigo',
    label: 'Indigo',
    accent: '#6c78ff',
    hover: '#818cff',
    soft: 'rgb(108 120 255 / 0.18)',
    softHover: 'rgb(108 120 255 / 0.26)',
    softVivid: 'rgb(108 120 255 / 0.28)',
    softHoverVivid: 'rgb(108 120 255 / 0.4)',
    ink: '#c5caff',
  },
  {
    id: 'coral',
    label: 'Coral',
    accent: '#ff6b6b',
    hover: '#ff8585',
    soft: 'rgb(255 107 107 / 0.18)',
    softHover: 'rgb(255 107 107 / 0.28)',
    softVivid: 'rgb(255 107 107 / 0.3)',
    softHoverVivid: 'rgb(255 107 107 / 0.42)',
    ink: '#ffc9c9',
  },
  {
    id: 'teal',
    label: 'Teal',
    accent: '#2dd4bf',
    hover: '#5eead4',
    soft: 'rgb(45 212 191 / 0.18)',
    softHover: 'rgb(45 212 191 / 0.28)',
    softVivid: 'rgb(45 212 191 / 0.3)',
    softHoverVivid: 'rgb(45 212 191 / 0.42)',
    ink: '#99f6e4',
  },
  {
    id: 'amber',
    label: 'Amber',
    accent: '#f59e0b',
    hover: '#fbbf24',
    soft: 'rgb(245 158 11 / 0.18)',
    softHover: 'rgb(245 158 11 / 0.28)',
    softVivid: 'rgb(245 158 11 / 0.3)',
    softHoverVivid: 'rgb(245 158 11 / 0.42)',
    ink: '#fde68a',
  },
  {
    id: 'rose',
    label: 'Rose',
    accent: '#f472b6',
    hover: '#f9a8d4',
    soft: 'rgb(244 114 182 / 0.18)',
    softHover: 'rgb(244 114 182 / 0.28)',
    softVivid: 'rgb(244 114 182 / 0.3)',
    softHoverVivid: 'rgb(244 114 182 / 0.42)',
    ink: '#fbcfe8',
  },
  {
    id: 'mint',
    label: 'Mint',
    accent: '#34d399',
    hover: '#6ee7b7',
    soft: 'rgb(52 211 153 / 0.18)',
    softHover: 'rgb(52 211 153 / 0.28)',
    softVivid: 'rgb(52 211 153 / 0.3)',
    softHoverVivid: 'rgb(52 211 153 / 0.42)',
    ink: '#a7f3d0',
  },
];

export type AppIconId = 'mark' | 'rounded' | 'blobs' | 'guild';

export type AppIconOption = {
  id: AppIconId;
  label: string;
  src: string;
};

export const APP_ICON_OPTIONS: AppIconOption[] = [
  {
    id: 'mark',
    label: 'Mark',
    src: publicAsset('echo-mark.png'),
  },
  {
    id: 'rounded',
    label: 'Rounded',
    src: publicAsset('echo-rounded-logo.png'),
  },
  {
    id: 'blobs',
    label: 'Blobs',
    src: publicAsset('echo-blobs-transparent.png'),
  },
  {
    id: 'guild',
    label: 'Guild',
    src: publicAsset('server-echo.png'),
  },
];

export function accentById(id: AccentId | string | undefined): AccentSwatch {
  return ACCENT_SWATCHES.find((row) => row.id === id) ?? ACCENT_SWATCHES[0]!;
}

export function appIconById(id: AppIconId | string | undefined): AppIconOption {
  return APP_ICON_OPTIONS.find((row) => row.id === id) ?? APP_ICON_OPTIONS[0]!;
}

/** Apply accent CSS variables on :root. */
export function applyAccent(
  id: AccentId | string | undefined,
  opts?: { saturate?: boolean },
): void {
  const swatch = accentById(id);
  const root = document.documentElement;
  const saturate = Boolean(opts?.saturate);
  root.style.setProperty('--accent', swatch.accent);
  root.style.setProperty('--accent-hover', swatch.hover);
  root.style.setProperty(
    '--accent-soft',
    saturate ? swatch.softVivid : swatch.soft,
  );
  root.style.setProperty(
    '--accent-soft-hover',
    saturate ? swatch.softHoverVivid : swatch.softHover,
  );
  root.style.setProperty('--accent-ink', swatch.ink);
  root.dataset.accent = swatch.id;
  root.dataset.saturateAccents = saturate ? '1' : '0';
}
