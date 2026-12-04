import { describe, expect, it } from 'vitest';
import {
  ENABLE_EXPERIMENTAL_VC_ACTIVITIES,
  isVcActivitiesFeatureEnabled,
} from '@/features/voice/vcActivityFeatureToggle';

describe('vcActivityFeatureToggle', () => {
  it('keeps Activities experimental and off by default', () => {
    expect(ENABLE_EXPERIMENTAL_VC_ACTIVITIES).toBe(false);
    expect(isVcActivitiesFeatureEnabled).toBe(false);
  });
});
