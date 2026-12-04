import {
  Bell,
  FolderPlus,
  Hash,
  LogOut,
  Settings,
  Star,
  UserPlus,
  CheckCheck,
  Copy,
} from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import './server-quick-menu.css';

export type ServerQuickMenuVariant = 'rail' | 'header';

export type ServerQuickMenuAction =
  | 'settings'
  | 'invite'
  | 'notifications'
  | 'mark-read'
  | 'create-channel'
  | 'create-category'
  | 'copy-id'
  | 'star'
  | 'unstar'
  | 'leave';

type ServerQuickMenuProps = {
  open: boolean;
  variant: ServerQuickMenuVariant;
  serverName: string;
  /** Fixed-screen anchor (rail float only). */
  x?: number;
  y?: number;
  /**
   * `float` — compact portaled popout (rail).
   * `panel` — full-width overlay under the channel-panel header ▾.
   */
  placement?: 'float' | 'panel';
  canManage?: boolean;
  canInvite?: boolean;
  canLeave?: boolean;
  showDevIds?: boolean;
  /** Rail soft-pin — only shown for rail float menus. */
  starred?: boolean;
  onClose: () => void;
  onAction: (action: ServerQuickMenuAction) => void;
};

function MenuItems({
  variant,
  canManage,
  canInvite,
  canLeave,
  showDevIds,
  starred = false,
  onRun,
}: {
  variant: ServerQuickMenuVariant;
  canManage: boolean;
  canInvite: boolean;
  canLeave: boolean;
  showDevIds: boolean;
  starred?: boolean;
  onRun: (action: ServerQuickMenuAction) => void;
}): ReactNode {
  const settingsItem = canManage ? (
    <button
      type="button"
      className="sqm-item"
      role="menuitem"
      onClick={() => onRun('settings')}
    >
      <Settings strokeWidth={2} aria-hidden />
      Server settings
    </button>
  ) : null;

  const starItem =
    variant === 'rail' ? (
      <button
        type="button"
        className="sqm-item"
        role="menuitem"
        onClick={() => onRun(starred ? 'unstar' : 'star')}
      >
        <Star
          strokeWidth={2}
          aria-hidden
          fill={starred ? 'currentColor' : 'none'}
        />
        {starred ? 'Unpin from action rail' : 'Pin to action rail'}
      </button>
    ) : null;

  const body =
    variant === 'header' ? (
      <>
        {canInvite ? (
          <button
            type="button"
            className="sqm-item"
            role="menuitem"
            onClick={() => onRun('invite')}
          >
            <UserPlus strokeWidth={2} aria-hidden />
            Invite people
          </button>
        ) : null}
        {settingsItem}
        {canManage ? (
          <button
            type="button"
            className="sqm-item"
            role="menuitem"
            onClick={() => onRun('create-channel')}
          >
            <Hash strokeWidth={2} aria-hidden />
            Create channel
          </button>
        ) : null}
        {canManage ? (
          <button
            type="button"
            className="sqm-item"
            role="menuitem"
            onClick={() => onRun('create-category')}
          >
            <FolderPlus strokeWidth={2} aria-hidden />
            Create category
          </button>
        ) : null}
        <button
          type="button"
          className="sqm-item"
          role="menuitem"
          onClick={() => onRun('notifications')}
        >
          <Bell strokeWidth={2} aria-hidden />
          Notification settings
        </button>
        {showDevIds ? (
          <button
            type="button"
            className="sqm-item"
            role="menuitem"
            onClick={() => onRun('copy-id')}
          >
            <Copy strokeWidth={2} aria-hidden />
            Copy server ID
          </button>
        ) : null}
      </>
    ) : (
      <>
        {starItem}
        {settingsItem}
        {canInvite ? (
          <button
            type="button"
            className="sqm-item"
            role="menuitem"
            onClick={() => onRun('invite')}
          >
            <UserPlus strokeWidth={2} aria-hidden />
            Invite people
          </button>
        ) : null}
        <button
          type="button"
          className="sqm-item"
          role="menuitem"
          onClick={() => onRun('notifications')}
        >
          <Bell strokeWidth={2} aria-hidden />
          Notification settings
        </button>
        <button
          type="button"
          className="sqm-item"
          role="menuitem"
          onClick={() => onRun('mark-read')}
        >
          <CheckCheck strokeWidth={2} aria-hidden />
          Mark as read
        </button>
        {showDevIds ? (
          <button
            type="button"
            className="sqm-item"
            role="menuitem"
            onClick={() => onRun('copy-id')}
          >
            <Copy strokeWidth={2} aria-hidden />
            Copy server ID
          </button>
        ) : null}
      </>
    );

  return (
    <>
      {body}
      {canLeave ? (
        <button
          type="button"
          className="sqm-item is-danger"
          role="menuitem"
          onClick={() => onRun('leave')}
        >
          <LogOut strokeWidth={2} aria-hidden />
          Leave server
        </button>
      ) : null}
    </>
  );
}

export function ServerQuickMenu({
  open,
  variant,
  serverName,
  x = 0,
  y = 0,
  placement = variant === 'header' ? 'panel' : 'float',
  canManage = false,
  canInvite = true,
  canLeave = true,
  showDevIds = true,
  starred = false,
  onClose,
  onAction,
}: ServerQuickMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<CSSProperties>({ left: x, top: y });

  useLayoutEffect(() => {
    if (!open || placement !== 'float') return;
    const el = menuRef.current;
    const width = el?.offsetWidth ?? 240;
    const height = el?.offsetHeight ?? 280;
    const pad = 8;
    let left = Math.min(x + 6, window.innerWidth - width - pad);
    let top = Math.min(y, window.innerHeight - height - pad);
    left = Math.max(pad, left);
    top = Math.max(pad, top);
    setPos({ left: Math.round(left), top: Math.round(top) });
  }, [open, x, y, placement]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (menuRef.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => {
      document.addEventListener('mousedown', onPointer);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [open, onClose]);

  if (!open) return null;

  const run = (action: ServerQuickMenuAction) => {
    onAction(action);
    onClose();
  };

  const items = (
    <MenuItems
      variant={variant}
      canManage={canManage}
      canInvite={canInvite}
      canLeave={canLeave}
      showDevIds={showDevIds}
      starred={starred}
      onRun={run}
    />
  );

  if (placement === 'panel') {
    return (
      <div
        ref={menuRef}
        className="sqm-panel"
        role="menu"
        aria-label="Server options"
      >
        {items}
      </div>
    );
  }

  return createPortal(
    <div className="sqm-root" role="presentation">
      <div
        ref={menuRef}
        className="sqm-menu"
        style={pos}
        role="menu"
        aria-label="Server options"
      >
        <p className="sqm-title">{serverName}</p>
        {items}
      </div>
    </div>,
    document.body,
  );
}
