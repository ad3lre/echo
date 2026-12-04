/** Official Echo server seed — channels, members, and history shaped from the live DB. */
import type { ChatMember } from './types';
import { m, type ChatSeed } from './demoChatSeeds';

import { publicAsset } from '../media';

function pfp(id: string): string {
  return publicAsset(`avatars/soft/${id}.webp`);
}

/** Echo roster (plus self) for the Echo server panel — soft mock mascots. */
export const ECHO_MEMBERS: ChatMember[] = [
  {
    id: 'self',
    name: 'You',
    email: 'you',
    status: 'ONLINE',
    role: 'you',
    avatarSrc: publicAsset('profile-self.jpg'),
  },
  {
    id: 'adel',
    name: 'Real Adel',
    email: 'realadela',
    status: 'ONLINE',
    role: 'og',
    avatarSrc: pfp('adel'),
  },
  {
    id: 'ixywas',
    name: 'ixywas',
    email: 'ixywas',
    status: 'ONLINE',
    role: 'dev',
    avatarSrc: pfp('ixywas'),
  },
  {
    id: 'lucy',
    name: 'Lucy',
    email: 'lesbian',
    status: 'AWAY',
    role: 'friend',
    avatarSrc: pfp('lucy'),
  },
  {
    id: 'julia',
    name: 'Madam Julia',
    email: 'madamjulia',
    status: 'AWAY',
    role: 'mod',
    avatarSrc: pfp('julia'),
  },
  {
    id: 'sebbie',
    name: 'sebbie',
    email: 'sebbie',
    status: 'DND',
    role: 'friend',
    avatarSrc: pfp('sebbie'),
  },
  {
    id: 'straum',
    name: 'Straum',
    email: 'straum',
    status: 'DND',
    role: 'dev',
    avatarSrc: pfp('straum'),
  },
  {
    id: 'cluster',
    name: 'Cluster',
    email: 'iqbrownman121',
    status: 'ONLINE',
    role: 'friend',
    avatarSrc: pfp('cluster'),
  },
  {
    id: 'aqualett',
    name: 'Aqualett',
    email: 'aqualett',
    status: 'ONLINE',
    role: 'friend',
    avatarSrc: pfp('aqualett'),
  },
  {
    id: 'ween',
    name: 'Weenis',
    email: 'ween',
    status: 'DND',
    role: 'og',
    avatarSrc: pfp('ween'),
  },
  {
    id: 'bebo',
    name: 'Bebofireboy',
    email: 'bebo',
    status: 'OFFLINE',
    role: 'friend',
    avatarSrc: pfp('bebo'),
  },
  {
    id: 'rakan',
    name: 'rakan',
    email: 'm4',
    status: 'ONLINE',
    role: 'dev',
    avatarSrc: pfp('rakan'),
  },
  {
    id: 'x2y',
    name: 'x2y',
    email: 'x2y',
    status: 'ONLINE',
    role: 'friend',
    avatarSrc: pfp('x2y'),
  },
  {
    id: 'yurik',
    name: 'yurik',
    email: 'skeleton9',
    status: 'AWAY',
    role: 'friend',
    avatarSrc: pfp('yurik'),
  },
  {
    id: 'debug',
    name: 'debug',
    email: 'debug',
    status: 'ONLINE',
    role: 'mod',
    avatarSrc: pfp('debug'),
  },
  {
    id: 'danny',
    name: 'Danny',
    email: 'dannas29',
    status: 'ONLINE',
    role: 'friend',
    avatarSrc: pfp('danny'),
  },
  {
    id: 'moss',
    name: 'Moss Seeker',
    email: 'moss',
    status: 'ONLINE',
    role: 'friend',
    avatarSrc: pfp('moss'),
  },
  {
    id: 'echote',
    name: 'echote',
    email: 'echote',
    status: 'OFFLINE',
    role: 'friend',
    avatarSrc: pfp('echote'),
  },
  {
    id: 'regulator',
    name: 'RegulatorRift',
    email: 'regulator',
    status: 'OFFLINE',
    role: 'friend',
    avatarSrc: pfp('regulator'),
  },
];

export const ECHO_TOPICS: Record<string, string> = {
  announcements: 'Official news from the Echo team.',
  Announcements: 'Official news from the Echo team.',
  uptime: 'Status notes when Echo is up, down, or mid-upgrade.',
  Uptime: 'Status notes when Echo is up, down, or mid-upgrade.',
  mission: 'Why Echo exists — privacy, consent, and a better home.',
  chat: 'The main hangout. Say hi, report bugs, keep it human.',
  polls: 'Quick votes and community temperature checks.',
  'archived-chat': 'Older threads kept for memory — quieter energy.',
  'archived chat': 'Older threads kept for memory — quieter energy.',
};

export const ECHO_WELCOMES: Record<string, string> = {
  announcements: 'Announcements from the Echo team live here.',
  Announcements: 'Announcements from the Echo team live here.',
  uptime: 'Status pings when the platform breathes — or hiccups.',
  Uptime: 'Status pings when the platform breathes — or hiccups.',
  mission: 'The mission statement that started it all.',
  chat: 'Welcome to Echo chat. Soft hangout, real people.',
  polls: 'Drop a poll or weigh in — one question at a time.',
  'archived-chat': 'Archive of older chat. Scroll for lore.',
  'archived chat': 'Archive of older chat. Scroll for lore.',
};

export const ECHO_VOICE_WELCOMES: Record<string, string> = {
  vc: 'Echo voice — hop in when it feels right.',
  Stage: 'Stage for demos, town halls, and louder moments.',
  stage: 'Stage for demos, town halls, and louder moments.',
};

/** Normalize channel labels for seed lookup (Announcements → announcements). */
export function echoChannelKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '-');
}

/** Main #chat history (shaped from live Echo messages). */
export const CHAT_ECHO: ChatSeed[] = [
  m('lucy', `it's been a while`, '8:00 AM', 'Last week'),
  m('ixywas', `it certainly a while`, '8:01 AM', 'Last week'),
  m(
    'ixywas',
    `@Real Adel promote your platform better`,
    '8:01 AM',
    'Last week',
  ),
  m('ixywas', `adel isnt doing enough to get members`, '8:01 AM', 'Last week'),
  m(
    'adel',
    `Need to get my priorities in check and then we got it for 2027`,
    '9:49 AM',
    'Last week',
  ),
  m('julia', `Chat`, '4:08 AM', 'Yesterday'),
  m('moss', `I can chat? O.O`, '7:52 PM', 'Yesterday'),
  m('adel', `inspirational`, '4:27 PM', 'Yesterday'),
  m(
    'danny',
    `guys why does it keep saying message cannot be displayed every once in a while only disappears when i refresh`,
    '2:38 AM',
    'Yesterday',
  ),
  m(
    'adel',
    `can you send a picture of what you see?`,
    '6:02 AM',
    'Yesterday',
    8,
  ),
  m('adel', `hello`, '3:51 PM', 'Yesterday'),
  m('adel', `Welcome onboard Echo`, '12:50 PM', 'Today'),
  m('moss', `Hello`, '4:35 AM', 'Today'),
  m(
    'adel',
    `@everyone might be better to talk in here while sync is fixed`,
    '11:41 PM',
    'Today',
  ),
  m('cluster', `https://klipy.com/gifs/festthefestivefest`, '3:07 PM', 'Today'),
  m('echote', `😀`, '1:19 AM', 'Today'),
  m('self', `Just landed — Echo feels alive in here.`, '2:05 PM', 'Today'),
  m('aqualett', `I’ve always been here`, '2:10 PM', 'Today'),
  m('lucy', `soft presence. light mode still burns though`, '2:12 PM', 'Today'),
  m('adel', `oi oi`, '4:51 PM', 'Today'),
];

export const ANNOUNCEMENTS: ChatSeed[] = [
  m(
    'adel',
    `@everyone As an effort to build trust and help the community contribute to Echo, it will effectively be fully open sourced by the end of this week.`,
    '8:11 PM',
    'Last week',
  ),
  m(
    'adel',
    `@everyone Echo is now fully open source! https://github.com/ad3lre/echo`,
    '6:11 PM',
    'Last week',
  ),
  m(
    'adel',
    `@here I started Echo because of one simple reason: I don't trust Discord. Banned me multiple times long ago — not for rules, but for being in the wrong rooms.`,
    '5:22 PM',
    'Last week',
  ),
  m(
    'adel',
    `@here Discord continues to stand behind AI moderation that may scan messages for controversial words. We've been watching this for months.`,
    '12:51 AM',
    'Yesterday',
  ),
  m(
    'adel',
    `@here Will start official development of Echo’s mobile app **Today**. Please vote below on where you use Discord / where you’ll use Echo on mobile.`,
    '12:05 PM',
    'Yesterday',
  ),
  m('adel', `@everyone please vote ^^`, '4:47 PM', 'Yesterday'),
  m(
    'adel',
    `Hey @everyone — let me know if there are still any bugs on Echo that haven't been solved yet. Starting proper work on the iOS app this coming month; want the web clean first.`,
    '10:08 PM',
    'Today',
  ),
  m('danny', `echo and discord are merged???`, '11:06 AM', 'Today'),
  m('adel', `working on sync feature yea`, '11:06 AM', 'Today', 7),
  m(
    'danny',
    `is it possible to merge messages from your server with discord and echo with the sync feature`,
    '11:08 AM',
    'Today',
  ),
  m('sebbie', `hes inclusive`, '4:14 PM', 'Today'),
  m('sebbie', `inclusivity`, '4:14 PM', 'Today'),
  m(
    'self',
    `Following along — sync + mobile is the right order.`,
    '5:00 PM',
    'Today',
  ),
];

export const UPTIME: ChatSeed[] = [
  m(
    'adel',
    `Echo is down while security is being upgraded.`,
    '11:22 AM',
    'Last week',
  ),
  m('adel', `Echo is back live!`, '12:39 PM', 'Last week'),
  m('adel', `e!cho uptime`, '8:27 AM', 'Yesterday'),
  m('julia', `Oooooo fancy`, '9:21 AM', 'Yesterday'),
  m('adel', `Brief blip — recovering.`, '10:47 AM', 'Today'),
  m('self', `Seeing green on my end now.`, '10:52 AM', 'Today'),
  m('cluster', `Still up for me.`, '11:05 AM', 'Today'),
];

export const MISSION: ChatSeed[] = [
  m(
    'adel',
    `**Echo Mission Statement**

Echo exists for one simple reason: private communication should stay private.

Discord is planning to start **demanding IDs to use the platform,** right after a **massive 3rd party data leak** where people's personal info, credit cards and more got leaked.

They've also been known to secretly collect your messages and feed them to AI without your consent.

We want to make a new platform where the focus is on consent, privacy and security.

One just like Discord, but a little better in the ways that matter.

Just voice, chat, and your people.`,
    '12:00 PM',
    'Last week',
  ),
  m('lucy', `this is why i stayed`, '1:10 PM', 'Yesterday'),
  m('ixywas', `consent first. loud and clear.`, '2:40 PM', 'Yesterday'),
  m('self', `Pinned energy. Good north star.`, '9:15 AM', 'Today'),
];

export const POLLS: ChatSeed[] = [
  m('adel', `This guy is back`, '2:58 PM', 'Last week'),
  m('aqualett', `I’ve always been here`, '2:58 PM', 'Last week'),
  m('aqualett', `Just lurking`, '2:58 PM', 'Last week'),
  m(
    'sebbie',
    `id still cater to them from a moral perspective but pragmatically its not like anybody's going to congratulate yall for allowing children on the site`,
    '6:25 PM',
    'Last week',
  ),
  m('sebbie', `idk`, '6:25 PM', 'Last week'),
  m('cluster', `$\\mathbb{V}_{15}$`, '10:37 PM', 'Yesterday'),
  m(
    'adel',
    `Vote: where will you use Echo on mobile first — iOS or Android?`,
    '12:10 PM',
    'Today',
  ),
  m('lucy', `iOS`, '12:12 PM', 'Today'),
  m('ixywas', `android gang`, '12:13 PM', 'Today'),
  m('julia', `both eventually but iOS first`, '12:15 PM', 'Today'),
  m('self', `Watching the tally — interesting split.`, '12:20 PM', 'Today'),
];

export const ARCHIVED_CHAT: ChatSeed[] = [
  m('regulator', `this is peak`, '11:25 PM', 'Last week'),
  m('adel', `@Cluster take a look at this`, '12:14 AM', 'Last week'),
  m('lucy', `That light mode burning my retinas out`, '12:25 AM', 'Last week'),
  m(
    'lucy',
    `Tbh though I wouldn't hate light mode as much if I didn't have floaters`,
    '12:28 AM',
    'Last week',
  ),
  m('julia', `So soft`, '1:00 AM', 'Yesterday'),
  m('straum', `hello:))`, '9:30 AM', 'Yesterday'),
  m('adel', `Hello there`, '9:48 AM', 'Yesterday'),
  m('ixywas', `meow`, '10:13 AM', 'Yesterday'),
  m('adel', `tf`, '10:21 AM', 'Yesterday'),
  m('ween', `archive hits different`, '3:40 PM', 'Yesterday'),
  m('self', `Quiet in here — nice for reading history.`, '5:22 PM', 'Today'),
];

export const VOICE_SIDE_ECHO: ChatSeed[] = [
  m(
    'adel',
    `vc is open — soft sync, no recording unless someone asks.`,
    '4:01 PM',
    'Today',
  ),
  m('lucy', `can hear you. light mode still evil.`, '4:02 PM', 'Today'),
  m('ixywas', `promote louder while we’re here`, '4:03 PM', 'Today'),
  m('self', `I’m in. Mute me if I rustle papers.`, '4:04 PM', 'Today'),
  m('cluster', `dropping a gif in side chat`, '4:05 PM', 'Today'),
  m('julia', `stage later if anyone wants demos`, '4:06 PM', 'Today'),
  m('aqualett', `just lurking with cam off`, '4:07 PM', 'Today'),
  m(
    'adel',
    `sync feature chat continues in #chat — drop leftovers in #announcements too`,
    '4:08 PM',
    'Today',
  ),
];

export const ECHO_BY_NAME: Record<string, ChatSeed[]> = {
  chat: CHAT_ECHO,
  announcements: ANNOUNCEMENTS,
  uptime: UPTIME,
  mission: MISSION,
  polls: POLLS,
  'archived-chat': ARCHIVED_CHAT,
};
