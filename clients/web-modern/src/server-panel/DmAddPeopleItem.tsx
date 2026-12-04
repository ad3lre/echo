import { IconPlus } from './icons';

type DmAddPeopleItemProps = {
  onClick?: () => void;
  label?: string;
};

/** Same gesture as leo-bots `AddAgentRow`, labeled for DMs. */
export function DmAddPeopleItem({
  onClick,
  label = 'Add People…',
}: DmAddPeopleItemProps) {
  return (
    <button type="button" className="sp-row sp-dm-add" onClick={onClick}>
      <span className="sp-dm-add-mark" aria-hidden="true">
        <IconPlus className="sp-icon sp-icon--sm" />
      </span>
      <span className="sp-row-label sp-dm-add-label">{label}</span>
    </button>
  );
}
