export { FieldRow, Switch } from '../../server-settings/sections/shared';
export { EmptyState, Segmented } from '../../server-settings/sections/controls';
import type { UserSettingsState } from '../types';

export type PatchProps = {
  draft: UserSettingsState;
  onPatch: (partial: Partial<UserSettingsState>) => void;
};
