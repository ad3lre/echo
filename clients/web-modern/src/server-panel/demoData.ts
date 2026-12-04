import type { PresenceStatus } from '../avatars';
import { FORUM_CHANNELS } from '../forum/demoForum';
import { publicAsset } from '../media';
import type { ServerPanelModel } from './types';

type DmSeed = {
  id: string;
  name: string;
  email: string;
  snippet: string;
  time: string;
  status: PresenceStatus;
};

const SELF = {
  name: 'You',
  email: 'you',
};

function panel(
  partial: Omit<ServerPanelModel, 'self'> & { dms: DmSeed[] },
): ServerPanelModel {
  return { ...partial, self: SELF };
}

export const SERVER_PANELS: Record<string, ServerPanelModel> = {
  s1: panel({
    id: 's1',
    name: 'Atlas',
    subtitle: 'Maps and build notes',
    bannerSrc: publicAsset('banner-atlas.jpg'),
    iconSrc: publicAsset('server-atlas.jpg'),
    textChannels: [
      { id: 's1-general', name: 'general' },
      { id: 's1-trailheads', name: 'trailheads' },
      { id: 's1-peaks', name: 'peaks' },
      { id: 's1-cartography', name: 'cartography' },
      { id: 's1-resources', name: 'resources' },
    ],
    forumChannels: FORUM_CHANNELS.s1,
    voiceChannels: [
      { id: 's1-v-summit', name: 'summit-lounge' },
      { id: 's1-v-trail', name: 'trail-sync' },
      { id: 's1-v-focus', name: 'ridge-focus' },
    ],
    dms: [
      {
        id: 's1-dm-ken',
        name: 'Ken',
        email: 'ken.maps',
        snippet: 'Legend pass is ready for eyes',
        time: '11:12 AM',
        status: 'ONLINE',
      },
      {
        id: 's1-dm-mia',
        name: 'Mia',
        email: 'mia.design',
        snippet: 'Hero crop for the trailheads empty state',
        time: '10:40 AM',
        status: 'ONLINE',
      },
      {
        id: 's1-dm-jonas',
        name: 'Jonas',
        email: 'Jonas',
        snippet: 'Summit bet doc — poke holes',
        time: '9:55 AM',
        status: 'ONLINE',
      },
      {
        id: 's1-dm-lea',
        name: 'Lea',
        email: 'Lea',
        snippet: 'Flow lines thickened on the board',
        time: 'Yesterday',
        status: 'AWAY',
      },
    ],
  }),
  s2: panel({
    id: 's2',
    name: 'Harbor',
    subtitle: 'Calm waters for shipping work…',
    bannerSrc: publicAsset('banner-harbor.jpg'),
    iconSrc: publicAsset('server-harbor.jpg'),
    textChannels: [
      { id: 's2-general', name: 'general' },
      { id: 's2-docks', name: 'docks' },
      { id: 's2-shipping', name: 'shipping' },
      { id: 's2-beacons', name: 'beacons' },
      { id: 's2-runbooks', name: 'runbooks' },
    ],
    forumChannels: FORUM_CHANNELS.s2,
    voiceChannels: [
      { id: 's2-v-pier', name: 'pier-lounge' },
      { id: 's2-v-bridge', name: 'bridge-sync' },
      { id: 's2-v-focus', name: 'calm-focus' },
    ],
    dms: [
      {
        id: 's2-dm-aria',
        name: 'Aria',
        email: 'aria.soft',
        snippet: 'Go/no-go holding for analytics',
        time: '11:01 AM',
        status: 'ONLINE',
      },
      {
        id: 's2-dm-sam',
        name: 'Sam',
        email: 'sam.ship',
        snippet: 'v0.1 soft cut is green',
        time: '10:18 AM',
        status: 'AWAY',
      },
      {
        id: 's2-dm-rio',
        name: 'Rio',
        email: 'rio.notes',
        snippet: 'Beacon draft — low volume on purpose',
        time: '9:33 AM',
        status: 'ONLINE',
      },
      {
        id: 's2-dm-noah',
        name: 'Noah',
        email: 'Noah',
        snippet: 'Rollback note added to the runbook',
        time: 'Yesterday',
        status: 'ONLINE',
      },
      {
        id: 's2-dm-jonas',
        name: 'Jonas',
        email: 'Jonas',
        snippet: 'Pier lounge at 11 if you want eyes',
        time: 'Mon',
        status: 'ONLINE',
      },
    ],
  }),
  s3: panel({
    id: 's3',
    name: 'Nova',
    subtitle: 'A little cosmos for product…',
    bannerSrc: publicAsset('banner-nova.jpg'),
    iconSrc: publicAsset('server-nova.jpg'),
    textChannels: [
      { id: 's3-general', name: 'general' },
      { id: 's3-orbit', name: 'orbit' },
      { id: 's3-sparks', name: 'sparks' },
      { id: 's3-constellations', name: 'constellations' },
      { id: 's3-product', name: 'product' },
    ],
    forumChannels: FORUM_CHANNELS.s3,
    voiceChannels: [
      { id: 's3-v-comet', name: 'comet-lounge' },
      { id: 's3-v-orbit', name: 'orbit-sync' },
      { id: 's3-v-focus', name: 'void-focus' },
    ],
    dms: [
      {
        id: 's3-dm-jonas',
        name: 'Jonas',
        email: 'Jonas',
        snippet: 'Orbit loop locked for the week',
        time: '10:52 AM',
        status: 'ONLINE',
      },
      {
        id: 's3-dm-mia',
        name: 'Mia',
        email: 'mia.design',
        snippet: 'Spark: composer hint fade?',
        time: '10:11 AM',
        status: 'ONLINE',
      },
      {
        id: 's3-dm-ken',
        name: 'Ken',
        email: 'ken.maps',
        snippet: 'Theme map Atlas→Harbor→Echo',
        time: 'Yesterday',
        status: 'OFFLINE',
      },
      {
        id: 's3-dm-lea',
        name: 'Lea',
        email: 'Lea',
        snippet: 'Coral wash across constellations',
        time: 'Tue',
        status: 'AWAY',
      },
    ],
  }),
  s4: panel({
    id: 's4',
    name: 'Drift',
    subtitle: 'Soft focus and slow floats…',
    bannerSrc: publicAsset('banner-drift.jpg'),
    iconSrc: publicAsset('server-drift.jpg'),
    textChannels: [
      { id: 's4-general', name: 'general' },
      { id: 's4-clouds', name: 'clouds' },
      { id: 's4-quiet', name: 'quiet' },
      { id: 's4-floats', name: 'floats' },
      { id: 's4-sketchbook', name: 'sketchbook' },
    ],
    forumChannels: FORUM_CHANNELS.s4,
    voiceChannels: [
      { id: 's4-v-breeze', name: 'breeze-lounge' },
      { id: 's4-v-drift', name: 'drift-sync' },
      { id: 's4-v-focus', name: 'soft-focus' },
    ],
    dms: [
      {
        id: 's4-dm-lea',
        name: 'Lea',
        email: 'Lea',
        snippet: 'Squircle vs radius — soft landing',
        time: '9:20 AM',
        status: 'AWAY',
      },
      {
        id: 's4-dm-mia',
        name: 'Mia',
        email: 'mia.design',
        snippet: 'Middle card felt right in sketch',
        time: '8:58 AM',
        status: 'ONLINE',
      },
      {
        id: 's4-dm-rio',
        name: 'Rio',
        email: 'rio.notes',
        snippet: 'Sky is clear — no storms today',
        time: 'Yesterday',
        status: 'ONLINE',
      },
      {
        id: 's4-dm-noah',
        name: 'Noah',
        email: 'Noah',
        snippet: 'Sticky topics that dissolve?',
        time: 'Sun',
        status: 'ONLINE',
      },
    ],
  }),
  s5: panel({
    id: 's5',
    name: 'Echo',
    subtitle: 'Official Echo Server…',
    bannerSrc: publicAsset('banner-echo.jpg'),
    iconSrc: publicAsset('server-echo.png'),
    // Flat lists kept for search / Home resource openChannel matching.
    textChannels: [
      { id: 's5-announcements', name: 'Announcements', iconKey: 'globe.svg' },
      { id: 's5-uptime', name: 'Uptime', iconKey: 'moon.svg' },
      {
        id: 's5-mission',
        name: 'mission',
        iconKey: 'ROCKET-LAUNCH-SKELETON.svg',
      },
      { id: 's5-chat', name: 'chat', iconKey: 'message' },
      { id: 's5-polls', name: 'polls', iconKey: 'MENU-BURGER-STYLISH.svg' },
      {
        id: 's5-archived-chat',
        name: 'archived chat',
        iconKey: 'message-filled.svg',
      },
    ],
    forumChannels: FORUM_CHANNELS.s5,
    voiceChannels: [
      { id: 's5-v-vc', name: 'vc', iconKey: 'volume up.svg' },
      { id: 's5-v-stage', name: 'Stage', iconKey: 'sofa.svg' },
    ],
    // Live Echo layout: Info / General / Else / archives (Paper skipped — no paper view yet).
    channelCategories: [
      {
        id: 's5-cat-info',
        title: 'Info',
        textChannels: [
          {
            id: 's5-announcements',
            name: 'Announcements',
            iconKey: 'globe.svg',
          },
          { id: 's5-uptime', name: 'Uptime', iconKey: 'moon.svg' },
          {
            id: 's5-mission',
            name: 'mission',
            iconKey: 'ROCKET-LAUNCH-SKELETON.svg',
          },
        ],
      },
      {
        id: 's5-cat-general',
        title: 'General',
        textChannels: [
          { id: 's5-chat', name: 'chat', iconKey: 'message' },
          { id: 's5-polls', name: 'polls', iconKey: 'MENU-BURGER-STYLISH.svg' },
        ],
        forumChannels: FORUM_CHANNELS.s5,
      },
      {
        id: 's5-cat-else',
        title: 'Else',
        voiceChannels: [
          { id: 's5-v-vc', name: 'vc', iconKey: 'volume up.svg' },
          { id: 's5-v-stage', name: 'Stage', iconKey: 'sofa.svg' },
        ],
      },
      {
        id: 's5-cat-archives',
        title: 'archives',
        textChannels: [
          {
            id: 's5-archived-chat',
            name: 'archived chat',
            iconKey: 'message-filled.svg',
          },
        ],
      },
    ],
    dms: [
      {
        id: 's5-dm-adel',
        name: 'Real Adel',
        email: 'realadela',
        snippet: 'iOS work starts this month',
        time: '10:08 PM',
        status: 'ONLINE',
        avatarSrc: publicAsset('avatars/soft/adel.webp'),
      },
      {
        id: 's5-dm-lucy',
        name: 'Lucy',
        email: 'lesbian',
        snippet: 'light mode still burns',
        time: '2:12 PM',
        status: 'AWAY',
        avatarSrc: publicAsset('avatars/soft/lucy.webp'),
      },
      {
        id: 's5-dm-ixywas',
        name: 'ixywas',
        email: 'ixywas',
        snippet: 'promote your platform better',
        time: 'Yesterday',
        status: 'ONLINE',
        avatarSrc: publicAsset('avatars/soft/ixywas.webp'),
      },
      {
        id: 's5-dm-julia',
        name: 'Madam Julia',
        email: 'madamjulia',
        snippet: 'Oooooo fancy',
        time: 'Yesterday',
        status: 'AWAY',
        avatarSrc: publicAsset('avatars/soft/julia.webp'),
      },
      {
        id: 's5-dm-cluster',
        name: 'Cluster',
        email: 'iqbrownman121',
        snippet: 'Still up for me.',
        time: 'Mon',
        status: 'ONLINE',
        avatarSrc: publicAsset('avatars/soft/cluster.webp'),
      },
    ],
  }),
  /** Extra / overflow rail servers (Explore panel). */
  s6: panel({
    id: 's6',
    name: 'Pulse',
    subtitle: 'Live rooms and stage nights…',
    bannerSrc: publicAsset('banner-pulse.jpg'),
    iconSrc: publicAsset('server-pulse.jpg'),
    textChannels: [
      { id: 's6-general', name: 'general' },
      { id: 's6-signal', name: 'signal' },
      { id: 's6-stage-notes', name: 'stage-notes' },
    ],
    forumChannels: [],
    voiceChannels: [
      { id: 's6-v-live', name: 'live-room' },
      { id: 's6-v-green', name: 'green-room' },
    ],
    dms: [],
  }),
  s7: panel({
    id: 's7',
    name: 'Ledger',
    subtitle: 'Quiet finance for makers…',
    bannerSrc: publicAsset('banner-harbor.jpg'),
    iconSrc: publicAsset('server-harbor.jpg'),
    textChannels: [
      { id: 's7-general', name: 'general' },
      { id: 's7-markets', name: 'markets' },
      { id: 's7-notes', name: 'notes' },
    ],
    forumChannels: [],
    voiceChannels: [{ id: 's7-v-desk', name: 'desk-sync' }],
    dms: [],
  }),
  s8: panel({
    id: 's8',
    name: 'Canvas',
    subtitle: 'Soft critique and art drops…',
    bannerSrc: publicAsset('banner-drift.jpg'),
    iconSrc: publicAsset('server-drift.jpg'),
    textChannels: [
      { id: 's8-general', name: 'general' },
      { id: 's8-crit', name: 'critique' },
      { id: 's8-drops', name: 'drops' },
    ],
    forumChannels: [],
    voiceChannels: [{ id: 's8-v-studio', name: 'studio' }],
    dms: [],
  }),
};

/** @deprecated Prefer SERVER_PANELS[id] — kept for existing imports. */
export const DEMO_SERVER_PANEL = SERVER_PANELS.s1;
