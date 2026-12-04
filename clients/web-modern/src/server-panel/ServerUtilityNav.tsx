import type { ComponentType } from 'react';
import type { LucideProps } from 'lucide-react';
import { IconEvents, IconHome, IconRules } from './icons';
import type { UtilityNavId } from './types';

const ITEMS: Array<{
  id: UtilityNavId;
  label: string;
  Icon: ComponentType<LucideProps>;
}> = [
  { id: 'home', label: 'Home', Icon: IconHome },
  { id: 'events', label: 'Events', Icon: IconEvents },
  { id: 'rules', label: 'Rules', Icon: IconRules },
];

type ServerUtilityNavProps = {
  activeId: UtilityNavId | null;
  onSelect: (id: UtilityNavId) => void;
};

export function ServerUtilityNav({
  activeId,
  onSelect,
}: ServerUtilityNavProps) {
  return (
    <nav className="sp-utility" aria-label="Server shortcuts">
      {ITEMS.map((item) => {
        const active = item.id === activeId;
        const { Icon } = item;
        return (
          <button
            key={item.id}
            type="button"
            className={`sp-row ${active ? 'is-active' : ''}`}
            aria-current={active ? 'true' : undefined}
            onClick={() => onSelect(item.id)}
          >
            <span className="sp-row-icon">
              <Icon className="sp-icon" />
            </span>
            <span className="sp-row-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
