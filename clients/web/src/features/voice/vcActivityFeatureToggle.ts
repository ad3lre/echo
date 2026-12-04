/** Voice-channel Activities are experimental and available only in local dev builds. */
export const ENABLE_EXPERIMENTAL_VC_ACTIVITIES = false;

export const isVcActivitiesFeatureEnabled =
  import.meta.env.DEV && ENABLE_EXPERIMENTAL_VC_ACTIVITIES;
