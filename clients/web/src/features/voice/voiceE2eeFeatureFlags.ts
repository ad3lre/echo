import {
  E2EE_DEVICES_ENABLED,
  GUILD_VOICE_E2EE_ENABLED,
} from '@shared/integrationKillSwitches';
import { DM_VOICE_E2EE_ENABLED } from '@/config';
import { useInstancePolicyStore } from '@/features/layout/instancePolicy';

/**
 * Prefer live server `features` from instance-policy; fall back to compile-time
 * kill switches / Vite env so UI stays hidden before policy loads and in offline
 * / failed-fetch cases.
 */
export function isDmVoiceE2eeFeatureEnabled(): boolean {
  const store = useInstancePolicyStore();
  if (store.loaded && store.policy?.features) {
    return store.policy.features.dmVoiceE2eeEnabled === true;
  }
  return DM_VOICE_E2EE_ENABLED;
}

export function isGuildVoiceE2eeFeatureEnabled(): boolean {
  const store = useInstancePolicyStore();
  if (store.loaded && store.policy?.features) {
    return store.policy.features.guildVoiceE2eeEnabled === true;
  }
  return GUILD_VOICE_E2EE_ENABLED;
}

export function isE2eeDevicesFeatureEnabled(): boolean {
  const store = useInstancePolicyStore();
  if (store.loaded && store.policy?.features) {
    return store.policy.features.e2eeDevicesEnabled === true;
  }
  return E2EE_DEVICES_ENABLED;
}
