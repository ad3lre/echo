# Echo Repository — Security, Bug & Code-Quality Analysis

> **Date:** 2026-10-27
> **Scope:** ~125 files read across bot, server, contracts, clients/apple, clients/web, and shared packages. (~3,600 TS source files in repo; most are bot exports/assets.)
> **Methods:** Static analysis by 4 parallel sub-agents (contracts/crypto/apple client; backend auth & API; backend services & DB layer; web client). No runtime verification. `rg` unavailable for repo-wide grep.

---

## Summary by Severity

| Severity     | Count | Examples                                                                                                                                                                                    |
| ------------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **CRITICAL** | 0     | None found                                                                                                                                                                                  |
| **HIGH**     | 6     | Pre-auth memory DoS on channel webhook; auth-recovery logging out users; rate-limit bypass on webhook id; LiveKit webhook event drop; regex DoS in link unfurler; stale /auth/me cache race |
| **MEDIUM**   | ~40   | CSRF surface; replay-caused data loss; unbounded payloads; session race; sanitizer blocklist weaknesses; missing rate limits; key reuse; dead-code paths                                    |
| **LOW**      | ~30   | Code duplication; missing error handling; hardcoded values; minor sanitization gaps; unused deps                                                                                            |
| **INFO**     | ~3    | Repo hygiene; safe compare implementation; correct auth model patterns                                                                                                                      |

---

## 1. Server — Backend API & Auth Routes

### HIGH

**[HIGH-01] Pre-auth multipart memory DoS** (`api/routes/echoChannelWebhookHook.ts`)

- Multipart bodies (up to 10 files × 25 MB) are parsed and buffered via `part.toBuffer()` **before** the webhook id and token are checked.
- Combined with the rate-limit bypass ([HIGH-02]), any caller can force ~250 MB of pre-auth memory use with random webhook IDs and tokens.
- JSON bodies up to 8 MB are also parsed before auth.
- **Fix:** Look up the webhook and verify the token before reading the body; key the limiter on IP alone (plus per-webhook once authenticated).

**[HIGH-02] Rate-limit bypass on channel webhook** (`api/routes/echoChannelWebhookHook.ts`)

- Rate-limit key is `echo-ch-wh:{mp|js}:{webhookId from URL}:{ip}`. An unauthenticated caller varies `:webhookId` to get a fresh 40/min bucket per request → limit never applies.
- If the store is in-memory, the key store grows without bound.
- **Fix:** Key on IP alone; verify webhook existence before applying per-webhook limits.

**[HIGH-03] Auth-recovery bug logs users out on transient network failure** (`clients/web/src/api/authClient.ts`)

- `executeCookieRefresh`: a network failure and a non-OK refresh response both return `null`, indistinguishable from "no session".
- `authFetchMeInner`: a 401 followed by null refresh calls `notifyAuthClearLocalTokensProbe()`, wiping the local session.
- A transient 5xx or network drop logs out valid users. Same path in `api/echo/transport.ts` via `finalizeAuthSession401`.
- **Fix:** Return a tri-state (refreshed / definitively-invalid / transient); only tear down on definitive 401/400 codes.

**[HIGH-04] Stale /auth/me cache race** (`clients/web/src/api/authClient.ts`)

- `invalidateAuthFetchMeCache()` nulls the cache and in-flight promise, but the pending request's `.then` still writes `authFetchMeCache` afterwards.
- If `setSession`/`clearLocalTokens` runs while a `/me` request is open, the old user's result is cached for 2 seconds.
- **Fix:** Capture a cache epoch before the request; skip the write if the generation changed.

**[HIGH-05] Regex DoS potential in link unfurler** (`services/linkUnfurl/linkUnfurl.ts`)

- `readMetaContent` runs regexes like `<meta[^>]+(?:property|name)=[\"']p[\"'][^>]+content=...` on up to 512 KB of attacker-controlled HTML per property.
- With many `<meta` starts and no closing `>`, backtracking is quadratic or worse, blocking the event loop. Every URL posted in chat triggers this.
- `re2` is already an optional dependency.
- **Fix:** Use a tag tokenizer or HTML parser; cap the scan window.

**[HIGH-06] Rate-limit config may leave auth routes unprotected** (`api/routes/index.ts`)

- `@fastify/rate-limit` plugin sets `allowList: req => !isAuthSessionReadRequest(...)`. In `@fastify/rate-limit`, `allowList` returning `true` means skip.
- This limits only `GET /api/v1/auth/me`; login, register, password, 2FA, passkey and OAuth routes are skipped.
- If route-level `config.rateLimit` inherits the plugin `allowList`, credential-stuffing routes are unprotected.
- **Verify:** Confirm `@fastify/rate-limit` version behavior and whether `routes/auth/*.ts` set route-level config.

### MEDIUM

**[M-01] CSRF surface via formbody** (`api/routes/index.ts`)

- `formbody` is registered at the root → every route accepts `application/x-www-form-urlencoded`.
- Cookie-session endpoints (`echo_sid`) accepting form bodies are CSRF-able unless the cookie is `SameSite=Lax/Strict` with Origin/Referer checks.
- **Verify:** Cookie flags and CSRF handling in `routes/auth/*` and OAuth routes.

**[M-02] Webhook replay → data loss** (`api/routes/discordBridgeHook.ts`)

- `consumeWebhookDeliveryOnce` marks the delivery ID as used **before** the DB-availability check and ingestion.
- If ingestion returns 500 (`PERSIST_FAILED`) or the pool is null (503), the sender's retry gets 409 `WEBHOOK_REPLAYED` → message lost permanently.
- **Fix:** Consume the ID only after success, or release it on failure.

**[M-03] LiveKit webhook replay → data loss** (`api/routes/livekitWebhook.ts`)

- `acceptLiveKitWebhookOnce` records the event before any handler runs.
- If a DB write or publish throws and the route returns 500, LiveKit's retry gets `{duplicate:true}` with 200 → event (join/leave/room_finished) permanently dropped.
- Leaves roster drift and orphaned voice participants.
- **Fix:** Record the event only after successful processing, or delete the key on failure.

**[M-04] LiveKit race conditions** (`api/routes/livekitWebhook.ts`)

- (a) `room_finished`: `SELECT 1 ... LIMIT 1` then unconditional `DELETE`. A REST join inserted between is deleted; MLS group resets under it.
- (b) Out-of-order webhooks: stale `participant_left` for an old connection deletes the row of a newer join (DELETE keyed only on server/channel/user).
- (c) Multi-step DB writes (delete, audit, publish, epoch supersede, MLS reset) are not in a transaction.

**[M-05] Message edit bypasses safety checks** (`domain/echoStore/messages/messageOps.ts`)

- `updateEchoMessageContent` checks only that the editor is the author or a linked twin.
- Does NOT re-run mass-mention permission, spam, banned-word, or timeout/ban/membership checks.
- A user can post a benign message then edit in `@everyone` or banned words, or edit after being timed out.
- Edit and delete return `forbidden` for an already-deleted message instead of `not_found`.
- `softDeleteEchoMessageSql`'s affected-row result is ignored → returns `ok` on concurrent delete.

**[M-06] Webhook avatar URL not sanitized** (`domain/echoChannelWebhooksRepo.ts`)

- The webhook default `avatarUrl` is stored in create and PATCH-by-token with only `.slice(0,2048)`.
- Not passed through `sanitizeWebhookAvatarUrl` or `mediaUrlPassesEchoPolicy`.
- At execute time `row.avatarUrl` is used unsanitized; any scheme/host can reach clients → privacy and media-policy bypass.

**[M-07] Webhook token in URL path** (`api/routes/echoChannelWebhookHook.ts` + `services/channelWebhooks/echoChannelWebhookExecute.ts`)

- Token is in the URL path → exposed to access logs and `req.log` (no obvious redaction).
- `decodeTokenParam` URL-decodes a second time after Fastify has already decoded → one token has several accepted spellings; literal `%` behaves unpredictably.
- Token pepper falls back to `config.jwtSecret` → rotating the JWT secret silently invalidates every webhook.
- A 404 vs 401 response lets callers confirm that a webhook ID exists.

**[M-08] Discord bridge guild ownership not verified** (`domain/discord/discordBridgeRepo.ts`)

- `upsertDiscordChannelBridge` accepts arbitrary `discordGuildId` and `discordChannelId`; only checks that the pair isn't already bridged.
- No proof the Echo admin controls that Discord guild → someone could bridge a Discord channel they can read into their own Echo channel.
- **Verify:** Route layer and bot allowlist.

**[M-09] Rate-limit key inconsistency** (`api/routes/echoChannelWebhookHook.ts` vs `globalRateLimitKey.ts`)

- Webhook limiter keys on `req.ip`; global limiter uses `clientIpFromFastifyRequest`.
- If `trustProxy` is off, all clients behind proxy share one bucket → one client locks out everyone.
- If `trustProxy` is on and setting is loose, the key can be spoofed.
- Webhook limiter doesn't use `httpRateLimitStoreOpts` → per-replica in-memory, not cluster-wide.

**[M-10] HTTP rate-limit store fail-closed** (`services/httpRateLimitStore.ts`)

- `skipOnError:false`, `maxRetriesPerRequest:1`, `enableOfflineQueue:false` → Redis blip returns errors for every rate-limited route, including `/auth/*`.
- When `REDIS_URL` is unset, silently falls back to per-process in-memory limits → limits not shared across replicas; no warning logged.
- ioredis client is a module singleton with no visible error handler or shutdown `quit()`.

**[M-11] Slowmode reported as 500** (`services/channelWebhooks/echoChannelWebhookExecute.ts`)

- `insertEchoMessage` returns `slowmode` or `duplicate` → both mapped to HTTP 500 "Message insert conflict".
- Slowmode should be 429 or 409.

**[M-12] Embed size limits** (`services/channelWebhooks/echoChannelWebhookExecute.ts`)

- No limit on title, description, field count or total embed size beyond 8 MB body limit.
- Oversized components silently dropped via `clampComponentsJsonSize` instead of rejected with 400.
- Size check counts characters, not bytes.

**[M-13] Mentions from untrimmed content** (`services/channelWebhooks/echoChannelWebhookExecute.ts`)

- Mentions built from untrimmed `contentRaw` while stored content is `contentTrim` (truncated to Discord limit).
- Mentions can refer to text that was cut off.
- Spam filter uses webhook creator's user ID, but banned-word evaluation uses internal actor ID → webhook keeps working after creator is banned.

**[M-14] Session restore tears down socket** (`clients/web/src/features/auth/authSession.ts`)

- `restoreSessionFromApiInner` increments `authStateGeneration` on every successful `/auth/me`.
- Socket recycle key includes that counter → each session restore probably tears down and reconnects the socket.
- Makes in-flight requests' stale-401 guards ignore genuine 401s.
- The `expectedGeneration` check compares the counter to itself → does nothing.
- **Fix:** Use a separate counter for identity changes.

**[M-15] Transport can stall on hung requests** (`clients/web/src/api/echo/transport.ts`)

- No fetch timeout or AbortSignal handling. Global concurrency cap of 8 slots.
- Eight hung requests block every later Echo API call permanently.
- **Fix:** Add `AbortSignal.timeout`/`AbortController`; honor `init.signal` while queued.

**[M-16] Transport header/body bugs** (`clients/web/src/api/echo/transport.ts`)

- (a) `init.headers` cast to `Record` and spread → `Headers` instance or array silently drops all caller headers.
- (b) Forces `application/json` even for `FormData`/`Blob` bodies → breaks multipart boundaries.
- (c) Header lookup is case-sensitive.
- (d) 429 retries applied to non-idempotent POST/PATCH/DELETE.

**[M-17] Cross-tab refresh race** (`clients/web/src/api/authClient.ts`)

- `cookieRefreshInFlight` is per-tab → two tabs refreshing at once hit `REFRESH_TOKEN_REUSED`.
- Workaround: fixed 120ms sleep and one retry.
- **Fix:** Use `navigator.locks` or a `BroadcastChannel` to serialize refreshes across tabs.

**[M-18] Dead warm-paint code** (`clients/web/src/main.ts`)

- `accessToken` is always null in cookie mode → `prefetchInboundUrlChannelFirstPage` and `preHydrateFromSessionCache` never run for real users.
- Access/refresh token refs and `ACCESS_KEY`/`REFRESH_KEY` in `authSession` are legacy mock-only code.
- `shouldDeferSession401Invalidate` declared in bridge but never provided to `main.ts`.

### LOW

**[L-01] Discord bridge outbound URL malformed** (`domain/discord/discordBridgeRepo.ts`)

- `normalizeDiscordWebhookUrl` returns `u.toString()` which keeps query strings/fragments.
- `postDiscordBridgeWebhook` builds `${url}?wait=true` → malformed `...?x=1?wait=true`.
- Accepts only `discord.com` and `canary.discord.com` → `ptb.discord.com` and `discordapp.com` rejected.
- Uses default redirect mode → redirects followed (should use `redirect: 'manual'`).
- Does not honour `Retry-After` on 429.
- Webhook URL stored as bearer secret in plaintext.

**[L-02] Dedupe table grows without bound** (`domain/discord/discordBridgeRepo.ts`)

- `tryInsertBridgeIngested` re-allows already-ingested Discord message after 5 minutes (late gateway replays create duplicates).
- No cleanup for the dedupe table.

**[L-03] Duplicate SQL variants** (`domain/echoStore/servers/servers.ts`)

- ~100 lines of SQL copied across three variants (`sqlFull`, `sqlNoDescription`, `sqlNoDescriptionLegacy`) for missing-column fallback.
- First-variant fallback uses runtime `.replace()` regex on SQL text → fragile.
- Fallbacks chosen by matching Postgres error message with regex.

**[L-04] Directory query performance** (`domain/echoStore/servers/servers.ts`)

- `ORDER BY name ASC LIMIT 200` → servers past first 200 alphabetically never appear (500 max).
- `MAX(m.created_at)` over join recomputed on every cache miss → heavy scan.
- Per-process cache (20s), expired entries never evicted.

**[L-05] Permission cache invalidated before commit** (`domain/echoStore/servers/servers.ts`)

- `invalidateEchoPermissionCacheForUser` called before COMMIT → concurrent reader repopulates cache with pre-commit state.
- **Fix:** Invalidate after commit.

**[L-06] Raid join lockout** (`domain/echoStore/servers/servers.ts`)

- `isEchoRaidJoinBlocked`: counts rows in `joined_at` within window (default 10 joins per 60s).
- Busy directory server can lock out all legitimate invite joins.
- Sock-puppet accounts (10) can trigger lockout intentionally.
- Members who join and immediately leave aren't counted → raiders evade it.
- `SELECT ... FOR UPDATE` on server row serialises all joins per server.

**[L-07] Vanity race** (`domain/echoStore/servers/servers.ts`)

- Vanity availability check: SELECT then UPDATE → race hits DB unique constraint, surfaces as 500 instead of `vanity_taken`.
- `LOWER(vanity_code)` lookups need functional index.

**[L-08] Ban flow not atomic** (`domain/echoStore/safety/moderation.ts`)

- Ban insert, IP-ban upsert, member removal as separate unwrapped queries → partial failure leaves half-applied ban.
- IP bans use `last_seen_ip` → shared NAT/CGNAT/VPN hits innocent users.
- Bans exact-address only → IPv6 users evade them.
- `ON CONFLICT DO UPDATE` overwrites `banned_user_id`, `expires_at`, `reason` → temporary ban on shared IP can downgrade permanent ban.

**[L-09] Invite maxAgeSec overflow** (`domain/echoStore/community/invites.ts`)

- Documents 30-day cap but only clamps skip-application case.
- Oversized `maxAgeSec` → Postgres 22003 error and 500.
- No per-server or per-user invite count cap.

**[L-10] Invite preview broken for new servers** (`domain/echoStore/community/invites.ts`)

- Voice-visibility subquery requires `'@everyone'` role, but `createEchoServer` seeds `'@members'` and `'@global'`.
- `voiceChannel` preview probably never returned for new servers.

---

## 2. Contracts & Signing

### MEDIUM

**[C-01] Media CDN tokens cannot be rotated** (`contracts/mediaCdnSigning.ts`)

- Tokens carry no key-id → secret rotation invalidates all tokens.
- Prefix scope token `${tokenKey}/` matches prefix → short prefix like `'echo/'` authorises whole namespace.
- **Verify:** Callers of `signMediaCdnReadToken` never issue short prefixes.

**[C-02] safeCompareHex fallback non-constant-time** (`contracts/echoWebhookHmac.ts`)

- Falls back to plain `===` if `timingSafeEqual` throws → unreachable after length check, but still non-constant-time path.
- HMAC has only 5-minute skew window for replay protection; no nonce/delivery-id dedupe in these files.

**[C-03] Storage key validator gaps** (`contracts/echoUploadStorageKey.ts`)

- Blocks `'..'` and leading slashes but not backslashes in the middle, NUL bytes, or a second decode.
- On Windows, `'a\\\\b'` acts as separator → potential path traversal.

### LOW

**[C-04] Hard-coded dev webhook secret** (`bot/src/server.ts`)

- Internal bot server falls back to `'echo-dev-local-discord-bot-webhook'` when `NODE_ENV !== 'production'`.
- Bound to `127.0.0.1` by default, but `ECHO_DISCORD_BOT_INTERNAL_HOST` can expose it.
- Staging deployment without `NODE_ENV=production` accepts publicly known secret.
- **Fix:** Fail closed or generate a random secret.

**[C-05] No rate limiting on bot internal server** (`bot/src/server.ts`)

- Secret header checked on every route except `/health`, but no rate limiting.
- Shared secret is the only access control for `GET /channels/:id/messages`.
- Server does not check the channel against the bridge allowlist.

**[C-06] signEchoWebhookBody duplicated** (`bot/src/echoApi.ts`)

- Copy-pasted from `contracts/echoWebhookHmac.ts` → copies can drift.
- **Fix:** Import from contracts.
- `buildEchoWebhookHeaders` sends raw secret in `x-echo-discord-bot-secret` alongside HMAC → defeats signing benefit if headers are logged or sent over plaintext.

**[C-07] Stale HMAC on retries** (`bot/src/echoApi.ts`)

- `postEchoWebhookJson` reuses one signed headers object across 3 retry attempts → timestamp stale on retries (5-minute skew limit; 429 waits up to 30s).
- Non-ok response that is not 429 (including 5xx) returned without retry; thrown network errors are retried.

**[C-08] Unhandled URL parsing** (`bot/src/server.ts`)

- `new URL(req.url)` not wrapped in try/catch → malformed URL produces unhandled rejection.
- No top-level try/catch on async request handler.

**[C-09] Brittle 404 detection** (`bot/src/server.ts`)

- 404 detection via string-matching `err.message` (`/10008/`, `includes('404')`).
- Can misclassify unrelated errors. **Fix:** Check `DiscordAPIError.code`.

**[C-10] setInterval never cleared** (`bot/src/bridgeRelay.ts`)

- `setInterval(refreshAllowlist)` never cleared; no overlap guard → slow refresh overlaps with next tick.
- Backfill runs unbounded and concurrently via `void backfillChannel` → adding many channels creates parallel fetch storms.

**[C-11] allowlistReady resolves on failure** (`bot/src/bridgeRelay.ts`)

- `allowlistReady` resolves after first refresh even when that refresh fails.
- `cachedAllowlist` stays empty → nothing relays until next poll, no backoff.

---

## 3. Media & Voice Services

### MEDIUM

**[MV-01] Path traversal via symlinks** (`server/media/src/localOrigin.ts`)

- `assertUnderRoot` is a string-prefix check after `path.normalize`, with no `realpath`.
- Symlink inside upload dir could point outside it.
- **Fix:** Use `fs.realpath` and a `path.relative` check.

**[MV-02] Image variant memory exhaustion** (`server/media/src/objectBuffer.ts`)

- Variant (image resize) path buffers whole S3 object/local file into memory before `transformRasterVariant`.
- No size cap → route allows 600 req/min/IP; signed token for huge image causes memory exhaustion.
- **Fix:** Add size limits and pixel limit for transform.

### LOW

**[MV-03] Range parsing bugs** (`server/media/src/localOrigin.ts`)

- Multi-range header like `bytes=0-5,10-20` parsed as `0-5`, rest silently ignored.
- Empty file with suffix range returns `end=-1` → invalid `Content-Range`.
- No ETag/If-None-Match handling.

**[MV-04] /metrics unauthenticated** (`server/media/src/index.ts`)

- `/metrics` and `/healthz` unauthenticated, registered before rate-limit plugin.
- Fine if bound to `127.0.0.1`, but `ECHO_MEDIA_CDN_HOST` can expose metrics.
- Service starts with only a warning when signing secret is empty (all GETs return 403). Fail fast in production.

**[MV-05] Key reuse in media config** (`server/media/src/config.ts`)

- Signing secret falls back to `LOCAL_UPLOAD_TOKEN_SECRET` → media-CDN read-token key and local-upload token key can be same value.
- HMAC input prefixed `'media-cdn-read:'` mitigates it, but separate secrets preferred.
- No minimum length (>=32) enforced despite `.env.example` documentation.

**[MV-06] Voice sidecar key reuse** (`server/voice/src/index.ts`)

- Sidecar uses `LIVEKIT_API_SECRET` as HMAC key for forwarded webhooks → LiveKit API secret doubles as inter-service HMAC key (wider blast radius).
- **Fix:** Use a dedicated secret.

**[MV-07] Voice JSON parse before auth** (`server/voice/src/index.ts`)

- `JSON.parse` runs in content-type parser before signature verification → unauthenticated caller forces parsing of up to 1 MiB.
- Parse error returns Fastify's 400 rather than uniform 401.

**[MV-08] Voice webhook ingestion unvalidated** (`server/voice/src/index.ts`)

- `pipeline.ingestLiveKitWebhook(envelope)` has no schema validation and no try/catch.
- Exception becomes 500 → could trigger webhook-retry storms.

**[MV-09] Duplicate utilities** (`server/voice/src/config.ts` + `server/media/src/config.ts`)

- `parsePort`, `normalizeRoutePath` and `env()` duplicated verbatim between two services.
- **Fix:** Move to shared module.

---

## 4. Apple Client (Swift)

### MEDIUM

**[A-01] MLS keys in WebKit localStorage** (`clients/apple/Modules/EchoFeatures/Sources/Calling/EchoMlsJsRuntime.swift`)

- MLS state stored in Keychain as generic key/value store (`service: 'com.echo.mls.kv'`).
- `EchoMlsKeychain.allEntries()` serialized as JSON into HTML of offscreen WKWebView and copied into `localStorage`.
- All MLS key material also sits in WebKit's persistent `localStorage`, outside Keychain protection.
- Page loaded with `baseURL` set to Echo API origin → origin matches production site.
- **Fix:** Use non-persistent `WKWebsiteDataStore` and in-memory seeding.

**[A-02] WebView fetch bridge trusts JS** (`EchoMlsJsRuntime.swift`)

- JS-to-native fetch bridge takes `method`, `path`, `token` and `echoBase` from page's message body.
- Any JS in the WebView (e.g. compromised bundle) could direct authenticated requests with arbitrary methods/paths to any URL.
- `echoAPIURL` does not block `'..'` segments or absolute URL in `path`.
- Access token also passed into WebView in `prepare` input JSON.
- **Fix:** Native handler should ignore `echoBase` and `token` from JS; use its own base URL/token; allowlist method and path prefix.

### LOW

**[A-03] Fetch waiter leaks** (`EchoMlsJsRuntime.swift`)

- Bridge has no timeout for fetch waiters (`window.__echoMlsFetchWaiters` entries leak if native Task cancelled).
- Fetch IDs use `String(Date.now())+Math.random()` → can collide.
- Task not cancelled on teardown.
- `didReceive` has no check of `message.frameInfo.isMainFrame`/`securityOrigin`.
- Navigation delegate does not restrict navigations.

**[A-04] Keychain set non-atomic** (`EchoMlsJsRuntime.swift`)

- `EchoMlsKeychain.set` deletes then adds, non-atomically, ignores `SecItemAdd` status.
- Failure silently dropped → MLS state lost across restart.
- **Verify:** Logout removes `echo_mls_*` keys.

**[A-05] Simulator session in UserDefaults** (`clients/apple/Modules/EchoPersistence/Sources/SessionStore.swift`)

- Under `#if targetEnvironment(simulator)`, session JSON including refresh token written to UserDefaults when Keychain unavailable.
- Compiled out of device builds → dev concern only.
- `hasStoredSession` is a UserDefaults boolean that can drift from real Keychain state.
- Keychain item has no access-control flags → biometric gate is app-level only.

**[A-06] Retry on non-idempotent requests** (`clients/apple/Modules/EchoNetworking/Sources/EchoHTTPClient.swift`)

- Retry-once wrapper retries non-idempotent requests (POST message send, upload) after errors like `NetworkConnectionLost` or `TimedOut`.
- Can cause duplicates unless server dedupes by idempotency key (`ECHO_MESSAGE_IDEMPOTENCY_MINUTES`).
- `mediaSession` uses `.returnCacheDataElseLoad` with 160 MB disk cache and no invalidation → stale/private media persists on disk.
- No certificate pinning.

**[A-07] URL policy bypassable** (`clients/apple/Modules/EchoFeatures/Sources/Shared/EchoURLPolicy.swift`)

- `isPrivateOrLinkLocalHost` is a string-based check → bypassable by DNS names resolving to private IPs, IPv4-mapped IPv6 (`::ffff:10.0.0.1`), decimal/hex IPv4 forms.
- `hasPrefix('fc')`/`('fd')` also matches ordinary hostnames like `'fcdn.example.com'` (false positives).
- Any public `https` host allowed for media → peer-controlled URLs reveal viewer's IP.
- `knownEchoHosts` hard-coded to `chat-echo.com`.

---

## 5. Web Client

### HIGH

**[W-01] Auth-recovery logging out users** (covered in [HIGH-03] above)

**[W-02] Stale /auth/me cache** (covered in [HIGH-04] above)

### MEDIUM

**[W-01] Chat sanitizer mXSS surface** (`features/chat/markdown/messageBodyMarkdown.ts` + `domPurifyHtmlFragment.ts` + `postSanitizeMessageHtml.ts`)

- Sanitizer allows user-supplied inline SVG and MathML (`svg`, `path`, `line`, `math`, `annotation`, `semantics`, `mglyph`, etc.) plus `style`, `class` and `id` in `SANITIZE_OPTS`.
- KaTeX HTML injected **before** sanitization → these namespaces are the classic DOMPurify mXSS surface.
- `postSanitizeMessageHtml` re-parses and re-serializes output through `DOMParser` after DOMPurify → another round-trip that compounds mXSS risk.
- `.katex` ancestor gate is satisfiable by user-set `class`.
- **Fix:** Inject rendered KaTeX only after final sanitize (via tokens, as done for spoilers/mentions); drop `svg`/`math`/`mglyph`/`style` from user allowlist.

**[W-02] CSS blocklist misses escapes** (`features/chat/markdown/markdownKatex.ts`)

- `DANGEROUS_INLINE_STYLE_DECLARATION_RE` is a blocklist. Misses CSS escapes like `u\\72l(` (CSS identifiers decode escapes).
- Allows `position:absolute`, large `width`/`height`/`font-size`, `opacity`, `transform` and similar.
- Inside a forged `.katex` ancestor, permits UI overlay/spoofing and beacon-style IP tracking.
- Hook registered globally with `DOMPurify.addHook` → affects every `DOMPurify.sanitize` call in the app.
- **Fix:** Use property/value allowlist, or token-injection approach.

**[W-03] CSP leaks IPs** (`deploy/_headers`)

- `img-src https:`, `media-src https:`, `connect-src 'self' https:` → any user-posted `<img src=https://attacker>` or markdown image leaks viewer IPs and read-state.
- `connect-src https:` also allows exfiltration to any host if script ever runs.
- `style-src 'unsafe-inline'` required by KaTeX.
- CSP hardcodes `wss://chat-echo.com` → conflicts with `config.ts` `VITE_API_URL` for custom/self-hosted deployments.
- **Fix:** Consider image proxy; tighter `connect-src`.

**[W-04] Emoji data URL memory DoS** (`features/chat/emoji/customEmojiUrl.ts`)

- Guesses `cdn.discordapp.com`/`media.discordapp.net` URLs for any snowflake-looking emoji ID in any message → rendering a message makes browser contact Discord.
- `MAX_CUSTOM_EMOJI_DATA_URL_CHARS` is 26,000,000 → single emoji `data:` URL can be ~26MB string pushed into DOM and caches.
- **Fix:** Cap to a few hundred KB.

**[W-05] Markdown processor corrupts code spans** (`features/chat/markdown/messageBodyMarkdown.ts`)

- `preprocessMentions`, `preprocessHighlights`, ID-token expansion run on raw text before `marked` → inside inline/fenced code they likely emit literal `<span>`/`<mark>` markup.
- Spoiler fallback `rawHtml.replace(/\|\|([^|]+?)\|\|/g, ...)` runs on rendered HTML. Can match `||` inside `<code>` (e.g. shell `a || b`), inside href values, or across tags → corrupts markup.
- **Fix:** Protect code spans/blocks; operate on DOM or text nodes.

**[W-06] HTML unescape breaks attributes** (`messageBodyMarkdown.ts`)

- `rawHtml.replace(/&quot;/gi, '"')`, `&#39;` and similar on entire marked HTML before sanitizing.
- Un-escapes quotes inside attribute values (e.g. markdown link titles) → can break out of attribute and inject extra allowed attributes (`class`, `data-user-id`, `role`, `tabindex`).
- DOMPurify strips `on*` handlers afterwards → not XSS, but allows forged mention pills and breaks titles.

**[W-07] Performance: 6-8 DOM parse/serialize round-trips**

- Each uncached message goes through 6–8 full `DOMParser` parse/serialize rounds (postSanitize ×4, DOMPurify ×2, twemoji, external links, alerts, headings).
- `findAllIdTokenMatches` runs several times; five separate 2000-entry string caches keyed by full HTML.
- Channel-ref regex `>([^<]*?)#(name(?:\s+name){0,12})([^<]*?)<` is polynomial on long `#word` text.
- **Fix:** Merge DOM passes into one parse; skip channel-ref when `channelLabels.size===0`.

**[W-08] Trusted external host suffixes too broad** (`features/layout/composables/shell/externalLinkSafety.ts`)

- `TRUSTED_EXTERNAL_HOST_SUFFIXES` skips "Leaving Echo" prompt for user-content hosts: `amazonaws.com`, `googleusercontent.com`, `githubusercontent.com`, `notion.site`, `medium.com`, `dropbox.com`, `google.com`, `x.com`, etc.
- Attackers can host phishing pages there and bypass the warning.
- Acknowledged-hosts list in `localStorage` is unbounded.

**[W-09] Logout ignores server errors** (`features/auth/authSession.ts`)

- `logout()`/`logoutEverywhere()` swallow server errors and clear local state anyway.
- If request fails, HttpOnly session cookie stays valid server-side → next `/auth/me` restores session.
- User believes they are logged out but are not.
- **Fix:** Surface failure or retry.
- `localStorage` identity cache (`echo_auth_user_cache_v1`, 7 days) holds full `AuthUserPublic` (likely email/phone PII) at rest; no cross-tab `storage` listener to clear it on logout in another tab.

### LOW

**[W-01] rel=noopener missed on raw HTML** (`messageBodyMarkdown.ts`)

- Only adds `rel=noopener noreferrer` when markup is `<a href=` with `href` first.
- Raw HTML like `<a class=x target=_blank href=...>` skips regex but `target` and `rel` are allowed attributes.
- `id` allowed on user HTML → duplicate/clobbering ids in live document.
- `input` allowed → fake form controls for spoofing.

**[W-02] Desktop OAuth URL unvalidated** (`platform/desktopBridge.ts`)

- `startOAuthFlow` does `window.location.assign(authorizeUrl)` with no scheme/host validation.
- CSP blocks `javascript:` today, but validate with `normalizeExternalUrlForOpen` and an `https` host allowlist.
- ~25 no-op Tauri stubs under misleading name (dead code).

**[W-03] Service worker `notificationclick` unvalidated** (`public/sw.js`)

- Calls `client.navigate`/`openWindow` with push payload `url` without checking same-origin.
- Uses payload `icon` verbatim.
- Focuses/navigates first window client rather than matching one.
- `skipWaiting`+`clients.claim` with no update coordination → lazy-chunk version skew.

**[W-04] Stage program token in URL** (`public/egress/stage-program/stage-program.js`)

- Takes LiveKit `url` and JWT `token` from query string → tokens in URLs get logged; crafted link could point at attacker's LiveKit server.
- Participant metadata `pfp` assigned straight to `img.src` with no scheme/host check → participants make recorder fetch arbitrary URLs.
- Uses `window.postMessage(..., '*')` for `START_RECORDING`.
- Names use `textContent` (good).

**[W-05] HWID bypassable** (`features/auth/echoClientHwid.ts`)

- HWID is random value in `localStorage` → trivially reset by clearing storage.
- Server-side HWID account caps (`ECHO_AUTH_HWID_ACCOUNT_CAP`) bypassable.
- Falls back to `Math.random` if `crypto.randomUUID` unavailable.
- **Do not rely on it for abuse control.**

**[W-06] Ping trigger by display name** (`messageBodyMarkdown.ts` + `markdownDomainService.ts`)

- `mentionsUser` pings when a user mention's label equals your username (case-insensitive).
- Labels are display text and user-controlled → another user can trigger local ping/notification state.
- **Fix:** Match on `userId` only.
- Two files duplicate `IdTokenResolvers` type with diverging fields.

**[W-07] OAuth return-param copy-paste** (`main.ts`)

- Discord/Google/YouTube OAuth return-param handling is ~130 lines of copy-paste.
- OAuth-return branches await up to two sequential `restoreSessionFromApi` calls before `app.mount` → contradicts comment that first paint is never blocked.
- `discord_error`/`google_error`/`youtube_error` query values stored in `sessionStorage` → verify rendered as text only.

**[W-08] Socket listener leaked** (`features/layout/realtime/echoSocketSessionLifecycle.ts`)

- `client.on('connect', notifyConnected)` never removed on teardown.
- `connectSocket`'s early return on `io.socket?.connected` and zombie-recycle teardown→connect path rely on `connectGeneration`.
- **Fix:** Add tests for reconnect and recycle interleavings.

**[W-09] Dependency hygiene** (`package.json`)

- 110+ `@fontsource` packages (install and bundle bloat).
- Mixed pinned and caret ranges.
- Unmaintained or 0.x crypto-adjacent deps with caret ranges (`@privacyresearch/libsignal-protocol-typescript ^0.0.16`, `twemoji ^14`, `ts-mls ^1.6`).
- `mammoth` (DOCX→HTML) → verify its output is sanitized.
- `mlsdbg.local.mts` is a debug script at the web root whose `authService.validateCredential` always returns `true`. **Confirm excluded from builds and repo.**
- `index.html` uses `<meta http-equiv="Permissions-Policy">` → browsers ignore this; must be an HTTP header.

---

## 6. Bot (Discord Bridge)

### MEDIUM

**[B-01] Raw secret in header** (`bot/src/echoApi.ts`)

- `buildEchoWebhookHeaders` sends the raw secret in `x-echo-discord-bot-secret` alongside the HMAC.
- Defeats the benefit of signing if headers are logged or sent over a plaintext hop.

**[B-02] Attachment URL forwarding** (`bot/src/bridgeRelay.ts`)

- Attachment and sticker URLs and embeds (`e.toJSON()`) forwarded verbatim from Discord to Echo backend.
- SSRF/rehost safety depends on backend mirror job (`ECHO_DISCORD_IMPORT_MEDIA_MIRROR_*`), not verified.
- **Fix:** Backend should only fetch Discord CDN hosts.

### LOW

**[B-01] Asset downloads no size limit** (`bot/src/exporter/assets.ts`)

- `fetchWithRetry` with no response size limit (`arrayBuffer` into memory), no content-type allowlist, `'bin'` as fallback extension.
- 6-way concurrent per type. URLs from discord.js (CDN) → SSRF risk low, but large asset causes memory pressure.

**[B-02] Temp file name collision** (`bot/src/util/fs.ts`)

- Temp file name is `${path}.${process.pid}.tmp`. Concurrent writes to same target within one process can collide.
- `appendJsonl` has no locking.
- **Fix:** Use unique random suffix.

**[B-03] No timeout on fetchWithRetry** (`bot/src/util/rateLimitQueue.ts`)

- `fetchWithRetry` has no timeout/AbortSignal → hung CDN connection blocks a worker forever.
- `runWithConcurrency` rejects on first thrown error while other workers keep running with results discarded.

---

## 7. .env.example & Configuration

### MEDIUM

**[E-01] Real dev credentials in .env.example** (`.env.example:371-375,394-399,558-559`)

- Documented dev credentials are **real values**:
  - `LIVEKIT_API_KEY=devkey` with `LIVEKIT_API_SECRET=dev-only-livekit-secret-change-me-0000000000`
  - TURN credentials `echo:echo_turn_dev_secret`
  - `POSTGRES_PASSWORD=echo_dev`
  - `ECHO_EXYNO_CHAT_UNLOCK_TOKEN=change-me-shared-with-exynos`
- Commented out, but comments say Compose uses them as defaults.
- Deploying Compose as-is leaves SFU, TURN and DB on publicly known secrets.
- Since voice sidecar uses `LIVEKIT_API_SECRET` as HMAC key → known default lets anyone forge webhooks.

### LOW

**[E-02] PII in .env.example** (`.env.example:558`)

- Personal email address (`reachbypass@gmail.com`) used as example for `ECHO_EXYNO_CHAT_UNLOCK_EMAIL`.
- **Fix:** Replace with placeholder.

**[E-03] HOST and CORS defaults** (`.env.example:22,40`)

- `HOST=0.0.0.0` is default and `CORS_ORIGIN` lists localhost.
- Production notes require explicit values.
- `ECHO_TRUST_PROXY` comments warn about forged `X-Forwarded-*` headers → good.
- **Verify:** Root `.env` and `.env.perf` are gitignored and hold no real secrets.

---

## 8. Gateway & WebSocket

### LOW

**[G-01] WebSocket upgrade unvalidated** (`server/backend/src/bootstrap/gatewayWebsocket.ts`)

- Upgrades forwarded to a second, never-listening `http.Server`.
- No origin check or auth (must be in route handler).
- Any non-`/socket.io` upgrade, on any path, is forwarded.
- No socket error handler, connection limit or `maxPayload` set.

**[G-02] Rate-limit path matching brittle** (`server/backend/src/bootstrap/echoReadRateLimitPaths.ts`)

- Every GET under `/api/v1/echo` exempted from global limiter, relying on separate echo-scope bucket registered elsewhere.
- If that limiter is missing for any route → those routes unlimited.
- Helpers match raw URLs with case-sensitive `test` → differences from Fastify routing (case, double slash, trailing slash) misclassify requests.
- `[^/]+` regex for read-state.

---

## 9. Unreviewed Areas

The following areas were **not reviewed** due to path mismatches, budget limits, or missing search tools. These should be prioritized in a follow-up pass:

### Backend

- `server/backend/src/auth/index.ts`, `config/index.ts`, `sockets/index.ts`
- Passkey routes, Discord OAuth, Apple OAuth, Google OAuth routes (need state/PKCE validation, open-redirect on return URL, account-linking takeover checks)
- `bootstrap` module (global rate limiter logic)
- `services/uploads` (path traversal, MIME, SVG checks)
- `services/search`, `email`, `csamScan`, `stage`, `analytics`, `statusPage`, `integrations`
- `echoStore` members, channels, roles, voice, emoji, paper, onboarding, social, platform
- `db/pg` layer
- `config/instancePolicy`

### Web Client

- `features/chat/components/composables/send/ingest/editor`
- `channel-panel`, `channel-settings`, `dm`, `paper`, `settings`, `server-settings`, `safety`
- `voice` (including E2EE/MLS key handling)
- `components/` and `views/` directories

### Apple Client

- Remaining Swift modules (not `EchoPersistence`, `EchoNetworking`, `EchoMlsJsRuntime`, `EchoURLPolicy`)

### Contracts

- `safetyReports.ts`, `instancePolicy.ts`, `chatE2eePolicy.ts`, `usernamePolicy.ts`
- `rolePermissionBridge.ts`, `rolePermissionPairs.ts`
- `echoPlanLimits.ts`, `echoChannelLimits.ts`
- `deployAnnouncement.ts`, `integrationKillSwitches.ts`

---

## 10. Repo Hygiene

| Item                                                              | Status                                                       |
| ----------------------------------------------------------------- | ------------------------------------------------------------ |
| `.env` tracked in git                                             | ✅ NOT tracked                                               |
| `.env.perf` tracked in git                                        | ✅ NOT tracked                                               |
| `bot/exports/.gitkeep` tracked                                    | ✅ Expected (.gitkeep)                                       |
| `bot/exports/{members.jsonl,webhooks.jsonl,invites.json}` tracked | ✅ NOT tracked (`.gitkeep` present, actual files gitignored) |
| `bot/.gitignore`                                                  | ✅ Present                                                   |

---

## 11. Positive Findings

The following patterns are **correctly implemented**:

- **Auth model:** HttpOnly cookies with double-submit CSRF header; CSRF token refreshed after 401-retry.
- **safeCompare.ts:** Uses `timingSafeEqual` after length check; rejects empty input.
- **safeImageUrl / isSafeRasterEmojiDataUrl:** Reasonably strict; raster-only data URLs; SVG blocked.
- **XSS regression tests:** Good suite for `messageBodyMarkdown.xss/security/styleInjection`.
- **KaTeX:** Runs with `trust:false`, `maxExpand` limit, source length cap.
- **Message HTML:** Always ends with a DOMPurify pass.
- **CSP basics:** `script-src 'self'` and `frame-ancestors 'none'` present.
- **Link unfurl SSRF defenses:** HTTPS-only check, DNS resolution, private IP rejection, socket pinning, Host/SNI preservation, no automatic redirects, re-validation per hop (max 4).
- **Apple client:** Base URL accepted only if `https` or loopback `http`; debug localhost remapped to production on real device.

---

## 12. Priority Fix List

### Immediate (HIGH)

1. **Pre-auth memory DoS on channel webhook** — verify token before parsing body; fix rate-limit key
2. **Auth-recovery logout bug** — tri-state refresh response; don't tear down on transient failures
3. **Stale /auth/me cache** — epoch-based cache write guard
4. **LiveKit webhook replay data loss** — record replay ID after processing, not before
5. **Regex DoS in link unfurler** — use HTML parser or re2; cap scan window
6. **Verify rate-limit config on auth routes** — confirm whether credential-stuffing routes are unprotected

### Short-term (MEDIUM)

7. **Chat sanitizer mXSS** — inject KaTeX after sanitize; drop SVG/MathML from allowlist
8. **Message edit bypasses safety checks** — re-run spam/banned-word/mass-mention on edit
9. **WebView fetch bridge trust** — native handler ignores JS-provided base URL/token
10. **CSRF surface** — verify cookie SameSite flags and Origin checks
11. **Webhook avatar URL sanitization** — apply `sanitizeWebhookAvatarUrl` at creation
12. **Media CDN token rotation** — add key-id to signed tokens
13. **LiveKit race conditions** — atomic transaction for room_finished
14. **Rate-limit store Redis failure** — add error handler; warn on silent in-memory fallback
15. **CSS blocklist gaps** — switch to property/value allowlist
16. **CSP tighten** — image proxy; tighter connect-src

### Medium-term (LOW/technical debt)

17. Hard-coded dev secret in bot → fail closed
18. Key reuse: voice sidecar → dedicated HMAC secret
19. Duplicated utilities → shared module
20. Duplicate code in OAuth return handling → refactor
21. 110+ @fontsource packages → audit and reduce
22. MLS keys in localStorage → non-persistent WKWebsiteDataStore
23. Dedupe table cleanup → periodic pruning
24. IP ban granularity → /64 IPv6; shared NAT awareness
