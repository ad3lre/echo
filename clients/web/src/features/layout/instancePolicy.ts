import { defineStore } from 'pinia';
import type { InstancePolicyPublic } from '@shared/instancePolicy';
import { fetchInstancePolicyPublic } from '@/features/layout/instancePolicyClient';

export const useInstancePolicyStore = defineStore('instancePolicy', {
  state: () => ({
    loaded: false,
    policy: null as InstancePolicyPublic | null,
  }),
  getters: {
    guestAccountsEnabled(state): boolean {
      return state.policy?.guest.enabled === true;
    },
    registrationDisabled(state): boolean {
      return state.policy?.registration.disabled === true;
    },
    voiceRegions(state) {
      return state.policy?.regions.voice ?? { default: 'auto', available: [] };
    },
    dmVoiceE2eeEnabled(state): boolean {
      return state.policy?.features?.dmVoiceE2eeEnabled === true;
    },
    guildVoiceE2eeEnabled(state): boolean {
      return state.policy?.features?.guildVoiceE2eeEnabled === true;
    },
    e2eeDevicesEnabled(state): boolean {
      return state.policy?.features?.e2eeDevicesEnabled === true;
    },
  },
  actions: {
    async load(): Promise<void> {
      const policy = await fetchInstancePolicyPublic();
      this.policy = policy;
      this.loaded = true;
    },
  },
});
