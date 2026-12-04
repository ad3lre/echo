import { Hash, LayoutGrid, MessageSquare } from 'lucide-react';
import type { PhoneTab } from './shellLayout';

type PhoneTabBarProps = {
  active: PhoneTab;
  onSelect: (tab: PhoneTab) => void;
  labels: {
    servers: string;
    channels: string;
    chat: string;
  };
};

export function PhoneTabBar({ active, onSelect, labels }: PhoneTabBarProps) {
  const tabs: Array<{ id: PhoneTab; label: string; Icon: typeof Hash }> = [
    { id: 'servers', label: labels.servers, Icon: LayoutGrid },
    { id: 'channels', label: labels.channels, Icon: Hash },
    { id: 'chat', label: labels.chat, Icon: MessageSquare },
  ];

  return (
    <nav className="phone-tabs" aria-label={labels.servers}>
      {tabs.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          className={`phone-tab ${active === id ? 'is-active' : ''}`}
          aria-current={active === id ? 'page' : undefined}
          onClick={() => onSelect(id)}
        >
          <Icon strokeWidth={2.15} aria-hidden />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
