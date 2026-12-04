# Dropped features (frontend)

Track UI surfaces we intentionally removed from echo-modern so backend /
product can retire matching APIs later. These are **not** backlog.

## Server settings

- **Tickets** — ticket system panel (`ticketsEnabled`, greeting, max open).
- **Banned Words** — filter level / custom word list UI.
- **Moderation panel** — anti-raid / spam / mention gates as a dedicated tab
  (platform defaults remain; no per-server UI).
- **Self-roles** — self-assignable roles channel / picker settings.
- **Emoji / sticker packs** — server emoji management tab.
- **Discord import** — Discord bridge/import settings tab.
- **Structure** — channel reorder inside server settings (sidebar remains
  source of truth).
- **Events** — event management inside server settings (create lives on the
  Events view).
- **Role permission preview** — modal that previewed cumulative permissions
  across roles (old Echo). Not ported; do not reintroduce without product need.

## Channel / panel

- **Paper** — paper channel type, collaborative editor, public share view.
  Not porting.
- **Stage** — stage channel type, StageCallView, YouTube / RTMP go-live.
  Not porting.
- **Webhooks** — channel webhooks settings panel. Not porting.
- **Server events carousel** — in-panel events strip. Events utility page is
  the surface; do not reintroduce the carousel without product need.

## Voice / activities

- **VC activities** — Watch Together, Skriggles, Hangman, Codenames, Wordline,
  TicTacToe, and related in-call activity chrome. Not porting.
- **E2EE voice devices UI** — LiveKit E2EE worker / devices modal. Not porting.
- **LiveKit SFU / remote A/V** — guild voice + DM calls use local getUserMedia
  / getDisplayMedia only (mute → track.enable, camera + screenshare local
  preview). No SFU package; remotes stay demo tiles. E2EE stays dropped.

## Auth / guest

- **Guest mode** — guest onboarding, captcha, upgrade walls, guest browse/join.
  WelcomeGate soft pre-sign only; no guest path.

## Integrations

- **YouTube** — YouTube account link, RTMP/stream key settings, stage→YouTube
  go-live. Not porting. (Discord/Google link UIs may still exist.)

## Profiles / lists

- **Member list virtualization** — hoist sections stay; windowed/virtual
  member rows are not porting.

## Widgets (with settings above)

- **Self-assignable roles in-channel widget**
- **Tickets in-channel widget**

## Still present in role permission catalog (flag only)

These keys may still exist on role objects for parity with Echo’s permission
matrix, but their dedicated settings UIs above are gone:

- `manageTickets`
- `selfSelectable`

When backend cleanup happens, confirm whether these flags should stay as
silent platform behavior or be removed from the role schema entirely.

---

# Soft-shipped (demo chrome)

Previously deferred frontend items now present as demo-local chrome:

- Compact / phone / dual / tri shells
- Auth / passkeys / session alerts (soft demo ceremony)
- Deploy / downtime / welcome-back gates
- Message list virtualization
- PDF / DOCX viewer modals
- Rich composer blocks (`/code`, `/spoiler`) — KaTeX/LaTeX render is live (classic parity)
- App icon picker / vibrant accents
- i18n locale packs (starter)
- Soft “live mode” simulation over seed data
- Local media for voice / DM calls / camera / screenshare (getUserMedia /
  getDisplayMedia; mute → track.enabled). Remotes stay demo tiles.
- Discord bridge chrome (mirror rows, sync badges/panels, channel sync tab)
- Account 2FA / phone soft enable flows (local state)
- Discord / Google link OAuth-like modals (YouTube remains dropped)
- Echo+ / subscriptions interest + soft checkout toast UI
