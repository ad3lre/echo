# Echo Modern (`web-modern`)

React shell for **https://chat-echo.com/modern/**.

The frozen demo mock remains at **https://rxnd.de/echo** (Docker image from `~/prod/echo-modern`).

`web-modern` is **live-only by default** (workspace, messages, members from the Echo API). Offline mock seeds stay behind `?demo=1` for local UI preview — never on `chat-echo.com`.

## Develop

From the Echo monorepo root (backend on `:3000`):

```bash
bun install
bun run --filter web-modern dev
```

Vite serves `http://127.0.0.1:5181/modern/` and proxies `/api` + `/socket.io` to the backend. Append `?demo=1` only when you need the old mock seeds without a session.

## Build

```bash
bun run --filter web-modern build
# dist/ → published under chat-echo.com/modern/
```

## Classic ↔ modern

Appearance settings in both shells share `localStorage` key `echo-ui-shell` (`classic` | `modern`) and navigate between `/` and `/modern/`.
