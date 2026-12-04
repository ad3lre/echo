/** Dense per-channel / per-server chat seeds for the Echo Modern demo. */

export type ChatSeed = {
  authorId: string;
  text: string;
  time: string;
  day: string;
  replyToIndex?: number;
};

export function m(
  authorId: string,
  text: string,
  time: string,
  day: string,
  replyToIndex?: number,
): ChatSeed {
  return replyToIndex === undefined
    ? { authorId, text, time, day }
    : { authorId, text, time, day, replyToIndex };
}

export const GENERAL_ATLAS: ChatSeed[] = [
  m(
    'ken',
    `Last week’s ridge pass notes are archived under resources if anyone needs them.`,
    '4:20 PM',
    'Last week',
  ),
  m(
    'mia',
    `Pinned a softer empty-state mood for trailheads — coral wash, slate ink.`,
    '5:02 PM',
    'Last week',
  ),
  m(
    'jonas',
    `Summit bet still stands: **one composition**, not a dashboard.`,
    '5:40 PM',
    'Last week',
  ),
  m(
    'lea',
    `Flow lines on the cartography board got a quiet thicken pass.`,
    '6:10 PM',
    'Last week',
  ),
  m(
    'ken',
    `Morning Atlas — trailheads map got three new forks overnight.`,
    '8:50 AM',
    'Yesterday',
  ),
  m(
    'noah',
    `Stubbed the skip-path behind a flag. Copy still placeholder.`,
    '9:15 AM',
    'Yesterday',
  ),
  m(
    'mia',
    `Warm coral wash + a little **slate** for the type on the summit hero.`,
    '9:12 AM',
    'Today',
  ),
  m(
    'mia',
    `Also nudged the crop so the mark _breathes_ on first-run.`,
    '9:12 AM',
    'Today',
  ),
  m(
    'jonas',
    `Nice. Keep the wash __warmer__ than last week’s ridge pass?`,
    '9:14 AM',
    'Today',
  ),
  m(
    'lea',
    `Cartography board updated. ==Flow lines are thicker.==`,
    '9:16 AM',
    'Today',
  ),
  m(
    'noah',
    `Map tokens exported — \`--ink\`, \`--muted\`, soft surfaces in **resources**.`,
    '9:21 AM',
    'Today',
  ),
  m(
    'noah',
    `Cheat sheet if anyone’s formatting notes:

- \`**bold**\` / \`_italic_\` / \`__underline__\`
- \`~~strike~~\` / \`||spoiler||\` / \`==highlight==\`

\`\`\`css
.ch-welcome { border-radius: 22px; }
\`\`\``,
    '9:24 AM',
    'Today',
  ),
  m(
    'rio',
    `Community kit mentions the legend review on the 11th — amplifying softly.`,
    '9:26 AM',
    'Today',
  ),
  m(
    'jonas',
    `Critique hour still on in trail-sync — bring one WIP.`,
    '9:28 AM',
    'Today',
  ),
  m(
    'self',
    `Joining with a trailheads empty-state question.`,
    '9:30 AM',
    'Today',
  ),
  m(
    'self',
    `Also happy to show the channel-start middle card if useful.`,
    '9:32 AM',
    'Today',
  ),
  m(
    'ken',
    `Legend review is on the calendar for the 11th. Bring sharp eyes.`,
    '9:40 AM',
    'Today',
  ),
  m(
    'sam',
    `I can sit in ridge-focus later if the map needs a quiet pair.`,
    '9:55 AM',
    'Today',
  ),
  m(
    'mia',
    `Perfect — aligning the hero to Noah’s tokens now.`,
    '10:02 AM',
    'Today',
    10,
  ),
  m(
    'lea',
    `Dropping a quick loom of the thickened lines in cartography.`,
    '10:18 AM',
    'Today',
  ),
  m(
    'noah',
    `Reference pass for the soft shell: https://chat-echo.com/ and the Figma file at https://www.figma.com/file/atlas-trailheads.`,
    '10:24 AM',
    'Today',
  ),
];

export const GENERAL_HARBOR: ChatSeed[] = [
  m(
    'aria',
    `Week close: soft cut landed, docs still one commit behind.`,
    '6:15 PM',
    'Last week',
  ),
  m(
    'sam',
    `Changelog template is in runbooks — reuse it, don’t reinvent.`,
    '6:40 PM',
    'Last week',
  ),
  m(
    'rio',
    `Beacon draft parked at low volume. No amp without a calm first line.`,
    '7:05 PM',
    'Last week',
  ),
  m(
    'jonas',
    `Harbor check-in — two ships waiting, pier calm overnight.`,
    '7:50 AM',
    'Yesterday',
  ),
  m(
    'noah',
    `Rollback stub merged. See the soft note under go/no-go.`,
    '8:22 AM',
    'Yesterday',
  ),
  m(
    'aria',
    `Harbor check: two ships waiting on review, pier is calm.`,
    '8:05 AM',
    'Today',
  ),
  m(
    'sam',
    `**v0.1.0** soft cut is green. Docs lag by one commit.`,
    '8:18 AM',
    'Today',
  ),
  m('sam', `I’ll push the docs catch-up before standup.`, '8:18 AM', 'Today'),
  m(
    'rio',
    `Beacon went out at low volume — ||don’t amp it yet||.`,
    '8:30 AM',
    'Today',
  ),
  m(
    'jonas',
    `We’re __go__ for a 10% rollout after analytics clears.`,
    '8:44 AM',
    'Today',
  ),
  m(
    'noah',
    `Runbook got a soft rollback stub. See \`runbooks\`.`,
    '9:02 AM',
    'Today',
  ),
  m(
    'lea',
    `Invite card line still feels warm — leaving it.`,
    '9:10 AM',
    'Today',
  ),
  m(
    'aria',
    `Holding go/no-go one more hour — watching error budget.`,
    '9:15 AM',
    'Today',
  ),
  m(
    'self',
    `I’ll take the release-notes pass after standup.`,
    '9:20 AM',
    'Today',
  ),
  m(
    'self',
    `Ping me if the bridge needs another pair of eyes.`,
    '9:22 AM',
    'Today',
  ),
  m(
    'sam',
    `Pier lounge open if anyone wants a quick bridge sync.`,
    '9:35 AM',
    'Today',
  ),
  m('rio', `Community thread quiet so far — good quiet.`, '9:48 AM', 'Today'),
  m(
    'aria',
    `Error budget still calm. Soft launch watch is on the calendar.`,
    '10:05 AM',
    'Today',
  ),
  m(
    'jonas',
    `Nice. Keep docks for handoffs — ship talk stays in shipping.`,
    '10:20 AM',
    'Today',
  ),
];

export const GENERAL_NOVA: ChatSeed[] = [
  m(
    'jonas',
    `Last orbit: critique Mon / ship Fri held. Keep the loop honest.`,
    '5:30 PM',
    'Last week',
  ),
  m(
    'mia',
    `Spark backlog got two new half-stars — neither needs polish yet.`,
    '6:00 PM',
    'Last week',
  ),
  m(
    'ken',
    `Theme map Atlas → Harbor → Echo still feels like one journey.`,
    '6:45 PM',
    'Last week',
  ),
  m(
    'lea',
    `Coral wash across constellations still reading soft.`,
    '7:10 PM',
    'Last week',
  ),
  m(
    'noah',
    `Flagged the composer-hint fade experiment locally.`,
    '8:40 AM',
    'Yesterday',
  ),
  m(
    'jonas',
    `Nova morning — week loop is critique Mon, ship Fri.`,
    '9:00 AM',
    'Today',
  ),
  m(
    'mia',
    `Spark from yesterday: what if the composer hint fades after first send?`,
    '9:08 AM',
    'Today',
  ),
  m(
    'lea',
    `Into it. Tint with \`--ink-muted\` only — keep pressure off.`,
    '9:12 AM',
    'Today',
    6,
  ),
  m(
    'ken',
    `Constellation board: Atlas → Harbor → Echo as one soft journey.`,
    '9:25 AM',
    'Today',
  ),
  m(
    'ken',
    `No rigid lines — rearrange dots if gravity shifts.`,
    '9:25 AM',
    'Today',
  ),
  m(
    'noah',
    `Gravity well this week is the **welcome middle card**.`,
    '9:40 AM',
    'Today',
  ),
  m(
    'rio',
    `Community can help name clusters if we leave room in the board.`,
    '9:44 AM',
    'Today',
  ),
  m(
    'self',
    `Logged the spark under sparks so we don’t lose it.`,
    '9:48 AM',
    'Today',
  ),
  m(
    'sam',
    `Acceptance for product: different channels, different mock content.`,
    '9:55 AM',
    'Today',
  ),
  m(
    'jonas',
    `Orbit-sync at 11 if you want to connect the season dots.`,
    '10:05 AM',
    'Today',
  ),
  m('mia', `I’ll bring the middle-card frame to orbit.`, '10:12 AM', 'Today'),
  m(
    'aria',
    `Ops can support a soft product rollout if blast radius stays small.`,
    '10:30 AM',
    'Today',
  ),
  m('self', `Happy to keep orbit updated as things land.`, '10:40 AM', 'Today'),
];

export const GENERAL_DRIFT: ChatSeed[] = [
  m(
    'lea',
    `Sketchbook page from Sunday: squircle vs radius — still floating.`,
    '4:00 PM',
    'Last week',
  ),
  m(
    'mia',
    `Middle card sketch felt like a soft landing. Leaving it pinned.`,
    '4:30 PM',
    'Last week',
  ),
  m(
    'noah',
    `Sticky-topics dissolve idea parked in floats — no landing date.`,
    '5:10 PM',
    'Last week',
  ),
  m(
    'rio',
    `Sky was clear all weekend. Soft check-ins only.`,
    '6:00 PM',
    'Last week',
  ),
  m(
    'ken',
    `Legend pass moved to quiet — headphones weather.`,
    '8:10 AM',
    'Yesterday',
  ),
  m('lea', `Soft check-in — sky feels clear. No storms.`, '8:40 AM', 'Today'),
  m(
    'rio',
    `Same. Might float a daydream about quieter empty states later.`,
    '8:48 AM',
    'Today',
  ),
  m(
    'mia',
    `Sketch thought: middle card welcome felt like a soft landing.`,
    '9:05 AM',
    'Today',
  ),
  m(
    'mia',
    `Quieter # tile, less chrome — trying it in sketchbook.`,
    '9:05 AM',
    'Today',
  ),
  m(
    'noah',
    `Idea floating: sticky topics that ~~dissolve~~ after a week.`,
    '9:20 AM',
    'Today',
  ),
  m(
    'jonas',
    `Could pair dissolves with beacons so signals expire soft.`,
    '9:21 AM',
    'Today',
    9,
  ),
  m(
    'ken',
    `Heads down on map legend in quiet — back in an hour.`,
    '9:22 AM',
    'Today',
  ),
  m(
    'self',
    `Holding lightly. Soft-focus is open if anyone wants company.`,
    '9:30 AM',
    'Today',
  ),
  m('lea', `==No rush.== Headphones on.`, '9:35 AM', 'Today'),
  m(
    'rio',
    `Breeze-lounge later if anyone wants agenda-free air.`,
    '10:00 AM',
    'Today',
  ),
  m(
    'sam',
    `I won’t ping quiet — dropping a note here instead.`,
    '10:15 AM',
    'Today',
  ),
  m(
    'self',
    `Ship the middle card when it feels ready. Radius can wait.`,
    '10:40 AM',
    'Today',
  ),
];

export const TRAILHEADS: ChatSeed[] = [
  m(
    'ken',
    `Rough map of the onboarding path — three forks, one soft landing.`,
    '11:02 AM',
    'Last week',
  ),
  m(
    'lea',
    `Love the forks. Can we label the “skip for now” path quieter?`,
    '11:18 AM',
    'Last week',
  ),
  m(
    'jonas',
    `Draft brief is in the doc. Not precious — poke holes.`,
    '2:40 PM',
    'Last week',
  ),
  m(
    'mia',
    `Empty-state sketch v1 — too much chrome. Softening.`,
    '4:10 PM',
    'Last week',
  ),
  m(
    'noah',
    `Flagged \`empty-state-soft\` locally. Copy still lorem.`,
    '5:00 PM',
    'Last week',
  ),
  m(
    'ken',
    `Fork C now points at the ridge landing instead of the cliff.`,
    '10:20 AM',
    'Yesterday',
  ),
  m(
    'rio',
    `Wayfinding note for community: “you can skip, we’ll remember.”`,
    '1:05 PM',
    'Yesterday',
  ),
  m('mia', `Sketched a softer empty state for first-run.`, '8:51 AM', 'Today'),
  m(
    'mia',
    `Using the same coral wash as general so it feels related.`,
    '8:51 AM',
    'Today',
  ),
  m(
    'noah',
    `I can stub the empty-state copy behind a flag this afternoon.`,
    '9:05 AM',
    'Today',
    7,
  ),
  m(
    'jonas',
    `Brief updated — skip path is a secondary action, not a trap.`,
    '9:40 AM',
    'Today',
  ),
  m(
    'self',
    `Question for critique: does the soft landing need a map preview?`,
    '10:10 AM',
    'Today',
  ),
  m(
    'lea',
    `@you love the circle cut-in. Shipping the avatar stack tonight.`,
    '10:22 AM',
    'Today',
    11,
  ),
  m(
    'ken',
    `I’ll add a ghost legend to the preview frame.`,
    '10:45 AM',
    'Today',
  ),
  m(
    'sam',
    `Happy to wire the flag if Noah’s busy on tokens.`,
    '11:05 AM',
    'Today',
  ),
];

export const PEAKS: ChatSeed[] = [
  m(
    'jonas',
    `Summit bet for Q1: one composition, not a dashboard.`,
    '10:00 AM',
    'Last week',
  ),
  m(
    'sam',
    `Agree. If we ship three competing heroes we’re sunk.`,
    '10:12 AM',
    'Last week',
  ),
  m(
    'mia',
    `I’ll bring a single hero frame to critique — brand first.`,
    '4:22 PM',
    'Last week',
  ),
  m(
    'lea',
    `Brand-first test: remove the nav — does it still feel like Atlas?`,
    '5:00 PM',
    'Last week',
  ),
  m(
    'ken',
    `Peak scope shouldn’t swallow cartography chores.`,
    '11:30 AM',
    'Yesterday',
  ),
  m(
    'aria',
    `Ops can support a soft rollout if we keep the blast radius small.`,
    '9:40 AM',
    'Today',
  ),
  m('self', `Pinned the decision log under resources.`, '10:01 AM', 'Today'),
  m(
    'jonas',
    `Decision stands. No side quests into multi-hero land.`,
    '10:15 AM',
    'Today',
  ),
  m(
    'mia',
    `Hero frame in Figma — coral wash, mark breathing, one CTA.`,
    '10:40 AM',
    'Today',
  ),
  m(
    'noah',
    `I can scaffold the composition shell without the old dashboard widgets.`,
    '11:05 AM',
    'Today',
  ),
  m(
    'rio',
    `Community reading of the bet: clear and kind. Nice.`,
    '11:30 AM',
    'Today',
  ),
  m(
    'sam',
    `Soft rollout checklist drafted — 5% → 10% → watch.`,
    '12:05 PM',
    'Today',
  ),
];

export const CARTOGRAPHY: ChatSeed[] = [
  m(
    'ken',
    `Updated the flow: rail → panel → stage. No side quests.`,
    '3:15 PM',
    'Last week',
  ),
  m(
    'noah',
    `Does voice side-chat sit outside that, or nested under stage?`,
    '3:21 PM',
    'Last week',
  ),
  m(
    'ken',
    `Nested under stage — same composition, different pane.`,
    '3:24 PM',
    'Last week',
    1,
  ),
  m(
    'lea',
    `Connection lines were too thin — thickening pass queued.`,
    '5:40 PM',
    'Last week',
  ),
  m(
    'mia',
    `@you banner crop looks right in light mode — can you peek?`,
    '11:10 AM',
    'Yesterday',
  ),
  m(
    'ken',
    `Stage chrome. Don’t draw it as a separate continent.`,
    '11:22 AM',
    'Yesterday',
    4,
  ),
  m(
    'jonas',
    `Good. Keeps the product map readable in one glance.`,
    '11:40 AM',
    'Yesterday',
  ),
  m(
    'lea',
    `Dropping a board with the connection lines thickened.`,
    '11:44 AM',
    'Today',
  ),
  m(
    'noah',
    `Side-chat width token added — \`--stage-side\`.`,
    '12:10 PM',
    'Today',
  ),
  m(
    'self',
    `Legend labels feel clearer with the thicker lines.`,
    '12:30 PM',
    'Today',
  ),
  m(
    'rio',
    `Can we export a tiny PNG of the map for the home guide?`,
    '1:05 PM',
    'Today',
  ),
  m(
    'ken',
    `Yes — I’ll crop a clean frame after lunch.`,
    '1:12 PM',
    'Today',
    10,
  ),
];

export const RESOURCES: ChatSeed[] = [
  m(
    'noah',
    `Theme tokens are live: \`--ink\`, \`--surface\`, \`--accent\`, the lot.`,
    '1:10 PM',
    'Last week',
  ),
  m(
    'lea',
    `Bookmarking the Inter variable files here so nobody digs again.`,
    '1:14 PM',
    'Last week',
  ),
  m(
    'mia',
    `Event banner crops are in \`/public/event-*.jpg\`.`,
    '5:02 PM',
    'Last week',
  ),
  m(
    'sam',
    `Changelog snippet template dropped in the shared kit.`,
    '6:20 PM',
    'Last week',
  ),
  m(
    'ken',
    `Map legend SVG parked next to the flow board export.`,
    '10:00 AM',
    'Yesterday',
  ),
  m(
    'rio',
    `Community kit PDF is updated — soft voice guidelines included.`,
    '9:33 AM',
    'Today',
  ),
  m(
    'sam',
    `Changelog snippet template is in the runbook folder too.`,
    '9:48 AM',
    'Today',
  ),
  m(
    'jonas',
    `Pinning the Q1 decision log from peaks here for discovery.`,
    '10:05 AM',
    'Today',
  ),
  m(
    'noah',
    `Added \`--stage-side\` and \`--ch-surface\` to the token dump.`,
    '10:30 AM',
    'Today',
  ),
  m(
    'self',
    `Grabbing the banner crops for the events view polish.`,
    '10:50 AM',
    'Today',
  ),
  m(
    'lea',
    `Type pairing sheet (slate + coral) attached as a quiet PDF.`,
    '11:20 AM',
    'Today',
  ),
  m(
    'aria',
    `Ops one-pager for soft rollouts is in the kit now.`,
    '11:45 AM',
    'Today',
  ),
];

export const DOCKS: ChatSeed[] = [
  m(
    'aria',
    `Friday handoff archived — two ships cleared, one waiting on copy.`,
    '5:30 PM',
    'Last week',
  ),
  m('sam', `Pier was quiet over the weekend. Good.`, '9:00 AM', 'Yesterday'),
  m(
    'rio',
    `Beacon schedule posted on the whiteboard by the docks.`,
    '2:15 PM',
    'Yesterday',
  ),
  m(
    'aria',
    `Morning handoff: Harbor’s quiet. Two ships waiting on review.`,
    '8:02 AM',
    'Today',
  ),
  m(
    'sam',
    `I’ll take the release-notes pass after standup.`,
    '8:11 AM',
    'Today',
  ),
  m(
    'jonas',
    `Beacon for the soft launch went out — low volume on purpose.`,
    '8:30 AM',
    'Today',
  ),
  m(
    'noah',
    `@you voice gate feels better at 40% — keep that level?`,
    '9:15 AM',
    'Today',
  ),
  m('lea', `Who’s on deck for the docs catch-up?`, '9:30 AM', 'Today'),
  m(
    'sam',
    `Me — pairing with Aria after analytics clears.`,
    '9:34 AM',
    'Today',
    7,
  ),
  m('self', `I can cover the afternoon handoff if needed.`, '9:50 AM', 'Today'),
  m(
    'rio',
    `Community volunteer for the writing lab — put me on the board.`,
    '10:10 AM',
    'Today',
  ),
  m('aria', `Board updated. Calm seas for now.`, '10:25 AM', 'Today'),
];

export const SHIPPING: ChatSeed[] = [
  m(
    'sam',
    `v0.1.0 soft cut is green. Docs lagging by one commit.`,
    '4:05 PM',
    'Last week',
  ),
  m(
    'aria',
    `Holding the go/no-go for another hour — waiting on analytics.`,
    '4:20 PM',
    'Last week',
  ),
  m(
    'jonas',
    `We’re go. Soft rollout at 10%. Watch afterglow for noise.`,
    '5:01 PM',
    'Last week',
  ),
  m(
    'noah',
    `Rollback path tested in staging — soft and boring, as it should be.`,
    '6:10 PM',
    'Last week',
  ),
  m(
    'rio',
    `Community thread stayed quiet through the cut. Good quiet.`,
    '8:00 AM',
    'Yesterday',
  ),
  m(
    'sam',
    `Docs catch-up PR is up — one commit, as promised.`,
    '9:20 AM',
    'Yesterday',
  ),
  m('aria', `Error budget still calm this morning.`, '8:40 AM', 'Today'),
  m('jonas', `Next cut: 25% if noon stays boring.`, '9:05 AM', 'Today'),
  m('sam', `Dash looks flat. I’m comfortable with 25%.`, '9:12 AM', 'Today', 7),
  m(
    'self',
    `Release notes draft in the thread — poke spelling.`,
    '9:30 AM',
    'Today',
  ),
  m(
    'rio',
    `I’ll soft-amplify the notes after the 25% step.`,
    '9:45 AM',
    'Today',
  ),
  m(
    'lea',
    `Invite card still matches the cut messaging. Leaving it.`,
    '10:05 AM',
    'Today',
  ),
  m(
    'aria',
    `Go for 25%. Watching together in bridge-sync optional.`,
    '10:20 AM',
    'Today',
  ),
];

export const BEACONS: ChatSeed[] = [
  m(
    'rio',
    `Signal: soft launch post went out at low volume. No spikes yet.`,
    '3:10 PM',
    'Last week',
  ),
  m(
    'jonas',
    `Amplify the invite card if engagement stays quiet past noon.`,
    '3:22 PM',
    'Last week',
  ),
  m(
    'aria',
    `Ops is watching the beacon queue — nothing spicy.`,
    '4:01 PM',
    'Last week',
  ),
  m(
    'lea',
    `Copy pass on the invite — warmer verbs, shorter line.`,
    '5:20 PM',
    'Last week',
  ),
  m(
    'sam',
    `Analytics ping: open rate soft, replies warmer than usual.`,
    '9:18 AM',
    'Today',
  ),
  m(
    'self',
    `Writing lab is on the calendar if we want a live edit pass.`,
    '9:40 AM',
    'Today',
  ),
  m(
    'rio',
    `@you brunch still on? bringing the soft rail tokens either way`,
    '9:55 AM',
    'Today',
  ),
  m(
    'jonas',
    `Keep amp behind a human yes. No auto-boost.`,
    '10:10 AM',
    'Today',
  ),
  m(
    'noah',
    `Beacon expiry idea from floats could live here later.`,
    '10:30 AM',
    'Today',
  ),
  m(
    'mia',
    `Visual for the lab: soft paper texture, no sirens.`,
    '10:50 AM',
    'Today',
  ),
  m('aria', `Queue still clean. Nice.`, '11:15 AM', 'Today'),
];

export const RUNBOOKS: ChatSeed[] = [
  m(
    'aria',
    `Updated the go/no-go checklist — added a soft rollback note.`,
    '11:05 AM',
    'Last week',
  ),
  m(
    'noah',
    `Incident template now has a “calm first message” stub.`,
    '11:20 AM',
    'Last week',
  ),
  m(
    'sam',
    `Pinned the ship-day runbook under docks so Harbor can find it.`,
    '2:44 PM',
    'Last week',
  ),
  m(
    'rio',
    `Community tone one-liner candidates in the doc comments.`,
    '4:00 PM',
    'Last week',
  ),
  m(
    'jonas',
    `Can we add a one-liner for community tone? Rio’s wording was good.`,
    '10:12 AM',
    'Today',
  ),
  m(
    'rio',
    `“Keep the room soft — facts first, no drama.” Happy to paste it in.`,
    '10:18 AM',
    'Today',
    4,
  ),
  m(
    'aria',
    `Pasted. Also linked the soft-launch watch checklist.`,
    '10:25 AM',
    'Today',
  ),
  m('self', `Reading through — rollback stub is clear.`, '10:40 AM', 'Today'),
  m(
    'noah',
    `Added a “who to ping” table with soft hours.`,
    '11:05 AM',
    'Today',
  ),
  m(
    'sam',
    `Ship-day runbook now references the 10% → 25% ladder.`,
    '11:30 AM',
    'Today',
  ),
  m(
    'lea',
    `Design incident note: don’t hot-swap heroes mid-rollout.`,
    '11:50 AM',
    'Today',
  ),
];

export const ORBIT: ChatSeed[] = [
  m(
    'jonas',
    `Week loop: critique Mon, ship Fri, soft review next Mon.`,
    '9:30 AM',
    'Last week',
  ),
  m(
    'mia',
    `Pulling design into the Fri demo so we don’t scramble.`,
    '9:41 AM',
    'Last week',
  ),
  m(
    'ken',
    `Cartography review slotted for Thursday — legends only.`,
    '10:05 AM',
    'Last week',
  ),
  m(
    'sam',
    `Eng capacity looks fine for the welcome-card gravity well.`,
    '2:20 PM',
    'Last week',
  ),
  m(
    'noah',
    `Gravity well this week is the welcome card polish.`,
    '8:55 AM',
    'Today',
  ),
  m('self', `I’ll keep orbit updated as things land.`, '9:02 AM', 'Today'),
  m(
    'lea',
    `Design review moved to Wed so critique hour stays soft.`,
    '9:20 AM',
    'Today',
  ),
  m(
    'jonas',
    `Locked. Orbit-sync still at 11 for season dots.`,
    '9:35 AM',
    'Today',
  ),
  m(
    'rio',
    `I’ll bring naming prompts for constellation clusters.`,
    '9:50 AM',
    'Today',
  ),
  m(
    'mia',
    `Middle-card frame will be on the table at 11.`,
    '10:05 AM',
    'Today',
  ),
  m(
    'aria',
    `Ops note: soft product launch window still open mid-Feb.`,
    '10:25 AM',
    'Today',
  ),
];

export const SPARKS: ChatSeed[] = [
  m(
    'mia',
    `Tiny experiment: what if the composer hint fades after first send?`,
    '2:10 PM',
    'Last week',
  ),
  m(
    'lea',
    `Into it. Could also tint the hint with \`--ink-muted\` only.`,
    '2:14 PM',
    'Last week',
  ),
  m(
    'noah',
    `I can prototype that behind a local flag tonight.`,
    '2:22 PM',
    'Last week',
  ),
  m(
    'jonas',
    `Spark accepted — no need for a full bet yet.`,
    '3:00 PM',
    'Last week',
  ),
  m(
    'ken',
    `Half-star: ghost legend on trailheads preview?`,
    '4:40 PM',
    'Last week',
  ),
  m(
    'self',
    `Logged Ken’s ghost legend under trailheads too.`,
    '11:03 AM',
    'Today',
  ),
  m(
    'mia',
    `Composer fade is up on my branch — soft 400ms.`,
    '11:20 AM',
    'Today',
  ),
  m(
    'noah',
    `Flag name: \`spark-composer-fade\`. Default off.`,
    '11:25 AM',
    'Today',
    6,
  ),
  m('rio', `Community spark: day labels as softer pills?`, '11:40 AM', 'Today'),
  m(
    'lea',
    `That’s the clouds daydream — keeping both threads linked.`,
    '11:48 AM',
    'Today',
  ),
  m(
    'sam',
    `I can A/B the fade if we want numbers later. Not blocking.`,
    '12:10 PM',
    'Today',
  ),
];

export const CONSTELLATIONS: ChatSeed[] = [
  m(
    'ken',
    `Theme map: Atlas → Harbor → Echo as one soft journey.`,
    '1:15 PM',
    'Last week',
  ),
  m(
    'lea',
    `Visual thread feels right if we keep the coral wash across servers.`,
    '1:28 PM',
    'Last week',
  ),
  m(
    'jonas',
    `Roadmap dots for Q1 are in the board. Connect lightly — no rigid lines.`,
    '4:50 PM',
    'Last week',
  ),
  m(
    'mia',
    `Constellation planning event is on the calendar for June.`,
    '10:40 AM',
    'Today',
  ),
  m(
    'rio',
    `Community can help name the clusters if we leave room.`,
    '10:52 AM',
    'Today',
  ),
  m(
    'noah',
    `Exporting a readable PNG of the theme map for home.`,
    '11:10 AM',
    'Today',
  ),
  m(
    'self',
    `Naming prompt ideas: ridge, pier, comet, breeze, beat.`,
    '11:30 AM',
    'Today',
  ),
  m(
    'jonas',
    `Nice list. Don’t force a name before the shape settles.`,
    '11:40 AM',
    'Today',
    6,
  ),
  m(
    'lea',
    `Coral wash sample attached — same across Atlas/Harbor/Echo.`,
    '12:00 PM',
    'Today',
  ),
  m(
    'ken',
    `I’ll loosen two dots that felt too rigid on the Q1 board.`,
    '12:20 PM',
    'Today',
  ),
];

export const PRODUCT: ChatSeed[] = [
  m(
    'jonas',
    `Spec draft: channel start as a middle card, not a left-aligned tile.`,
    '2:00 PM',
    'Last week',
  ),
  m(
    'sam',
    `Acceptance: different channels, different mock content. No copy-paste feel.`,
    '2:12 PM',
    'Last week',
  ),
  m(
    'mia',
    `Soft launch criteria: one composition, brand first, no hero clutter.`,
    '3:05 PM',
    'Last week',
  ),
  m(
    'lea',
    `Brand test written into the spec — remove nav, still Atlas?`,
    '3:40 PM',
    'Last week',
  ),
  m(
    'noah',
    `Engineering can ship the card chrome today — tokens already there.`,
    '9:10 AM',
    'Today',
  ),
  m(
    'self',
    `Marking the bet as active. Watch afterglow after Friday.`,
    '9:25 AM',
    'Today',
  ),
  m(
    'aria',
    `Blast radius plan attached — 5% friends → 10% → wider.`,
    '9:50 AM',
    'Today',
  ),
  m(
    'jonas',
    `Spec frozen enough to build. Poke only if composition drifts.`,
    '10:15 AM',
    'Today',
  ),
  m(
    'mia',
    `Middle-card mock linked. Hash tile on the left.`,
    '10:35 AM',
    'Today',
  ),
  m(
    'sam',
    `I’ll add per-server seed checks to the acceptance list.`,
    '10:55 AM',
    'Today',
  ),
  m(
    'rio',
    `@you empty state copy pass? The quieter one feels right.`,
    '11:20 AM',
    'Today',
  ),
];

export const CLOUDS: ChatSeed[] = [
  m(
    'lea',
    `Weekend sky: clear. No storms worth naming.`,
    '11:00 AM',
    'Last week',
  ),
  m(
    'rio',
    `Floated a daydream about quieter empty states — still soft.`,
    '3:30 PM',
    'Last week',
  ),
  m(
    'mia',
    `Day-label pills daydream parked here so quiet stays quiet.`,
    '5:00 PM',
    'Last week',
  ),
  m(
    'lea',
    `Soft check-in: sky feels clear today. No storms.`,
    '8:40 AM',
    'Today',
  ),
  m(
    'rio',
    `Same. Might float a daydream about quieter empty states later.`,
    '8:48 AM',
    'Today',
  ),
  m(
    'mia',
    `Cloud thought: what if day labels were softer pills?`,
    '9:05 AM',
    'Today',
  ),
  m('self', `Holding that lightly — no rush.`, '9:12 AM', 'Today'),
  m(
    'noah',
    `I like pills if they stay quieter than messages.`,
    '9:30 AM',
    'Today',
  ),
  m('jonas', `No product pressure from me. Dream on.`, '9:45 AM', 'Today'),
  m(
    'ken',
    `Passing through — legend work lives in quiet today.`,
    '10:05 AM',
    'Today',
  ),
  m('lea', `Breezy. That’s all.`, '10:20 AM', 'Today'),
];

export const QUIET: ChatSeed[] = [
  m(
    'ken',
    `Heads down on the map legend. Back in an hour.`,
    '9:00 AM',
    'Last week',
  ),
  m('lea', `Type pairing pass. Headphones on.`, '9:04 AM', 'Last week'),
  m('noah', `Token dump cleanup — mute presence.`, '10:30 AM', 'Last week'),
  m(
    'self',
    `Quiet focus block is on the calendar if anyone wants company.`,
    '9:20 AM',
    'Yesterday',
  ),
  m('ken', `Legend pass continues. No pings please.`, '9:00 AM', 'Today'),
  m(
    'lea',
    `Same — type pairing. Soft-focus voice if you need company without chat.`,
    '9:04 AM',
    'Today',
  ),
  m('mia', `Sketching without commentary. 🎧`, '9:15 AM', 'Today'),
  m('self', `In the calendar block. Cameras off.`, '9:20 AM', 'Today'),
  m('rio', `Won’t chat — just marking presence.`, '9:25 AM', 'Today'),
  m('sam', `Shipping docs in silence. Out at 10:30.`, '9:40 AM', 'Today'),
];

export const FLOATS: ChatSeed[] = [
  m(
    'noah',
    `Idea floating: sticky topics that dissolve after a week.`,
    '5:10 PM',
    'Last week',
  ),
  m(
    'jonas',
    `Nice. Could pair with beacons so signals expire soft.`,
    '5:18 PM',
    'Last week',
  ),
  m(
    'lea',
    `I’m sketching a quiet dissolve animation — no bounce.`,
    '6:02 PM',
    'Last week',
  ),
  m(
    'mia',
    `Dissolve should feel like fog, not a delete.`,
    '6:20 PM',
    'Last week',
  ),
  m(
    'rio',
    `Naming: “soft expiry” vs “dissolve” — either works.`,
    '11:00 AM',
    'Yesterday',
  ),
  m(
    'self',
    `Park it here until it wants to land in product.`,
    '10:30 AM',
    'Today',
  ),
  m('noah', `Still floating. No landing date.`, '10:45 AM', 'Today'),
  m(
    'ken',
    `Could ghost-legend use the same dissolve language?`,
    '11:05 AM',
    'Today',
  ),
  m(
    'lea',
    `Maybe — keep the motion shared, copy different.`,
    '11:12 AM',
    'Today',
    7,
  ),
  m('sam', `Not building yet. Just watching the float.`, '11:30 AM', 'Today'),
  m(
    'jonas',
    `When it lands, start in sparks or product — not both.`,
    '11:50 AM',
    'Today',
  ),
];

export const SKETCHBOOK: ChatSeed[] = [
  m(
    'lea',
    `Loose page: squircle vs radius on the welcome tile.`,
    '6:20 PM',
    'Last week',
  ),
  m(
    'mia',
    `I like the middle card more — feels like a soft landing.`,
    '6:28 PM',
    'Last week',
  ),
  m(
    'mia',
    `Also trying a quieter # tile, less chrome.`,
    '6:28 PM',
    'Last week',
  ),
  m(
    'jonas',
    `Middle card reads better in the composition test.`,
    '7:00 PM',
    'Last week',
  ),
  m(
    'noah',
    `Chrome reduction is free with current tokens.`,
    '10:00 AM',
    'Yesterday',
  ),
  m(
    'self',
    `Ship the middle card. We can tune radius later.`,
    '10:15 AM',
    'Today',
  ),
  m(
    'lea',
    `Hash-on-the-left layout sketched — posting PNG.`,
    '10:40 AM',
    'Today',
  ),
  m(
    'mia',
    `PNG looks right. Title without a second #.`,
    '10:45 AM',
    'Today',
    6,
  ),
  m(
    'rio',
    `Soft landing copy options in the thread below.`,
    '11:05 AM',
    'Today',
  ),
  m(
    'sam',
    `No objections from eng — ship when design nods.`,
    '11:20 AM',
    'Today',
  ),
  m(
    'ken',
    `Nod from maps. It doesn’t fight the flow diagram.`,
    '11:35 AM',
    'Today',
  ),
];

export const RHYTHM: ChatSeed[] = [
  m(
    'aria',
    `Week beat: soft Mon, critique midweek, ship Friday.`,
    '8:20 AM',
    'Last week',
  ),
  m(
    'jonas',
    `Energy looks good — nobody’s sprinting into walls.`,
    '8:33 AM',
    'Last week',
  ),
  m(
    'mia',
    `Design cadence synced with ship club. Feels right.`,
    '11:10 AM',
    'Last week',
  ),
  m(
    'rio',
    `Community matched the beat — quieter mornings.`,
    '2:00 PM',
    'Last week',
  ),
  m(
    'sam',
    `Pulse check: error budget calm, release train on time.`,
    '9:00 AM',
    'Today',
  ),
  m(
    'rio',
    `Community rhythm matches — quiet mornings, warmer afternoons.`,
    '9:14 AM',
    'Today',
  ),
  m(
    'aria',
    `Tightening ship-club timers after last week’s overrun.`,
    '9:30 AM',
    'Today',
  ),
  m(
    'jonas',
    `Beat still soft Mon → midweek critique → Friday stage.`,
    '9:45 AM',
    'Today',
  ),
  m('self', `I’ll keep the stage timer honest today.`, '10:00 AM', 'Today'),
  m(
    'lea',
    `Afterglow cadence: same day notes, next-day polish.`,
    '10:20 AM',
    'Today',
  ),
  m(
    'noah',
    `Eng rhythm ok with the welcome-card gravity well.`,
    '10:40 AM',
    'Today',
  ),
];

export const LAUNCHES: ChatSeed[] = [
  m(
    'aria',
    `T-minus checklist: copy ✓ assets ✓ soft banner ✓`,
    '7:45 AM',
    'Last week',
  ),
  m(
    'sam',
    `Dash rehearsal went fine — flat lines on purpose.`,
    '8:30 AM',
    'Last week',
  ),
  m(
    'jonas',
    `Need one more line for the invite card — short and warm.`,
    '8:01 AM',
    'Yesterday',
  ),
  m(
    'mia',
    `Draft: “Maps, peaks, and big ideas — come soft.”`,
    '8:08 AM',
    'Yesterday',
    2,
  ),
  m('rio', `Stage is reserved for the 11am demo.`, '8:42 AM', 'Yesterday'),
  m('aria', `Checklist green again this morning.`, '7:50 AM', 'Today'),
  m(
    'sam',
    `Analytics dash is live. Watching error budget.`,
    '8:30 AM',
    'Today',
  ),
  m('noah', `Side-chat demo clip exported — 2m40s.`, '8:50 AM', 'Today'),
  m('self', `Timer script printed. Claps loaded.`, '9:05 AM', 'Today'),
  m('jonas', `Invite line locked. Ship the card.`, '9:20 AM', 'Today'),
  m('lea', `Banner crop final — no wash overlay.`, '9:35 AM', 'Today'),
  m(
    'aria',
    `Launch-sync opens at 10 for countdown energy.`,
    '9:50 AM',
    'Today',
  ),
];

export const AFTERGLOW: ChatSeed[] = [
  m(
    'sam',
    `Soft rollout settled. No spikes in the first hour.`,
    '11:45 AM',
    'Last week',
  ),
  m(
    'rio',
    `Cheers from the community thread — short and warm.`,
    '12:02 PM',
    'Last week',
  ),
  m(
    'mia',
    `Hero held up. One crop tweak queued for next pass.`,
    '12:20 PM',
    'Last week',
  ),
  m(
    'jonas',
    `Retro note: middle card welcome landed better than the tile.`,
    '4:15 PM',
    'Last week',
  ),
  m('aria', `Ops quiet. That’s the win.`, '5:00 PM', 'Last week'),
  m(
    'self',
    `Logging wins under stage for the Friday demo.`,
    '9:35 AM',
    'Today',
  ),
  m('sam', `25% step also calm. Noting it here.`, '10:10 AM', 'Today'),
  m('rio', `Amplified the calm update — no fireworks.`, '10:25 AM', 'Today'),
  m(
    'lea',
    `Crop tweak shipped. Afterglow complete for visuals.`,
    '10:50 AM',
    'Today',
  ),
  m(
    'noah',
    `No error-budget drama. Closing my afterglow tab.`,
    '11:15 AM',
    'Today',
  ),
  m('jonas', `Good week. Soft review Monday.`, '11:40 AM', 'Today'),
];

export const STAGE: ChatSeed[] = [
  m(
    'aria',
    `Stage reserved 11–11:30 for ship club demos.`,
    '7:50 AM',
    'Last week',
  ),
  m(
    'jonas',
    `Order last week ran long — timer is non-negotiable now.`,
    '12:40 PM',
    'Last week',
  ),
  m(
    'mia',
    `I’ll show the welcome middle card + event banners.`,
    '8:05 AM',
    'Today',
  ),
  m(
    'noah',
    `I can do a 3-minute on voice side-chat if there’s room.`,
    '8:12 AM',
    'Today',
  ),
  m(
    'jonas',
    `Order: Mia → Noah → soft Q&A. Keep it light.`,
    '8:20 AM',
    'Today',
  ),
  m('self', `I’ll run the timer and clap politely.`, '8:22 AM', 'Today'),
  m('rio', `Recording off unless someone asks. Soft room.`, '8:35 AM', 'Today'),
  m(
    'sam',
    `I’ll sit near the dash in case numbers get spicy.`,
    '8:50 AM',
    'Today',
  ),
  m('lea', `Clicker + backup PDF on the podium table.`, '9:05 AM', 'Today'),
  m('aria', `Doors at 10:55. Breath, then begin.`, '9:20 AM', 'Today'),
  m('mia', `Rehearsed once — card → banners → handoff.`, '9:40 AM', 'Today'),
  m('self', `Timer zeroed. See you on stage.`, '10:00 AM', 'Today'),
];

export const FALLBACK: ChatSeed[] = [
  m(
    'rio',
    `Channel’s open — drop whatever feels useful.`,
    '12:10 PM',
    'Yesterday',
  ),
  m('jonas', `I’ll seed a short note after lunch.`, '12:22 PM', 'Yesterday'),
  m('mia', `Soft presence here if anyone needs eyes.`, '3:40 PM', 'Yesterday'),
  m(
    'noah',
    `Tokens and kits are in resources if you’re lost.`,
    '4:10 PM',
    'Yesterday',
  ),
  m('self', `Sounds good. Keeping the thread soft.`, '9:50 AM', 'Today'),
  m('lea', `Passing through with a quiet hello.`, '10:15 AM', 'Today'),
  m('sam', `Same — no agenda.`, '10:40 AM', 'Today'),
];

export const VOICE_SIDE_ATLAS: ChatSeed[] = [
  m('jonas', `Summit check — can everyone hear ok?`, '4:01 PM', 'Today'),
  m(
    'mia',
    `Loud and clear — sharing the trailheads board.`,
    '4:02 PM',
    'Today',
  ),
  m('ken', `Legend layer is on the second frame.`, '4:03 PM', 'Today'),
  m('lea', `Thick lines came through. Nice.`, '4:03 PM', 'Today'),
  m('noah', `Soft sync only — no recording on my side.`, '4:04 PM', 'Today'),
  m('self', `In. Mute me if I rustle papers.`, '4:04 PM', 'Today'),
  m(
    'rio',
    `Community note: critique hour vibes, keep it kind.`,
    '4:05 PM',
    'Today',
  ),
  m('sam', `Watching quietly unless the map needs a flag.`, '4:06 PM', 'Today'),
  m('jonas', `Fork C next — Ken, walk us through.`, '4:07 PM', 'Today'),
  m(
    'ken',
    `Fork C lands on the ridge, not the cliff. Questions welcome.`,
    '4:08 PM',
    'Today',
  ),
];

export const VOICE_SIDE_HARBOR: ChatSeed[] = [
  m(
    'aria',
    `Bridge is live — soft sync only, no recording.`,
    '11:01 AM',
    'Today',
  ),
  m(
    'sam',
    `Watching the 10% rollout graph on my other screen.`,
    '11:02 AM',
    'Today',
  ),
  m('rio', `Community thread is quiet — good quiet.`, '11:03 AM', 'Today'),
  m('self', `Here. Ping if you need a runbook line.`, '11:04 AM', 'Today'),
  m('jonas', `If noon stays flat we step to 25%.`, '11:05 AM', 'Today'),
  m(
    'noah',
    `Rollback stub is one click away. Hoping we don’t need it.`,
    '11:06 AM',
    'Today',
  ),
  m('lea', `Invite card still matches the messaging.`, '11:07 AM', 'Today'),
  m('sam', `Still flat. Breathing easy.`, '11:08 AM', 'Today'),
  m(
    'aria',
    `Thanks everyone — keep tabs open, chat here if spicy.`,
    '11:09 AM',
    'Today',
  ),
];

export const VOICE_SIDE_NOVA: ChatSeed[] = [
  m(
    'jonas',
    `Orbit sync — connecting season dots, keep it light.`,
    '11:00 AM',
    'Today',
  ),
  m('mia', `Pulling the spark list into frame one.`, '11:01 AM', 'Today'),
  m(
    'lea',
    `Coral wash note is in the constellation board.`,
    '11:02 AM',
    'Today',
  ),
  m('self', `Ready when you are.`, '11:03 AM', 'Today'),
  m(
    'ken',
    `Theme map is up — Atlas to Echo as one journey.`,
    '11:04 AM',
    'Today',
  ),
  m(
    'rio',
    `Naming prompts are in the doc if we get stuck.`,
    '11:05 AM',
    'Today',
  ),
  m(
    'noah',
    `Welcome-card gravity well still the week’s pull.`,
    '11:06 AM',
    'Today',
  ),
  m('sam', `Acceptance list updated live as we talk.`, '11:07 AM', 'Today'),
  m('jonas', `Good. Parking two dots that felt rigid.`, '11:08 AM', 'Today'),
  m(
    'mia',
    `I’ll drop the middle-card frame in chat after.`,
    '11:09 AM',
    'Today',
  ),
];

export const VOICE_SIDE_DRIFT: ChatSeed[] = [
  m('lea', `Breeze lounge — no agenda, cameras optional.`, '2:10 PM', 'Today'),
  m('rio', `Sky still clear on my side.`, '2:11 PM', 'Today'),
  m(
    'mia',
    `Floating the middle-card sketch if anyone cares.`,
    '2:12 PM',
    'Today',
  ),
  m('self', `Soft presence. Headphones on.`, '2:13 PM', 'Today'),
  m(
    'noah',
    `Dissolve idea still floating — no pitch, just air.`,
    '2:14 PM',
    'Today',
  ),
  m(
    'ken',
    `Legend work happening silently in another tab.`,
    '2:15 PM',
    'Today',
  ),
  m('lea', `Nice. No need to fill the silence.`, '2:16 PM', 'Today'),
  m('sam', `Passing through with tea.`, '2:18 PM', 'Today'),
  m('rio', `…`, '2:20 PM', 'Today'),
  m(
    'mia',
    `Whenever you’re done looking, hash-on-left felt right.`,
    '2:22 PM',
    'Today',
  ),
];

export const GENERAL_BY_SERVER: Record<string, ChatSeed[]> = {
  s1: GENERAL_ATLAS,
  s2: GENERAL_HARBOR,
  s3: GENERAL_NOVA,
  s4: GENERAL_DRIFT,
};

export const VOICE_SIDE_BY_SERVER: Record<string, ChatSeed[]> = {
  s1: VOICE_SIDE_ATLAS,
  s2: VOICE_SIDE_HARBOR,
  s3: VOICE_SIDE_NOVA,
  s4: VOICE_SIDE_DRIFT,
};

export const BY_NAME: Record<string, ChatSeed[]> = {
  trailheads: TRAILHEADS,
  peaks: PEAKS,
  cartography: CARTOGRAPHY,
  resources: RESOURCES,
  docks: DOCKS,
  shipping: SHIPPING,
  beacons: BEACONS,
  runbooks: RUNBOOKS,
  orbit: ORBIT,
  sparks: SPARKS,
  constellations: CONSTELLATIONS,
  product: PRODUCT,
  clouds: CLOUDS,
  quiet: QUIET,
  floats: FLOATS,
  sketchbook: SKETCHBOOK,
  rhythm: RHYTHM,
  launches: LAUNCHES,
  afterglow: AFTERGLOW,
  stage: STAGE,
};
