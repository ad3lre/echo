# Echo ↔ Echo Modern UI parity map

> Markdown mirror of the Cursor canvas `echo-ui-parity.canvas.tsx`.
> Old: `/home/founder/prod/echo/clients/web` · Modern: `/home/founder/prod/echo-modern`
> 131 checks · Dec 4, 2026 · score excludes dropped + deferred · see [DROPPED_FEATURES.md](./DROPPED_FEATURES.md)

## How to read this

| Status       | Meaning                                 |
| ------------ | --------------------------------------- |
| **Match**    | Present                                 |
| **Partial**  | Thinner / demo                          |
| **Gap**      | Still missing and in backlog            |
| **Deferred** | Explicitly postponed (not current work) |
| **Dropped**  | Will not port                           |
| **Modern+**  | Soft-shell-only                         |

## Summary

| Metric                               | Value   |
| ------------------------------------ | ------- |
| Weighted parity                      | **99%** |
| Match                                | 105     |
| Open gaps                            | 0       |
| Partials                             | 0       |
| Modern+                              | 4       |
| Dropped                              | 22      |
| Deferred                             | 0       |
| Live checks (excl. dropped/deferred) | 109     |

Score formula: `match + 0.5×partial + 0.75×modern-only` over live rows.

### Active backlog mix

- Match: 105
- Partial: 0
- Gap: 0
- Modern+: 4

## Parity score by area

| Area             | Score | Match | Partial | Gap | Modern+ | Dropped | Deferred | Live |
| ---------------- | ----: | ----: | ------: | --: | ------: | ------: | -------: | ---: |
| Paper            |    0% |     0 |       0 |   0 |       0 |       2 |        0 |    0 |
| Events & utility |   83% |     1 |       0 |   0 |       2 |       0 |        0 |    3 |
| Platform         |   95% |     4 |       0 |   0 |       1 |       0 |        0 |    5 |
| Channel panel    |   97% |     7 |       0 |   0 |       1 |       3 |        0 |    8 |
| Shell            |  100% |     9 |       0 |   0 |       0 |       1 |        0 |    9 |
| Server rail      |  100% |     9 |       0 |   0 |       0 |       0 |        0 |    9 |
| Text chat        |  100% |    16 |       0 |   0 |       0 |       0 |        0 |   16 |
| Voice            |  100% |     7 |       0 |   0 |       0 |       3 |        0 |    7 |
| DMs              |  100% |     8 |       0 |   0 |       0 |       0 |        0 |    8 |
| Explore          |  100% |     5 |       0 |   0 |       0 |       0 |        0 |    5 |
| Forums           |  100% |     5 |       0 |   0 |       0 |       0 |        0 |    5 |
| Server settings  |  100% |    10 |       0 |   0 |       0 |       9 |        0 |   10 |
| Channel settings |  100% |     6 |       0 |   0 |       0 |       1 |        0 |    6 |
| User settings    |  100% |    14 |       0 |   0 |       0 |       0 |        0 |   14 |
| Profiles         |  100% |     3 |       0 |   0 |       0 |       1 |        0 |    3 |
| Widgets          |  100% |     1 |       0 |   0 |       0 |       2 |        0 |    1 |

## Highest-priority open work (P0 gaps / partials)

_None — no P0 gaps or partials._

## Open backlog (gaps · partial · modern+)

_4 rows_

| Area             | Feature                             | Status  | Pri | Old                            | Modern                                       | Notes                                           |
| ---------------- | ----------------------------------- | ------- | --- | ------------------------------ | -------------------------------------------- | ----------------------------------------------- |
| Channel panel    | Utility nav (Home / Events / Rules) | Modern+ | P3  | Resources patterns vary        | ServerUtilityNav + soft views                | First-class soft destinations                   |
| Events & utility | Rules soft page                     | Modern+ | P3  | Varies                         | RulesView                                    | —                                               |
| Events & utility | Server Guide Home page              | Modern+ | P3  | Varies / resources             | HomeView soft guide + real channel icons     | Sticky banner/title chrome on panel also modern |
| Platform         | Soft shell design language          | Modern+ | P3  | Harder Discord-adjacent chrome | Soft edges, density tokens, no light shadows | Intentional visual direction                    |

## Match

Chrome and flows present (105).

| Area             | Feature                                                  | Status | Pri | Old                                                      | Modern                                              | Notes                                                                                     |
| ---------------- | -------------------------------------------------------- | ------ | --- | -------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Channel panel    | Categories + channels + collapse                         | Match  | P0  | ChannelPanelList                                         | ChannelCategory + items                             | —                                                                                         |
| Channel panel    | Create channel (text/forum/voice/category)               | Match  | P0  | CreateChannelModal 2-col grid (+ paper/stage flags)      | CreateChannelModal 2×2 + icon picker                | text/forum/voice/category; paper/stage intentionally dropped                              |
| Channel panel    | Unread / mention marks on rows                           | Match  | P0  | Left gutter + bright label                               | ChannelAttentionMarks                               | Modern quieter (Echo soft)                                                                |
| DMs              | 1:1 + group threads                                      | Match  | P0  | Snowflake URLs + group modals                            | DmHome + group modals                               | 1:1 + group threads with create/settings                                                  |
| DMs              | DM hub (messages / friends / notifs)                     | Match  | P0  | DMPanel tabs                                             | DmHomePanel + workspace panes                       | Soft shell redesign                                                                       |
| Explore          | Directory browse + search + tags                         | Match  | P0  | ExploreView + sort modes                                 | Sort: Relevance/Trendy/Members/Recent/Voice         | ExploreView + tags + search + sort modes                                                  |
| Explore          | Featured / recommended chrome                            | Match  | P0  | Directory helpers + welcome-back                         | ExploreView featured hierarchy                      | Single featured hero + compact Also recommended                                           |
| Explore          | More / Other servers overflow                            | Match  | P0  | MoreServersPanel folders/pin/list modes                  | ExtraServersPanel + extraServersPrefs               | Folders + soft pins + pin-to-rail                                                         |
| Forums           | Forum hub grid/list + create                             | Match  | P0  | AppLayoutForumSection list                               | Tag filter + archive toggle                         | ForumHub + tag chips + Active/Archive                                                     |
| Forums           | Split list + post panel                                  | Match  | P0  | List ↔ post thread switch                                | ForumThread split view                              | Discord-like open                                                                         |
| Platform         | Interface density                                        | Match  | P0  | Compact/Comfortable/Spacious                             | density.ts wired through voice/chat/members         | Compact/spacious pass landed Dec 3                                                        |
| Platform         | Seed / demo vs live workspace                            | Match  | P0  | Live Echo backend + realtime                             | Seed + soft liveMode simulation                     | liveModeStore cycles connection/typing over seed; no real backend                         |
| Platform         | Themes (dark/light/amoled/sunny) + OS sync               | Match  | P0  | themeStore                                               | theme.ts + StyleSection                             | —                                                                                         |
| Profiles         | Member popout + expanded modal                           | Match  | P0  | MemberProfilePopout + Expanded                           | ProfileContext popout + Expanded                    | —                                                                                         |
| Server rail      | Ping bubbles (personal/role/broadcast)                   | Match  | P0  | echoAttention + serverPing                               | demoRailAttention                                   | Rail ping UI complete; demo attention data                                                |
| Server rail      | Plain unread activity dot/sliver                         | Match  | P0  | White activity dot                                       | Unread sliver                                       | Visual language close                                                                     |
| Server rail      | Server icons + selection pill                            | Match  | P0  | ServerRailServerIcons                                    | LeftRail pills + palette color                      | Modern adds dominant-color pill                                                           |
| Server settings  | Modal shell + grouped nav + autosave                     | Match  | P0  | ServerSettingsModal + dirty bar                          | ServerSettingsModal autosave (except profile)       | Autosave everywhere except profile editor                                                 |
| Server settings  | Overview (identity, vanity, tags, banner)                | Match  | P0  | ServerSettingsOverviewSection                            | OverviewSection soft borderless + icon toggles      | Perm-bit rhythm + toggle icons aligned                                                    |
| Server settings  | Roles (ladder, types, color wheel, permissions, members) | Match  | P0  | ServerSettingsRolesSection                               | RolesSection + Echo RoleColorField wheel            | Color wheel ported (DPR/sheen); preview modal dropped                                     |
| Shell            | 3-column layout (rail / panel / stage)                   | Match  | P0  | AppLayout grid                                           | .shell LeftRail \| panel \| stage                   | Core chrome aligned                                                                       |
| Shell            | Auth / passkeys / session alerts                         | Match  | P0  | InlineAuthPanel, PasskeyHelp, NewAuthSessionAlert        | WelcomeGate passkey ceremony + session flags        | Soft demo passkey + new-device toast; no real WebAuthn                                    |
| Text chat        | Composer + @/# autocomplete                              | Match  | P0  | TipTap + mention/channel/emoji/slash                     | ComposerRichInput + emoji colon suggest             | @ / # / slash / :emoji: suggest                                                           |
| Text chat        | Message list + grouping + welcome                        | Match  | P0  | Virtualized MessageList                                  | MessageList + @tanstack/react-virtual               | Windowed when ≥20 messages; grouping/jump/flash kept                                      |
| Text chat        | Message markdown (GFM + spoilers + underline)            | Match  | P0  | chat/markdown + KaTeX                                    | MessageMarkdown                                     | GFM + spoilers + underline + classic KaTeX/LaTeX ($ $$ \\( \\[ \\begin + latexTextCompat) |
| Text chat        | Reactions + favorites                                    | Match  | P0  | Full voters modal + realtime                             | Reactions + voters modal                            | Toggle + favorites + ReactionVotersModal                                                  |
| Text chat        | Replies / edit / delete / more menu                      | Match  | P0  | Action bar + context menu                                | MessageMoreMenu full local actions                  | Reply/edit/delete/forward/report/pin + quick reacts                                       |
| User settings    | Profile editor                                           | Match  | P0  | SettingsProfile                                          | ProfileSection (manual save)                        | Exception to autosave — explicit save                                                     |
| User settings    | Style (theme / density / rail / accents)                 | Match  | P0  | SettingsAppearance                                       | StyleSection + theme.ts + density.ts                | Themes: Dark/Light/Amoled/Sunny                                                           |
| Voice            | Mute / deafen / disconnect                               | Match  | P0  | Full session                                             | Local toggles → track.enabled + connection bar      | Mute/deafen cut MediaStreamTrack; App retains guild session                               |
| Voice            | Voice as main stage surface                              | Match  | P0  | CallView + LiveKit SFU                                   | VoiceCallView + local getUserMedia (no SFU)         | Local mic/camera/share; remotes stay demo tiles; SFU dropped                              |
| Channel panel    | Custom channel icons                                     | Match  | P1  | Channel icon resolver + picker                           | ChannelGlyph + catalog + emoji keys                 | Strong recent parity                                                                      |
| Channel panel    | Voice occupancy in sidebar                               | Match  | P1  | VoiceOccupancy + drag-move members                       | VoiceChannelItem + moveVoiceOccupant                | Drag-move demo occupants between VCs                                                      |
| Channel settings | Category settings                                        | Match  | P1  | CategorySettingsModal                                    | CategorySettingsModal                               | No Discord sync tabs                                                                      |
| Channel settings | Channel icon picker                                      | Match  | P1  | ChannelIconPickerPopover                                 | ChannelIconPicker                                   | Strong recent parity                                                                      |
| Channel settings | Channel overview + danger                                | Match  | P1  | ChannelSettingsModal                                     | ChannelSettingsModal                                | —                                                                                         |
| Channel settings | Permission overwrites editor                             | Match  | P1  | PermissionOverwriteEditor + Discord sync                 | PermissionOverwriteEditor                           | Overwrite UI complete; Discord sync/webhooks dropped                                      |
| DMs              | DM profile side panel                                    | Match  | P1  | DMProfilePanel                                           | DmPeerProfilePanel                                  | —                                                                                         |
| DMs              | Friends online/all/pending/add                           | Match  | P1  | FriendsView                                              | FriendsPane + DM_DIRECTORY                          | Add-friend demo directory + pending; local only                                           |
| DMs              | Group DM create / settings / overview                    | Match  | P1  | GroupDMCreateModal + Settings + Overview                 | GroupDMCreateModal + Settings                       | Create/settings/overview chrome complete; local store                                     |
| DMs              | Mention notification inbox                               | Match  | P1  | DmNotificationsView + filters                            | DM notifications filter chips                       | All/Mentions/Replies/Roles chips                                                          |
| DMs              | Message requests                                         | Match  | P1  | MessageRequestsView popout                               | Requests pane + promote to DM                       | Local-only                                                                                |
| Events & utility | Server events (RSVP + detail)                            | Match  | P1  | EventDetailModal + carousel                              | EventsView RSVP                                     | Going/Maybe/Not RSVP + local persist                                                      |
| Explore          | Create / add server modal                                | Match  | P1  | AddServerModal                                           | AddServerModal                                      | Create + join tabs; session rail                                                          |
| Explore          | Join / invite landing / vanity                           | Match  | P1  | InviteLandingView + join confirm                         | InviteLandingModal                                  | Invite preview + vanity codes + /invite/:code                                             |
| Forums           | Cover images in cards + OP                               | Match  | P1  | Cover on posts                                           | Clipped covers + OP attachments                     | —                                                                                         |
| Forums           | OP vs replies + lock                                     | Match  | P1  | Post channel + lock/archive                              | ForumThread + ForumHub                              | OP/lock + hub archive filter                                                              |
| Profiles         | Notes + roles + message CTA                              | Match  | P1  | Full social actions                                      | MemberProfilePopout                                 | Notes + roles + DM CTA on profiles                                                        |
| Server rail      | Active voice indicator                                   | Match  | P1  | Yes                                                      | server-voice-tag + demo occupancy                   | —                                                                                         |
| Server rail      | DM incoming avatar cluster                               | Match  | P1  | DmIncomingRailCluster (≤3 + overflow)                    | DmIncomingRailCluster                               | Cluster under logo for unread DMs                                                         |
| Server rail      | Notif level glyphs (@ / − / M)                           | Match  | P1  | Full rail notif prefs                                    | LeftRail M glyph + all_messages                     | @ / − / M from notification level                                                         |
| Server rail      | Self profile popout on rail                              | Match  | P1  | RailProfileBar                                           | SelfProfilePopout                                   | —                                                                                         |
| Server settings  | Access + join applications                               | Match  | P1  | Access + Applications nested                             | AccessSection + questions                           | —                                                                                         |
| Server settings  | Audit Log                                                | Match  | P1  | ServerSettingsAuditLogSection                            | AuditLogSection filters + feed                      | Recent soft-style parity; demo events                                                     |
| Server settings  | Bans list                                                | Match  | P1  | ServerSettingsBansSection                                | BansSection                                         | Seeded bans list UI complete                                                              |
| Server settings  | Members (kick / timeout / ban)                           | Match  | P1  | ServerSettingsMembersSection                             | MembersSection                                      | Members actions UI complete; local demo                                                   |
| Server settings  | Security gates                                           | Match  | P1  | ServerSettingsSecuritySection                            | SecuritySection                                     | Local state                                                                               |
| Shell            | Action rail left / top placement                         | Match  | P1  | SettingsAppearance left\|top                             | railPlacement + shell.is-rail-top                   | Desktop only in both                                                                      |
| Shell            | App toast notifications                                  | Match  | P1  | AppToastShell + quick-reply composer                     | toast/ quick-reply                                  | ToastHost + optional quick-reply                                                          |
| Shell            | Compact / phone / dual / tri shells                      | Match  | P1  | CompactDual/Tri/PhoneTab/GuildSplit + MobileBottomTabBar | shellLayout + PhoneTabBar responsive matrix         | Narrow phone tabs + dual-pane CSS; density still separate                                 |
| Shell            | History API / deep routes                                | Match  | P1  | /channels/@me, /explore, guild + settings=? query        | shell/history.ts                                    | push/replace/popstate under /echo/                                                        |
| Shell            | Realtime connection banner                               | Match  | P1  | RealtimeConnectionBanner                                 | ConnectionBanner                                    | Soft Connected/Reconnecting demo banner                                                   |
| Shell            | Welcome / pre-sign gate                                  | Match  | P1  | Guest + auth entry surfaces                              | WelcomeGate                                         | WelcomeGate soft pre-sign chrome complete                                                 |
| Text chat        | Attachments + embeds + soft media                        | Match  | P1  | Collage, PDF/DOCX viewers, unfurl                        | Soft media + DocumentViewerModal PDF/DOCX           | PDF iframe + DOCX download/open soft modal                                                |
| Text chat        | Emoji / GIF picker                                       | Match  | P1  | EmojiPopout + GifPopout + stickers                       | EmojiPickerPopover + GifPopout                      | Picker + GifPopout; server packs dropped                                                  |
| Text chat        | In-channel search (from/in/has)                          | Match  | P1  | SearchBar + messageSearchCore                            | ChatSearchBar                                       | from:/in:/has:/mentions: chips on demo corpus                                             |
| Text chat        | Message jump / highlight                                 | Match  | P1  | Navigator + jump embeds                                  | MessageJumpEmbeds                                   | Flash highlight + MessageJumpEmbeds                                                       |
| Text chat        | Pins dropdown                                            | Match  | P1  | AppLayoutPinsDropdown                                    | PinsPopover + local pins                            | PinsPopover + pin toggle; demo pin store                                                  |
| Text chat        | Polls                                                    | Match  | P1  | PollCreateModal + PollDisplay + /poll                    | PollCreateModal + PollDisplay + /poll               | Create/display/vote UI complete; demo-local                                               |
| Text chat        | Twemoji + jumbo emoji-only (≤12)                         | Match  | P1  | Twemoji + jumbo path                                     | twemoji.ts + isEmojiOnlyUpTo12                      | Recent strong parity                                                                      |
| User settings    | Accessibility                                            | Match  | P1  | SettingsAccessibility                                    | AccessibilitySection                                | —                                                                                         |
| User settings    | Account (email / password / 2FA / phone)                 | Match  | P1  | SettingsAccount + guest upgrade                          | AccountSection soft 2FA/phone flows                 | Local demo enable flows; no real SMS/TOTP                                                 |
| User settings    | Notifications + Sounds                                   | Match  | P1  | SettingsNotifications + Sounds                           | NotificationsSection + SoundsSection                | Full prefs + demo audio previews                                                          |
| User settings    | Section map shell                                        | Match  | P1  | SettingsModal full set                                   | UserSettingsModal                                   | Authored section map + autosave; Echo+ deferred separately                                |
| User settings    | Voice & Video prefs                                      | Match  | P1  | SettingsVoiceVideo                                       | VoiceVideoSection + voicePrefsStore                 | VoiceVideoSection bound to shared device store                                            |
| Voice            | Device menus (mic / output / camera)                     | Match  | P1  | Bound to LiveKit + settings                              | VoiceDevicesMenu ↔ voicePrefsStore                  | Shared voicePrefsStore with Voice & Video settings                                        |
| Voice            | DM / group calls + ringtone                              | Match  | P1  | DMCallView + CallRingtone                                | DmCallView + local getUserMedia                     | Call chrome + local mic/camera/share; SFU dropped                                         |
| Voice            | Screen share / camera capture                            | Match  | P1  | Picker + overlays + tiles                                | getUserMedia camera + getDisplayMedia share         | Local preview tiles; remotes stay demo; SFU dropped                                       |
| Voice            | Side chat in VC                                          | Match  | P1  | Desktop side chat                                        | VoiceSideChat + matched header height               | Chrome aligned                                                                            |
| Channel panel    | Drag reorder channels/categories                         | Match  | P2  | With MANAGE_CHANNELS                                     | softDrag + panel                                    | Soft DnD when can manage; session order                                                   |
| Channel settings | Format tab                                               | Match  | P2  | format tab                                               | format tab                                          | —                                                                                         |
| DMs              | Favorite / hide / manual inbox order                     | Match  | P2  | favoriteDmInbox + hidden (+ reorder gated off)           | dmInboxPrefs order + drag                           | Favorite/hide + drag reorder persisted                                                    |
| Forums           | Forum creator defaults in channel settings               | Match  | P2  | forum_creator tab                                        | ChannelSettingsModal forum_creator                  | —                                                                                         |
| Profiles         | Voice / VC activity widgets on profile                   | Match  | P2  | ProfileVoiceActivityWidget                               | ProfileVoiceActivity                                | ProfileVoiceActivity on popout/expanded                                                   |
| Server rail      | Drag reorder / starred pin limit                         | Match  | P2  | useServerRailReorder + MAX_STARRED                       | LeftRail + railPrefs                                | Rail DnD + star chip MAX 6 + localStorage                                                 |
| Server rail      | Rail destinations (servers / explore / dm)               | Match  | P2  | Explicit rail tabs                                       | LeftRail                                            | Modern logo/compass destinations by design                                                |
| Server settings  | Danger Zone                                              | Match  | P2  | Leave/delete/transfer                                    | DangerZoneSection                                   | Confirm flows complete; no real server delete by design in demo                           |
| Server settings  | Settings deep-link query params                          | Match  | P2  | guild_settings=                                          | history.ts deep-links                               | settings= / guild_settings= synced                                                        |
| Text chat        | Forward message                                          | Match  | P2  | ForwardMessageModal                                      | ForwardMessageModal                                 | Forward modal + more-menu; demo destinations                                              |
| Text chat        | Slash commands / blocks / math wraps                     | Match  | P2  | chatSlashCommands + autocomplete                         | slashCommands + /code /spoiler + KaTeX              | Slash/:emoji + /code /spoiler wraps + math markdown                                       |
| Text chat        | Typing indicator                                         | Match  | P2  | ChatTypingIndicator                                      | TypingIndicator                                     | TypingIndicator above composers (demo feed)                                               |
| User settings    | Discord / Google / YouTube link                          | Match  | P2  | Live OAuth + kill-switches                               | IntegrationsSection Discord/Google soft link modals | YouTube DROPPED; Discord/Google authorize chrome is demo-local                            |
| User settings    | Friends privacy                                          | Match  | P2  | SettingsFriends                                          | FriendsSection                                      | Local toggles                                                                             |
| User settings    | Keybinds / Time & Language / Advanced                    | Match  | P2  | Supplementary sections                                   | matchKeybind + App                                  | Global matchKeybind wiring for mapped actions                                             |
| User settings    | Legal / report abuse / formatting guide                  | Match  | P2  | SettingsLegal + ReportAbuse + FormattingGuide            | LegalSection                                        | LegalSection demo copy surfaces complete                                                  |
| User settings    | Settings deep-link query params                          | Match  | P2  | settings=                                                | history.ts deep-links                               | settings= / guild_settings= synced                                                        |
| Voice            | PIP / floating speaker / mobile dock                     | Match  | P2  | GuildVoiceStreamPip + mobile dock                        | VoiceGuildPip + DM PIP                              | Guild VoiceGuildPip when away + DM self-PIP; no mobile dock                               |
| Widgets          | Report / moderation action modals                        | Match  | P2  | ReportModal + ModerationActionModal                      | src/safety/                                         | Report + timeout/kick/ban soft modals                                                     |
| Channel panel    | Discord voice mirror roster rows                         | Match  | P3  | ChannelPanelDiscordMirrorParticipant                     | VoiceChannelItem discordMirrors                     | Soft demo mirror roster under Echo occupants                                              |
| Channel settings | Discord sync / voice mirror panels                       | Match  | P3  | ChannelDiscordSync* + CategoryDiscord*                   | ChannelSettings discord_sync tab                    | Read-only soft sync status; no webhooks                                                   |
| Platform         | i18n locales                                             | Match  | P3  | en-US / en-GB / de / pt-BR                               | i18n starter packs + TimeLanguageSection            | Starter dictionaries; chrome strings wired                                                |
| Shell            | Deploy / downtime / welcome-back gates                   | Match  | P3  | ServerDownGate, DeployCountdown, WelcomeBackExplore      | ServerDownGate + DeployCountdown + WelcomeBackStrip | Soft demo gates (?down=1 / ?deploy=1 / welcome-back)                                      |
| Text chat        | Discord synced message badges / import widgets           | Match  | P3  | DiscordSyncedMessageBadge + import widgets               | discordSynced badge + DiscordImportWidget           | Soft demo badges + import strip; no live bridge                                           |
| User settings    | App icon picker / vibrant accents extras                 | Match  | P3  | AppIconPickerPanel + vibrant accents                     | StyleSection app icons + accent swatches            | Soft app mark + vibrant accents via accents.ts                                            |
| User settings    | Echo+ / Subscriptions                                    | Match  | P3  | Echo+ + active subscription pane                         | PaymentSection interest + soft checkout             | Plan cards + notify/checkout toasts; no real billing                                      |

## Dropped

Intentionally not porting — not backlog (22).

| Area             | Feature                                 | Status  | Pri | Old                                                                | Modern                                | Notes                                                             |
| ---------------- | --------------------------------------- | ------- | --- | ------------------------------------------------------------------ | ------------------------------------- | ----------------------------------------------------------------- |
| Profiles         | Member list virtualization + hoist      | Dropped | P1  | Virtual rows                                                       | MemberPanel hoist sections            | DROPPED — hoist remains; list virtualization not porting          |
| Channel panel    | Paper channel type in panel             | Dropped | P2  | Paper rows + side dock                                             | Absent                                | DROPPED — Paper not porting                                       |
| Channel panel    | Server events carousel in panel         | Dropped | P2  | ServerEventsCarousel                                               | Events utility page only              | DROPPED — Events utility page is the surface                      |
| Channel panel    | Stage channel type                      | Dropped | P2  | Stage rows + StageCallView                                         | May appear as seeded voice row only   | DROPPED — no stage channel type                                   |
| Channel settings | Webhooks panel                          | Dropped | P2  | ChannelWebhooksPanel (kill-switch)                                 | Absent                                | DROPPED — no channel webhooks UI                                  |
| Paper            | Collaborative Paper channel editor      | Dropped | P2  | PaperView + TipTap chrome + comments                               | Absent                                | DROPPED — Paper not porting                                       |
| Server settings  | Banned Words                            | Dropped | P2  | BannedWordsPanel                                                   | Removed                               | DROPPED_FEATURES                                                  |
| Server settings  | Discord import / bridge settings        | Dropped | P2  | ServerSettingsDiscordSection                                       | Removed (seed import only)            | DROPPED_FEATURES                                                  |
| Server settings  | Events CRUD inside settings             | Dropped | P2  | ServerSettingsEventsSection                                        | EventsView create instead             | DROPPED_FEATURES — create on Events view                          |
| Server settings  | Moderation anti-raid / spam tab         | Dropped | P2  | ServerSettingsModerationSection                                    | Removed (platform defaults)           | DROPPED_FEATURES                                                  |
| Server settings  | Self-assignable roles settings          | Dropped | P2  | ServerSettingsSelfRolesSection                                     | Removed                               | selfSelectable flag may remain                                    |
| Server settings  | Server emoji / sticker packs            | Dropped | P2  | ServerSettingsEmojiSection                                         | Removed                               | DROPPED_FEATURES                                                  |
| Server settings  | Structure (reorder in settings)         | Dropped | P2  | ServerSettingsStructureSection                                     | Sidebar is source of truth            | DROPPED_FEATURES                                                  |
| Server settings  | Tickets settings                        | Dropped | P2  | ServerSettingsTicketsSection                                       | Removed                               | manageTickets flag may remain                                     |
| Shell            | Guest mode + upgrade gates              | Dropped | P2  | GuestOnboarding → Captcha → Upgrade walls                          | WelcomeGate soft pre-sign only        | DROPPED — WelcomeGate pre-sign only; no guest browse/upgrade path |
| Voice            | Stage channels + YouTube go-live        | Dropped | P2  | StageCallView + StageYoutube\*                                     | Stage name may seed as voice row only | DROPPED — no StageCallView / RTMP                                 |
| Voice            | VC activities / watch together / games  | Dropped | P2  | Watch Together, Skriggles, Hangman, Codenames, Wordline, TicTacToe | Absent                                | DROPPED — Watch Together / in-VC games not porting                |
| Widgets          | Self-assignable roles in-channel widget | Dropped | P2  | SelfAssignableRolesWidget (selfRoles channel)                      | Removed with settings                 | DROPPED_FEATURES                                                  |
| Widgets          | Tickets in-channel widget               | Dropped | P2  | TicketWidget code (mount unclear)                                  | Removed                               | DROPPED_FEATURES                                                  |
| Paper            | Public Paper share view                 | Dropped | P3  | PaperPublicShareView /paper/s/…                                    | Absent                                | DROPPED — Paper not porting                                       |
| Server settings  | Role permission preview modal           | Dropped | P3  | ServerSettingsPermissionPreviewSection                             | Intentionally not ported              | DROPPED_FEATURES — do not reintroduce without need                |
| Voice            | E2EE voice devices UI                   | Dropped | P3  | E2eeDevicesModal + LiveKit E2EE worker                             | Settings section stub only            | DROPPED — E2EE voice devices not porting                          |

## Deferred

Explicitly postponed — not current work (0).

_None._

## Suggested build order

### Wave 1 — feel real

- Realtime attention (typing is demo-only)
- Richer toast actions / quick-reply
- Wire WelcomeGate to real auth (passkey ceremony is demo)

### Wave 2 — Echo surfaces

- More-servers folders + pin-to-rail
- DM inbox manual drag reorder (fav/hide done)
- Explore join / invite landing / add server
- Forum tags / archive
- Channel drag reorder in sidebar

### Wave 3 — depth

- Device menus ↔ Voice & Video settings
- LiveKit SFU only if product reopens remote A/V
- Deferred / dropped items only if product reopens them

## Reference

- Old inventory: `clients/web/src/features/*`
- Modern: `src/App.tsx` + shell / chat / voice / dm-call / dm-home / toast / welcome / explore / forum / settings
- Product cuts: [DROPPED_FEATURES.md](./DROPPED_FEATURES.md)
- Canvas source: `~/.cursor/projects/home-founder-prod-echo-modern/canvases/echo-ui-parity.canvas.tsx`
- Prior maps: Old Echo map `799f65e0` · Modern Echo map `187e53ad`
