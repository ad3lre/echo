import { allowDemoFallback } from '../live/demoGuard';
import { publicAsset } from '../media';

export type SoftEventGuest = {
  name: string;
  email: string;
};

export type SoftEvent = {
  id: string;
  title: string;
  /** ISO date `YYYY-MM-DD` for calendar + date tiles. */
  date: string;
  time: string;
  where: string;
  note: string;
  /** Optional cover — omit for a date-tile-only card. */
  bannerSrc?: string;
  going: SoftEventGuest[];
  interestedCount: number;
};

export type SoftRule = {
  id: string;
  title: string;
  body: string;
};

/** Discord Server Guide resource card — `channel` must match a real text channel. */
export type GuideResource = {
  id: string;
  channel: string;
  body: string;
  /** Optional cover — omit when the server has no channel art. */
  imageSrc?: string;
};

export type ServerGuideMeta = {
  online: number;
  members: number;
  about: string;
  tags: string[];
  accent: 'mint' | 'peach' | 'lilac' | 'sky' | 'coral' | 'echo';
  resources: GuideResource[];
};

function thumb(file: string): string {
  return publicAsset(file);
}

const EVENTS_BY_SERVER: Record<string, SoftEvent[]> = {
  s1: [
    {
      id: 's1-e1',
      title: 'Soft critique hour',
      date: '2026-12-01',
      time: '4:00 PM',
      where: 'trail-sync',
      note: 'Bring one WIP and one trailheads question.',
      bannerSrc: thumb('event-critique.jpg'),
      going: [
        { name: 'Mia', email: 'mia.design' },
        { name: 'Jonas', email: 'Jonas' },
        { name: 'Lea', email: 'Lea' },
        { name: 'Ken', email: 'ken.maps' },
      ],
      interestedCount: 6,
    },
    {
      id: 's1-e2',
      title: 'Map legend review',
      date: '2026-12-11',
      time: '10:30 AM',
      where: 'cartography',
      note: 'Walk the new flow lines before they harden.',
      bannerSrc: thumb('event-focus.jpg'),
      going: [
        { name: 'Ken', email: 'ken.maps' },
        { name: 'Noah', email: 'Noah' },
        { name: 'Lea', email: 'Lea' },
      ],
      interestedCount: 7,
    },
    {
      id: 's1-e3',
      title: 'Ridge focus block',
      date: '2026-12-18',
      time: '9:00 AM',
      where: 'ridge-focus',
      note: 'Headphones on. Cameras optional.',
      going: [
        { name: 'Noah', email: 'Noah' },
        { name: 'You', email: 'you' },
      ],
      interestedCount: 4,
    },
    {
      id: 's1-e4',
      title: 'Atlas community summit',
      date: '2028-09-12',
      time: '10:00 AM',
      where: 'summit-lounge',
      note: 'A soft all-hands for maps, peaks, and big ideas.',
      bannerSrc: thumb('event-summit.jpg'),
      going: [
        { name: 'Jonas', email: 'Jonas' },
        { name: 'Mia', email: 'mia.design' },
        { name: 'Ken', email: 'ken.maps' },
        { name: 'Noah', email: 'Noah' },
        { name: 'Lea', email: 'Lea' },
      ],
      interestedCount: 28,
    },
  ],
  s2: [
    {
      id: 's2-e1',
      title: 'Friday ship club',
      date: '2026-12-04',
      time: '11:00 AM',
      where: 'pier-lounge',
      note: 'Demo anything that left the harbor this week.',
      bannerSrc: thumb('event-shipclub.jpg'),
      going: [
        { name: 'Jonas', email: 'Jonas' },
        { name: 'Aria', email: 'aria.soft' },
        { name: 'Sam', email: 'sam.ship' },
        { name: 'Noah', email: 'Noah' },
      ],
      interestedCount: 9,
    },
    {
      id: 's2-e2',
      title: 'Beacon writing lab',
      date: '2026-12-08',
      time: '3:30 PM',
      where: 'beacons',
      note: 'Thirty minutes, one signal, soft edits in public.',
      going: [
        { name: 'Rio', email: 'rio.notes' },
        { name: 'Jonas', email: 'Jonas' },
      ],
      interestedCount: 5,
    },
    {
      id: 's2-e3',
      title: 'Soft launch watch',
      date: '2026-12-15',
      time: '6:00 PM',
      where: 'bridge-sync',
      note: 'Hang while the first 10% rolls out.',
      bannerSrc: thumb('event-shipclub.jpg'),
      going: [
        { name: 'Aria', email: 'aria.soft' },
        { name: 'Sam', email: 'sam.ship' },
        { name: 'Rio', email: 'rio.notes' },
        { name: 'Noah', email: 'Noah' },
      ],
      interestedCount: 14,
    },
    {
      id: 's2-e4',
      title: 'Runbook refresh',
      date: '2027-01-20',
      time: '2:00 PM',
      where: 'calm-focus',
      note: 'Rewrite the go/no-go checklist together.',
      going: [
        { name: 'Aria', email: 'aria.soft' },
        { name: 'Noah', email: 'Noah' },
      ],
      interestedCount: 6,
    },
  ],
  s3: [
    {
      id: 's3-e1',
      title: 'Spark critique',
      date: '2026-12-03',
      time: '4:30 PM',
      where: 'comet-lounge',
      note: 'Bring one half-formed star. No polish required.',
      bannerSrc: thumb('event-critique.jpg'),
      going: [
        { name: 'Mia', email: 'mia.design' },
        { name: 'Lea', email: 'Lea' },
        { name: 'Jonas', email: 'Jonas' },
      ],
      interestedCount: 8,
    },
    {
      id: 's3-e2',
      title: 'Orbit planning',
      date: '2026-12-10',
      time: '11:00 AM',
      where: 'orbit-sync',
      note: 'Lock the week loop before gravity slips.',
      going: [
        { name: 'Jonas', email: 'Jonas' },
        { name: 'Ken', email: 'ken.maps' },
        { name: 'Noah', email: 'Noah' },
      ],
      interestedCount: 11,
    },
    {
      id: 's3-e3',
      title: 'Constellation planning',
      date: '2027-06-02',
      time: '11:00 AM',
      where: 'orbit-sync',
      note: 'Connect the dots for the next two seasons.',
      going: [
        { name: 'Jonas', email: 'Jonas' },
        { name: 'Ken', email: 'ken.maps' },
        { name: 'Mia', email: 'mia.design' },
        { name: 'Lea', email: 'Lea' },
      ],
      interestedCount: 16,
    },
    {
      id: 's3-e4',
      title: 'Product soft launch',
      date: '2027-02-14',
      time: '3:00 PM',
      where: 'void-focus',
      note: 'One composition, brand first — no hero clutter.',
      bannerSrc: thumb('event-shipclub.jpg'),
      going: [
        { name: 'Sam', email: 'sam.ship' },
        { name: 'Jonas', email: 'Jonas' },
        { name: 'Mia', email: 'mia.design' },
      ],
      interestedCount: 12,
    },
  ],
  s4: [
    {
      id: 's4-e1',
      title: 'Quiet focus block',
      date: '2026-12-03',
      time: '9:00 AM',
      where: 'soft-focus',
      note: 'Cameras optional. Headphones on.',
      bannerSrc: thumb('event-focus.jpg'),
      going: [
        { name: 'Noah', email: 'Noah' },
        { name: 'Ken', email: 'ken.maps' },
        { name: 'You', email: 'you' },
      ],
      interestedCount: 4,
    },
    {
      id: 's4-e2',
      title: 'Design office hours',
      date: '2026-12-02',
      time: '1:00 PM',
      where: 'sketchbook',
      note: 'Drop in with any visual question — no slides needed.',
      bannerSrc: thumb('event-brandwash.jpg'),
      going: [
        { name: 'Lea', email: 'Lea' },
        { name: 'Mia', email: 'mia.design' },
        { name: 'Rio', email: 'rio.notes' },
      ],
      interestedCount: 8,
    },
    {
      id: 's4-e3',
      title: 'Brand wash workshop',
      date: '2027-03-18',
      time: '2:30 PM',
      where: 'sketchbook',
      note: 'Palette + type pairing playground.',
      bannerSrc: thumb('event-brandwash.jpg'),
      going: [
        { name: 'Lea', email: 'Lea' },
        { name: 'Mia', email: 'mia.design' },
      ],
      interestedCount: 11,
    },
    {
      id: 's4-e4',
      title: 'Floats open studio',
      date: '2026-12-20',
      time: '5:00 PM',
      where: 'breeze-lounge',
      note: 'Share one idea that hasn’t landed yet.',
      going: [
        { name: 'Rio', email: 'rio.notes' },
        { name: 'Noah', email: 'Noah' },
        { name: 'Lea', email: 'Lea' },
      ],
      interestedCount: 9,
    },
  ],
  // Official Echo has no scheduled events in the live DB.
  s5: [],
};

export function eventsForServer(serverId: string): SoftEvent[] {
  if (!allowDemoFallback()) return [];
  return EVENTS_BY_SERVER[serverId] ?? EVENTS_BY_SERVER.s1;
}

/** @deprecated Prefer eventsForServer */
export const EVENTS = EVENTS_BY_SERVER.s1;

const RULES_BASE: SoftRule[] = [
  {
    id: 'r1',
    title: 'Be soft with feedback',
    body: 'Critique the work, not the person. Lead with what lands, then what could open.',
  },
  {
    id: 'r2',
    title: 'Voice is a room',
    body: 'Mute when you step away. Say hi when you join. Leave space for quieter voices.',
  },
  {
    id: 'r3',
    title: 'No shady links',
    body: 'If it looks spicy or sketchy, ask first. We keep this place light on purpose.',
  },
];

const RULES_BY_SERVER: Record<string, SoftRule[]> = {
  s1: [
    ...RULES_BASE,
    {
      id: 's1-r1',
      title: 'Maps before opinions',
      body: 'When debating scope, drop a sketch or flow in cartography first.',
    },
    {
      id: 's1-r2',
      title: 'Peaks are scarce',
      body: 'Big bets live in peaks — don’t dilute them with day-to-day chatter.',
    },
    {
      id: 's1-r3',
      title: 'Have a little fun',
      body: 'Stickers and weird wayfinding jokes are welcome — stay kind.',
    },
  ],
  s2: [
    ...RULES_BASE,
    {
      id: 's2-r1',
      title: 'Ship talk stays in shipping',
      body: 'Go/no-go calls, cargo, and release notes belong in shipping — not docks.',
    },
    {
      id: 's2-r2',
      title: 'Beacons stay soft',
      body: 'Amplify signals gently. No drama blasts without a calm first message.',
    },
    {
      id: 's2-r3',
      title: 'Runbooks before panic',
      body: 'If water gets choppy, open a runbook before inventing a new process.',
    },
  ],
  s3: [
    ...RULES_BASE,
    {
      id: 's3-r1',
      title: 'Sparks can be half-formed',
      body: 'Tiny experiments don’t need polish. Capture them in sparks before they fade.',
    },
    {
      id: 's3-r2',
      title: 'Orbit keeps the week honest',
      body: 'If it’s on the week loop, update orbit — don’t leave gravity implied.',
    },
    {
      id: 's3-r3',
      title: 'Connect the dots lightly',
      body: 'Constellations are themes, not rigid roadmaps. Leave room to rearrange.',
    },
  ],
  s4: [
    ...RULES_BASE,
    {
      id: 's4-r1',
      title: 'Quiet means quiet',
      body: 'Deep work notes only in quiet. Save chatter for clouds or breeze.',
    },
    {
      id: 's4-r2',
      title: 'Floats don’t need landing dates',
      body: 'Ideas can drift. Don’t force a decision when something still wants air.',
    },
    {
      id: 's4-r3',
      title: 'Share when ready',
      body: 'Sketchbook pages go up when they feel ready — no critique ambush.',
    },
  ],
  s5: [
    {
      id: 's5-r1',
      title: 'Privacy first',
      body: 'Don’t share IDs, dox, or private dumps. Echo exists so consent stays the default.',
    },
    {
      id: 's5-r2',
      title: 'Keep chat human',
      body: 'Report bugs in chat, celebrate wins, skip harassment. Mods step in when lines blur.',
    },
    {
      id: 's5-r3',
      title: 'Voice is a room',
      body: 'Mute when you step away. Say hi when you join. Leave space for quieter voices.',
    },
    {
      id: 's5-r4',
      title: 'Announcements are read-only energy',
      body: 'Official news lives in announcements. Debate and questions go to chat.',
    },
    {
      id: 's5-r5',
      title: 'No shady links',
      body: 'If it looks spicy or sketchy, ask first. We keep this place light on purpose.',
    },
  ],
};

export function rulesForServer(serverId: string): SoftRule[] {
  if (!allowDemoFallback()) return [];
  return RULES_BY_SERVER[serverId] ?? RULES_BY_SERVER.s1;
}

/** @deprecated Prefer rulesForServer */
export const RULES = RULES_BY_SERVER.s1;

export const SERVER_GUIDES: Record<string, ServerGuideMeta> = {
  s1: {
    online: 214,
    members: 2406,
    about:
      'Maps, peaks, and big ideas — a home for systems thinkers and makers.',
    tags: ['systems', 'maps', 'product', 'design'],
    accent: 'sky',
    resources: [
      {
        id: 'res-trailheads',
        channel: 'trailheads',
        body: 'Where new routes start. Drop first drafts, questions, and wayfinding notes.',
        imageSrc: thumb('resource-atlas-trailheads.jpg'),
      },
      {
        id: 'res-peaks',
        channel: 'peaks',
        body: 'High points and big bets — summit reviews, ambitious scopes, and wins.',
        imageSrc: thumb('resource-atlas-peaks.jpg'),
      },
      {
        id: 'res-cartography',
        channel: 'cartography',
        body: 'Maps of the product. Diagrams, flows, and how things connect.',
        imageSrc: thumb('resource-atlas-cartography.jpg'),
      },
    ],
  },
  s2: {
    online: 96,
    members: 1320,
    about:
      'Calm waters for shipping work. Harbor is where launches get steady.',
    tags: ['shipping', 'ops', 'product'],
    accent: 'mint',
    resources: [
      {
        id: 'res-docks',
        channel: 'docks',
        body: 'Day-to-day pier chat — arrivals, handoffs, and who’s on deck.',
        imageSrc: thumb('resource-harbor-docks.jpg'),
      },
      {
        id: 'res-shipping',
        channel: 'shipping',
        body: 'What’s leaving the harbor. Release notes, cargo, and go/no-go calls.',
        imageSrc: thumb('resource-harbor-shipping.jpg'),
      },
      {
        id: 'res-runbooks',
        channel: 'runbooks',
        body: 'Checklists and calm ops templates for when the water gets choppy.',
        imageSrc: thumb('resource-harbor-runbooks.jpg'),
      },
    ],
  },
  s3: {
    online: 173,
    members: 3012,
    about: 'A little cosmos for product — stars, sparks, and sharp ideas.',
    tags: ['product', 'space', 'creativity', 'science'],
    accent: 'lilac',
    resources: [
      {
        id: 'res-orbit',
        channel: 'orbit',
        body: 'Keep ideas in motion. Weekly loops, gravity wells, and product pull.',
        imageSrc: thumb('resource-nova-orbit.jpg'),
      },
      {
        id: 'res-sparks',
        channel: 'sparks',
        body: 'Quick flashes — tiny experiments, bright takes, and half-formed stars.',
        imageSrc: thumb('resource-nova-sparks.jpg'),
      },
      {
        id: 'res-constellations',
        channel: 'constellations',
        body: 'Connect the dots. Themes, roadmaps, and patterns across the sky.',
        imageSrc: thumb('resource-nova-constellations.jpg'),
      },
    ],
  },
  s4: {
    online: 61,
    members: 890,
    about: 'Soft focus and slow floats. Drift is for deep work and quiet chat.',
    tags: ['focus', 'wellbeing', 'design'],
    accent: 'mint',
    resources: [
      {
        id: 'res-clouds',
        channel: 'clouds',
        body: 'Light daydreams and soft check-ins — nothing heavy, nothing rushed.',
        imageSrc: thumb('resource-drift-clouds.jpg'),
      },
      {
        id: 'res-quiet',
        channel: 'quiet',
        body: 'A hush room for deep work notes and low-volume thoughts.',
        imageSrc: thumb('resource-drift-quiet.jpg'),
      },
      {
        id: 'res-sketchbook',
        channel: 'sketchbook',
        body: 'Loose pages and soft sketches — share when it feels ready.',
        imageSrc: thumb('resource-drift-sketchbook.jpg'),
      },
    ],
  },
  s5: {
    online: 86,
    members: 1018,
    about: 'Official Echo Server — private communication should stay private.',
    tags: ['echo', 'privacy', 'community'],
    accent: 'echo',
    resources: [
      {
        id: 'res-mission',
        channel: 'mission',
        body: 'Why Echo exists — consent, privacy, and a home a little better than Discord.',
      },
      {
        id: 'res-chat',
        channel: 'chat',
        body: 'Main hangout. Bug reports, hellos, and the living community thread.',
      },
      {
        id: 'res-announcements',
        channel: 'Announcements',
        body: 'Official news — open source, mobile, sync, and platform updates.',
      },
    ],
  },
};

export function guideForServer(serverId: string): ServerGuideMeta {
  if (!allowDemoFallback()) {
    return {
      online: 0,
      members: 0,
      about: '',
      tags: [],
      accent: 'echo',
      resources: [],
    };
  }
  return (
    SERVER_GUIDES[serverId] ?? {
      online: 128,
      members: 1840,
      about: 'A soft community for building things together.',
      tags: ['community'],
      accent: 'sky',
      resources: [],
    }
  );
}
