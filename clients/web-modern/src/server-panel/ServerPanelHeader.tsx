import { IconChevronDown } from './icons';

export type ServerMenuAnchor = {
  x: number;
  y: number;
};

type ServerPanelHeaderProps = {
  name: string;
  subtitle: string;
  menuOpen?: boolean;
  onOpenMenu?: (anchor: ServerMenuAnchor) => void;
};

export function ServerPanelHeader({
  name,
  subtitle,
  menuOpen = false,
  onOpenMenu,
}: ServerPanelHeaderProps) {
  return (
    <header className="sp-header">
      <button
        type="button"
        className={`sp-header-title ${menuOpen ? 'is-open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label={`${name} server menu`}
        onMouseDown={(event) => {
          // Keep document menu dismiss from eating the toggle click.
          event.stopPropagation();
        }}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          onOpenMenu?.({ x: rect.left, y: rect.bottom });
        }}
      >
        <span className="sp-header-name">{name}</span>
        <IconChevronDown className="sp-icon sp-icon--sm sp-header-chevron" />
      </button>
      <p className="sp-header-subtitle">{subtitle}</p>
    </header>
  );
}
