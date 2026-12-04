import { publicAsset } from '../media';
import { allowDemoFallback } from '../live/demoGuard';
import {
  lookupRegisteredMember,
  listRegisteredMembers,
} from '../seed/memberRegistry';
import { SELF_AVATAR_SRC } from '../seed/persistMockAvatars';
import { SERVER_PANELS } from '../server-panel/demoData';
import type { VoiceParticipant } from './types';

export type MemberVoiceActivity = {
  channelId: string;
  channelName: string;
  serverId: string;
  serverName: string;
  streaming?: boolean;
  muted?: boolean;
  speaking?: boolean;
};

function softPfp(id: string): string {
  return publicAsset(`avatars/soft/${id}.webp`);
}

const P = {
  mia: {
    id: 'mia',
    name: 'Mia',
    email: 'mia.design',
    avatarSrc: softPfp('mia'),
  },
  jonas: {
    id: 'jonas',
    name: 'Jonas',
    email: 'Jonas',
    avatarSrc: softPfp('jonas'),
  },
  lea: {
    id: 'lea',
    name: 'Lea',
    email: 'Lea',
    avatarSrc: softPfp('lea'),
  },
  noah: {
    id: 'noah',
    name: 'Noah',
    email: 'Noah',
    avatarSrc: softPfp('noah'),
  },
  aria: {
    id: 'aria',
    name: 'Aria',
    email: 'aria.soft',
    avatarSrc: softPfp('aria'),
  },
  ken: {
    id: 'ken',
    name: 'Ken',
    email: 'ken.maps',
    avatarSrc: softPfp('ken'),
  },
  rio: {
    id: 'rio',
    name: 'Rio',
    email: 'rio.notes',
    avatarSrc: softPfp('rio'),
  },
  sam: {
    id: 'sam',
    name: 'Sam',
    email: 'sam.ship',
    avatarSrc: softPfp('sam'),
  },
  adel: {
    id: 'adel',
    name: 'Real Adel',
    email: 'realadela',
    avatarSrc: softPfp('adel'),
  },
  lucy: {
    id: 'lucy',
    name: 'Lucy',
    email: 'lesbian',
    avatarSrc: softPfp('lucy'),
  },
  ixywas: {
    id: 'ixywas',
    name: 'ixywas',
    email: 'ixywas',
    avatarSrc: softPfp('ixywas'),
  },
  julia: {
    id: 'julia',
    name: 'Madam Julia',
    email: 'madamjulia',
    avatarSrc: softPfp('julia'),
  },
  cluster: {
    id: 'cluster',
    name: 'Cluster',
    email: 'iqbrownman121',
    avatarSrc: softPfp('cluster'),
  },
  aqualett: {
    id: 'aqualett',
    name: 'Aqualett',
    email: 'aqualett',
    avatarSrc: softPfp('aqualett'),
  },
} as const;

/**
 * Mock people already hanging in voice rooms.
 * Sparse on purpose — only Harbor + Echo stay busy so rail voice tags
 * don’t light up every server.
 * Session-mutable via {@link moveVoiceOccupant} (demo drag between VCs).
 */
const SEED_OCCUPANTS: Record<string, VoiceParticipant[]> = {
  's2-v-pier': [
    { ...P.aria },
    { ...P.jonas, streaming: true },
    { ...P.sam },
    { ...P.rio },
  ],
  's2-v-bridge': [
    { ...P.ken, speaking: true },
    { ...P.lea, muted: true },
  ],

  's5-v-vc': [
    { ...P.adel, speaking: true },
    { ...P.lucy },
    { ...P.ixywas, muted: true },
    { ...P.cluster },
    { ...P.aqualett },
  ],
  's5-v-stage': [{ ...P.julia, muted: true }, { ...P.noah }],
};

type OccupancyListener = () => void;

function cloneOccupants(
  source: Record<string, VoiceParticipant[]>,
): Record<string, VoiceParticipant[]> {
  const out: Record<string, VoiceParticipant[]> = {};
  for (const [channelId, people] of Object.entries(source)) {
    out[channelId] = people.map((person) => ({ ...person }));
  }
  return out;
}

const occupancyListeners = new Set<OccupancyListener>();
let occupancyEpoch = 0;
let occupantsByChannel: Record<string, VoiceParticipant[]> = allowDemoFallback()
  ? cloneOccupants(SEED_OCCUPANTS)
  : {};

function bumpOccupancy() {
  occupancyEpoch += 1;
  for (const listener of occupancyListeners) listener();
}

export function subscribeVoiceOccupancy(
  listener: OccupancyListener,
): () => void {
  occupancyListeners.add(listener);
  return () => {
    occupancyListeners.delete(listener);
  };
}

export function getVoiceOccupancyEpoch(): number {
  return occupancyEpoch;
}

export const SELF_VOICE: VoiceParticipant = {
  id: 'self',
  name: 'You',
  email: 'you',
  self: true,
  avatarSrc: SELF_AVATAR_SRC,
};

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/^[\s\-_.·☆ﾟ･]+|[\s\-_.·☆ﾟ･]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Pull the live registry face (Discord seed / profile-self) onto mock voice rows. */
function enrichParticipant(person: VoiceParticipant): VoiceParticipant {
  if (person.self || person.id === 'self') {
    const self = lookupRegisteredMember('self');
    return {
      ...person,
      name: self?.name ?? person.name,
      email: self?.email ?? person.email,
      avatarSrc: self?.avatarSrc ?? person.avatarSrc ?? SELF_AVATAR_SRC,
    };
  }

  const byId = lookupRegisteredMember(person.id);
  if (byId?.avatarSrc) {
    return {
      ...person,
      name: byId.name || person.name,
      email: byId.email || person.email,
      avatarSrc: byId.avatarSrc,
    };
  }

  const softName = normalizeName(person.name);
  const softEmail = person.email.toLowerCase();
  const byName = listRegisteredMembers().find((member) => {
    if (member.id === 'self') return false;
    if (!member.avatarSrc || /\/avatars\/soft\//i.test(member.avatarSrc)) {
      return false;
    }
    const name = normalizeName(member.name);
    return (
      name === softName ||
      member.email.toLowerCase() === softEmail ||
      name.includes(softName) ||
      softName.includes(name)
    );
  });
  if (byName?.avatarSrc) {
    return {
      ...person,
      name: byName.name || person.name,
      email: byName.email || person.email,
      avatarSrc: byName.avatarSrc,
    };
  }

  return person;
}

export function occupantsForChannel(channelId: string): VoiceParticipant[] {
  if (!allowDemoFallback()) return [];
  return (occupantsByChannel[channelId] ?? []).map(enrichParticipant);
}

/** Find which voice channel a demo occupant currently sits in (session map). */
export function channelIdForOccupant(userId: string): string | null {
  if (!userId || userId === 'self') return null;
  for (const [channelId, people] of Object.entries(occupantsByChannel)) {
    if (people.some((row) => row.id === userId)) return channelId;
  }
  return null;
}

/**
 * Demo drag-move: relocate an occupant into `toChannelId` (same server).
 * Returns false when the move is a no-op or the person is missing.
 */
export function moveVoiceOccupant(
  userId: string,
  toChannelId: string,
): boolean {
  if (!allowDemoFallback()) return false;
  if (!userId || userId === 'self' || !toChannelId) return false;
  let person: VoiceParticipant | null = null;
  let fromChannelId: string | null = null;
  const next: Record<string, VoiceParticipant[]> = {};
  for (const [channelId, people] of Object.entries(occupantsByChannel)) {
    const kept: VoiceParticipant[] = [];
    for (const row of people) {
      if (row.id === userId) {
        person = { ...row, speaking: false };
        fromChannelId = channelId;
        continue;
      }
      kept.push(row);
    }
    next[channelId] = kept;
  }
  if (!person || !fromChannelId) return false;
  if (fromChannelId === toChannelId) return false;
  const dest = [...(next[toChannelId] ?? [])];
  if (dest.some((row) => row.id === userId)) return false;
  dest.push(person);
  next[toChannelId] = dest;
  occupantsByChannel = next;
  bumpOccupancy();
  return true;
}

function voiceMetaForChannel(channelId: string): {
  channelName: string;
  serverId: string;
  serverName: string;
} {
  const serverId = channelId.split('-')[0] ?? '';
  const panel = SERVER_PANELS[serverId];
  const channel =
    panel?.voiceChannels.find((row) => row.id === channelId) ??
    panel?.channelCategories
      ?.flatMap((cat) => cat.voiceChannels ?? [])
      .find((row) => row.id === channelId);
  return {
    channelName: channel?.name ?? channelId,
    serverId,
    serverName: panel?.name ?? serverId,
  };
}

/** Demo: which voice channel a member is currently hanging in, if any. */
export function voiceActivityForMember(
  memberId: string,
): MemberVoiceActivity | null {
  if (!allowDemoFallback()) return null;
  if (!memberId || memberId === 'self') return null;
  for (const [channelId, people] of Object.entries(occupantsByChannel)) {
    const person = people.find((row) => row.id === memberId);
    if (!person) continue;
    const meta = voiceMetaForChannel(channelId);
    return {
      channelId,
      channelName: meta.channelName,
      serverId: meta.serverId,
      serverName: meta.serverName,
      streaming: person.streaming,
      muted: person.muted,
      speaking: person.speaking,
    };
  }
  return null;
}

export function participantsForCall(
  channelId: string,
  joined: boolean,
  selfOverrides?: Partial<VoiceParticipant>,
): VoiceParticipant[] {
  const others = allowDemoFallback() ? occupantsForChannel(channelId) : [];
  if (!joined) return others;
  return [
    ...others.filter((person) => person.id !== 'self'),
    enrichParticipant({ ...SELF_VOICE, ...selfOverrides }),
  ];
}
