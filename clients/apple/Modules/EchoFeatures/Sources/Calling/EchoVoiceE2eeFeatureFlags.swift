import Foundation

/// Mirrors web `@shared/integrationKillSwitches` voice-E2EE UI flags.
/// Keep in sync with `GUILD_VOICE_E2EE_ENABLED` / `E2EE_DEVICES_ENABLED` (default off).
/// Server env (`ECHO_GUILD_VOICE_E2EE_ENABLED`, `ECHO_E2EE_DEVICES_ENABLED`) remains
/// the enforcement source of truth; these hide related Apple UI when product is off.
enum EchoVoiceE2eeFeatureFlags {
  static let guildVoiceE2eeEnabled = false
  static let e2eeDevicesEnabled = false
}
