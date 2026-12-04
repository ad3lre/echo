/**
 * Temporary kill switches for Google / YouTube integrations and channel webhooks.
 * Set to `true` to re-enable the corresponding product surface.
 *
 * Voice E2EE also has **server env** knobs (`ECHO_*_E2EE_*`); clients should prefer
 * runtime `GET /api/v1/system/instance-policy` `features` when available. These
 * compile-time constants stay false so UI remains hidden until both sides opt in.
 */

/** Google SSO sign-in, account linking, and Settings → Google. */
export const GOOGLE_INTEGRATION_ENABLED = false;

/** YouTube linking, watch-together VC, stage live RTMP, and Settings → YouTube. */
export const YOUTUBE_INTEGRATION_ENABLED = false;

/** Inline chat YouTube iframe embeds (link unfurl + client stubs). Independent of account linking / VC. */
export const YOUTUBE_CHAT_EMBEDS_ENABLED = true;

/** Echo incoming channel webhooks (settings UI, management API, and execute hooks). */
export const CHANNEL_WEBHOOKS_ENABLED = false;

/** Guild VC Watch Together (local uploads + synced HLS playback). */
export const WATCH_TOGETHER_VC_ACTIVITY_ENABLED = true;

/**
 * Guild voice/stage channel E2EE UI (channel settings toggle).
 * Mirror of server `ECHO_GUILD_VOICE_E2EE_ENABLED` (default off).
 */
export const GUILD_VOICE_E2EE_ENABLED = false;

/**
 * Encryption-devices settings / pairing surfaces.
 * Mirror of server `ECHO_E2EE_DEVICES_ENABLED` (default off).
 */
export const E2EE_DEVICES_ENABLED = false;
