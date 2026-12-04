/**
 * Echo-parity channel iconKey resolve — emoji:, catalog SVG, curated keys, name heuristics.
 * Heuristics + defaults mirror `/echo/clients/web/src/assets/icons.ts`.
 */
import {
  getIconFilenameByUrl,
  getIconUrlByFilename,
} from './iconCatalogBridge';

import iconMessage from '../assets/icons/message.svg?url';
import iconMessageAlt from '../assets/icons/MESSAGE-STYLED-RIGHT-ALIGNMENT-SEMI.svg?url';
import iconVolumeUp from '../assets/icons/volume up.svg?url';
import iconBellSchool from '../assets/icons/bell-school.svg?url';
import iconLaptopCode from '../assets/icons/laptop code.svg?url';
import iconCamera from '../assets/icons/camera.svg?url';
import iconMusicNote from '../assets/icons/music note.svg?url';
import iconYoutube from '../assets/icons/youtube.svg?url';
import iconSpeedometer from '../assets/icons/speedometer.svg?url';
import iconCrown from '../assets/icons/crown.svg?url';
import iconTelescope from '../assets/icons/telescope.svg?url';
import iconRocketLaunch from '../assets/icons/rocket launch.svg?url';
import iconMugHot from '../assets/icons/mug-hot.svg?url';
import iconSofa from '../assets/icons/sofa.svg?url';
import iconPuzzle from '../assets/icons/puzzle.svg?url';
import iconUsersAvatar from '../assets/icons/Users avatar.svg?url';
import iconGlobe from '../assets/icons/globe.svg?url';
import iconLeaf from '../assets/icons/leaf.svg?url';
import iconImageGallery from '../assets/icons/image gallery.svg?url';
import iconList from '../assets/icons/list.svg?url';
import iconSparkle from '../assets/icons/sparkle.svg?url';
import iconHashtag from '../assets/icons/hashtag.svg?url';
import iconMic from '../assets/icons/mic.svg?url';
import iconFile from '../assets/icons/file.svg?url';
import iconHobbyGame from '../assets/icons/hobby-game-controller.svg?url';
import iconHobbyTrophy from '../assets/icons/hobby-trophy.svg?url';
import iconMath from '../assets/icons/math-calculator.svg?url';

export type ChannelKindForIcon = 'text' | 'voice' | 'forum';

export const EMOJI_ICON_PREFIX = 'emoji:' as const;

export const curatedIcons = {
  message: iconMessage,
  messageAlt: iconMessageAlt,
  volumeUp: iconVolumeUp,
  hashtag: iconHashtag,
  mic: iconMic,
  bellSchool: iconBellSchool,
  laptopCode: iconLaptopCode,
  camera: iconCamera,
  musicNote: iconMusicNote,
  youtube: iconYoutube,
  speedometer: iconSpeedometer,
  crown: iconCrown,
  telescope: iconTelescope,
  rocketLaunch: iconRocketLaunch,
  mugHot: iconMugHot,
  sofa: iconSofa,
  puzzle: iconPuzzle,
  usersAvatar: iconUsersAvatar,
  globe: iconGlobe,
  leaf: iconLeaf,
  imageGallery: iconImageGallery,
  list: iconList,
  sparkle: iconSparkle,
  file: iconFile,
  hobbyGame: iconHobbyGame,
  hobbyTrophy: iconHobbyTrophy,
  math: iconMath,
} as const;

export type CuratedIconKey = keyof typeof curatedIcons;

/** Echo `channelIcons` defaults (not Lucide stand-ins). */
const channelIcons = {
  text: curatedIcons.message,
  voice: curatedIcons.volumeUp,
  forum: curatedIcons.messageAlt,
} as const;

export function parseEmojiIconKey(key: string): string | null {
  if (!key) return null;
  const k = key.trim();
  if (!k.startsWith(EMOJI_ICON_PREFIX)) return null;
  const emoji = k.slice(EMOJI_ICON_PREFIX.length).trim();
  return emoji || null;
}

export function makeEmojiIconKey(emoji: string): string {
  return `${EMOJI_ICON_PREFIX}${emoji.trim()}`;
}

export function channelIconKeyUsesSvgInvertFilter(
  iconKey: string | undefined | null,
): boolean {
  if (!iconKey || typeof iconKey !== 'string') return false;
  const key = iconKey.trim();
  if (!key) return false;
  if (parseEmojiIconKey(key)) return false;
  if (
    /^https?:\/\//i.test(key) ||
    key.startsWith('/') ||
    key.startsWith('data:')
  ) {
    return false;
  }
  if (/\.(?:webp|png|gif|jpe?g)(?:\?|#|$)/i.test(key)) return false;
  return true;
}

export function stripLeadingChannelEmojiForMatching(name: string): string {
  const s = name.trimStart();
  if (!s) return name;
  if (typeof Intl === 'undefined' || typeof Intl.Segmenter !== 'function') {
    return name;
  }
  const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const graphemes = [...seg.segment(s)].map((x) => x.segment);
  let cut = 0;
  let sawEmoji = false;
  let i = 0;
  while (i < graphemes.length) {
    const g = graphemes[i]!;
    if (/\p{Extended_Pictographic}/u.test(g)) {
      sawEmoji = true;
      cut += g.length;
      i++;
      while (i < graphemes.length) {
        const next = graphemes[i]!;
        if (next === '\uFE0F' || next === '\u200D') {
          cut += next.length;
          i++;
          continue;
        }
        if (/\p{Extended_Pictographic}/u.test(next)) {
          cut += next.length;
          i++;
          continue;
        }
        break;
      }
      continue;
    }
    if (sawEmoji && /^[\s\u200B]+$/u.test(g)) {
      cut += g.length;
      break;
    }
    break;
  }
  if (!sawEmoji) return name;
  const rest = s.slice(cut).trimStart();
  return rest.length ? rest : name.trim();
}

/** Port of Echo web `channelIconMatchers` (exact pattern lists). */
const channelIconMatchers: Array<{ patterns: string[]; icon: string }> = [
  {
    patterns: ['announcement', 'announcements', 'news', 'updates'],
    icon: curatedIcons.bellSchool,
  },
  { patterns: ['rule', 'rules'], icon: curatedIcons.list },
  {
    patterns: [
      'resource',
      'resources',
      'help',
      'docs',
      'dev',
      'build',
      'open source',
      'pair program',
    ],
    icon: curatedIcons.laptopCode,
  },
  {
    patterns: ['photo', 'photos', 'image', 'gallery', 'showcase', 'art'],
    icon: curatedIcons.camera,
  },
  {
    patterns: ['playlist', 'lofi', 'music', 'jam', 'listening', 'artist'],
    icon: curatedIcons.musicNote,
  },
  {
    patterns: [
      'youtube',
      'yt',
      'watch party',
      'watch-together',
      'videos',
      'vods',
    ],
    icon: curatedIcons.youtube,
  },
  {
    patterns: [
      'racing',
      'race',
      'pit',
      'engine',
      'wpm',
      'leaderboard',
      'practice',
    ],
    icon: curatedIcons.speedometer,
  },
  {
    patterns: [
      'strategy',
      'war',
      'command',
      'conquest',
      'conquests',
      'mission control',
    ],
    icon: curatedIcons.crown,
  },
  {
    patterns: [
      'space',
      'astro',
      'star',
      'stargazer',
      'sky',
      'night',
      'discoveries',
      'sci-fi',
    ],
    icon: curatedIcons.telescope,
  },
  {
    patterns: ['mission', 'missions', 'rocket', 'launch', 'events', 'event'],
    icon: curatedIcons.rocketLaunch,
  },
  {
    patterns: [
      'recipe',
      'recipes',
      'restaurant',
      'food',
      'ingredients',
      'kitchen',
    ],
    icon: curatedIcons.mugHot,
  },
  {
    patterns: ['lounge', 'chill', 'cozy', 'bar', 'nap', 'study hall'],
    icon: curatedIcons.sofa,
  },
  {
    patterns: ['meme', 'memes', 'random', 'off topic', 'off-topic'],
    icon: curatedIcons.puzzle,
  },
  {
    patterns: ['welcome', 'general', 'chat', 'talk', 'daily', 'share your day'],
    icon: curatedIcons.message,
  },
  {
    patterns: ['community', 'collab', 'collabs', 'crew'],
    icon: curatedIcons.usersAvatar,
  },
  { patterns: ['future', 'typology', 'globe'], icon: curatedIcons.globe },
  {
    patterns: ['cute', 'cat', 'purr', 'leaf', 'vibes'],
    icon: curatedIcons.leaf,
  },
  {
    patterns: ['project', 'materials', 'tips', 'tool', 'workshop', 'maker'],
    icon: curatedIcons.imageGallery,
  },
  {
    patterns: [
      'math',
      'algebra',
      'calculus',
      'geometry',
      'homework',
      'exam',
      'physics',
      'chemistry',
      'biology',
      'statistics',
      'stats',
      'lab',
      'study',
    ],
    icon: curatedIcons.math,
  },
  {
    patterns: [
      'gaming',
      'minecraft',
      'valorant',
      'league',
      'sports',
      'fitness',
      'workout',
      'anime',
      'cosplay',
      'craft',
      'hobby',
    ],
    icon: curatedIcons.hobbyGame,
  },
  {
    patterns: [
      'football',
      'soccer',
      'basketball',
      'tennis',
      'volleyball',
      'golf',
      'racing league',
    ],
    icon: curatedIcons.hobbyTrophy,
  },
];

function getCuratedUrl(key: string): string | undefined {
  if (Object.prototype.hasOwnProperty.call(curatedIcons, key)) {
    const v = curatedIcons[key as CuratedIconKey];
    return v || undefined;
  }
  // Picker / DB keys are often filenames (`hashtag.svg`); curated map uses stems.
  if (/\.svg$/i.test(key)) {
    const stem = key.replace(/\.svg$/i, '');
    if (Object.prototype.hasOwnProperty.call(curatedIcons, stem)) {
      const v = curatedIcons[stem as CuratedIconKey];
      return v || undefined;
    }
  }
  return undefined;
}

/** True when the key is the shell’s default text # (not a custom pick). */
export function isDefaultTextChannelIconKey(
  iconKey: string | undefined | null,
): boolean {
  if (!iconKey || typeof iconKey !== 'string') return true;
  const key = iconKey.trim().toLowerCase();
  if (!key) return true;
  return key === 'hashtag' || key === 'hashtag.svg';
}

export type ChannelIconVisual =
  | { kind: 'svg'; url: string }
  | { kind: 'emoji'; emoji: string }
  | { kind: 'image'; url: string };

export type ChannelIconInput = {
  name: string;
  type?: ChannelKindForIcon;
  iconKey?: string;
};

function defaultGlyphUrl(type?: ChannelKindForIcon): string {
  if (type === 'voice') return channelIcons.voice;
  if (type === 'forum') return channelIcons.forum;
  return channelIcons.text;
}

/**
 * Echo `getChannelIconVisual` parity:
 * explicit key → type defaults (voice/stage/forum) when empty → name heuristics → type default.
 */
export function getChannelIconVisual(
  channel: ChannelIconInput | null | undefined,
): ChannelIconVisual {
  if (!channel) return { kind: 'svg', url: channelIcons.text };
  const key = typeof channel.iconKey === 'string' ? channel.iconKey.trim() : '';
  const emoji = key ? parseEmojiIconKey(key) : null;
  if (emoji) return { kind: 'emoji', emoji };
  if (key) {
    if (
      /^https?:\/\//i.test(key) ||
      key.startsWith('/') ||
      key.startsWith('data:')
    ) {
      return { kind: 'image', url: key };
    }
    const fromApp = getCuratedUrl(key);
    if (fromApp) return { kind: 'svg', url: fromApp };
    const fromFile = getIconUrlByFilename(key);
    if (fromFile) return { kind: 'svg', url: fromFile };
    const withSvg = key.endsWith('.svg') ? key : `${key}.svg`;
    const fromFile2 = getIconUrlByFilename(withSvg);
    if (fromFile2) return { kind: 'svg', url: fromFile2 };
  }
  if (!key) {
    if (channel.type === 'voice')
      return { kind: 'svg', url: channelIcons.voice };
    if (channel.type === 'forum')
      return { kind: 'svg', url: channelIcons.forum };
  }
  const name = stripLeadingChannelEmojiForMatching(channel.name).toLowerCase();
  const match = channelIconMatchers.find(({ patterns }) =>
    patterns.some((pattern) => name.includes(pattern)),
  );
  if (match) return { kind: 'svg', url: match.icon };
  return { kind: 'svg', url: defaultGlyphUrl(channel.type) };
}

/** Echo `getChannelIconKeyForEdit` parity. */
export function getChannelIconKeyForEdit(
  channel: ChannelIconInput | null | undefined,
): string {
  if (!channel) return 'message';
  const key = typeof channel.iconKey === 'string' ? channel.iconKey.trim() : '';
  if (key) return key;
  const visual = getChannelIconVisual({ ...channel, iconKey: undefined });
  if (visual.kind === 'emoji') return makeEmojiIconKey(visual.emoji);
  for (const [k, v] of Object.entries(curatedIcons) as [
    CuratedIconKey,
    string,
  ][]) {
    if (v && v === visual.url) return k;
  }
  const catalogId = getIconFilenameByUrl(visual.url);
  if (catalogId) return catalogId;
  if (channel.type === 'voice') return 'volumeUp';
  if (channel.type === 'forum') return 'messageAlt';
  return 'message';
}

/** Safe img src for SVG/image visuals (emoji returns null). */
export function getChannelIconUrl(
  channel: ChannelIconInput | null | undefined,
): string | null {
  const visual = getChannelIconVisual(channel);
  if (visual.kind === 'emoji') return null;
  return visual.url;
}
