# Echo mock seed import

Static snapshot shape for turning the Echo (`s5`) mock into a full seeded import — including a **Discord export → SeedSnapshot** path that mirrors Echo’s production importer (structure only; message history still overlays curated seeds).

## Artifacts

| Path                              | Purpose                                                 |
| --------------------------------- | ------------------------------------------------------- |
| `fixtures/discord/echo-official/` | Vendored Echo Official Discord export (EXPORT_CONTRACT) |
| `public/seed/echo-s5.json`        | Runtime snapshot (v2 after Discord import)              |
| `public/seed/echo-guild-icon.png` | Guild icon from the export                              |

## Commands

```bash
# Live Official Echo (Postgres) → full messages, users, mirrored PFPs (preferred)
npm run seed:echo-live

# Discord structure export → public/seed/echo-s5.json
npm run seed:discord-import
npm run seed:discord-import -- --bundle /path/to/export

# Curated-only dump (v1 fallback)
npm run seed:echo
```

## Runtime

1. App boot calls `loadEchoSnapshotFromPublic()`.
2. **v2** snapshots run `applyEchoImport` → hydrate chat + rewrite `SERVER_PANELS.s5`, forum channels/posts, and `SERVER_ROLES.s5`.
3. **v1** curated snapshots hydrate chat only.

## Schema

- **v1** — members, flat channels + messages, voice side chats
- **v2** — + `guild`, `roles`, `categories`, `forumPosts`, overwrites, Discord id maps, `importWarnings`

Message history is not in the Discord structure export (Echo pulls messages via the bot API). This mock **merges curated channel histories** onto matching channel names (`chat`, `announcements`, …) after import.

## Source modules

- `src/seed/discord/` — bundle loader + normalizers + `discordBundleToSeedSnapshot`
- `src/seed/applyEchoImport.ts` — wire snapshot into demo registries
- `src/seed/buildServerPanelFromSnapshot.ts` — categories → panel
