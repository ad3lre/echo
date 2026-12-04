import { MoreHorizontal, Plus, Settings } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IconChevronDown } from './icons';
import type { SoftDndBind } from './softDrag';

type ChannelCategoryProps = {
  title: string;
  defaultOpen?: boolean;
  onAdd?: () => void;
  onOpenSettings?: () => void;
  /** Soft category reorder when the viewer can manage channels. */
  dnd?: SoftDndBind;
  children: ReactNode;
};

export function ChannelCategory({
  title,
  defaultOpen = true,
  onAdd,
  onOpenSettings,
  dnd,
  children,
}: ChannelCategoryProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const reorderable = !!dnd?.enabled;
  const hasMenu = Boolean(onAdd || onOpenSettings);

  useEffect(() => {
    if (!menuPos) return;
    const close = (event: MouseEvent) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      setMenuPos(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuPos(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuPos]);

  return (
    <section
      className={[
        'sp-category',
        open ? 'is-open' : 'is-collapsed',
        reorderable ? 'is-reorderable' : '',
        dnd?.dragging ? 'is-dragging' : '',
        dnd?.dropTarget ? 'is-drop-target' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onDragOver={reorderable ? dnd?.onDragOver : undefined}
      onDragLeave={reorderable ? dnd?.onDragLeave : undefined}
      onDrop={reorderable ? dnd?.onDrop : undefined}
    >
      <div
        className="sp-category-head"
        draggable={reorderable}
        aria-grabbed={reorderable ? dnd?.dragging === true : undefined}
        onDragStart={
          reorderable
            ? (event) => {
                const target = event.target as HTMLElement;
                if (target.closest('.sp-category-more, .sp-category-menu')) {
                  event.preventDefault();
                  return;
                }
                dnd?.onDragStart(event);
              }
            : undefined
        }
        onDragEnd={reorderable ? dnd?.onDragEnd : undefined}
      >
        <button
          type="button"
          className="sp-category-toggle"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <IconChevronDown className="sp-icon sp-icon--cat sp-category-chevron" />
          <span className="sp-category-title">{title}</span>
        </button>
        {hasMenu ? (
          <span className="sp-category-actions" ref={menuRef}>
            <button
              type="button"
              className={`sp-category-more${menuPos ? ' is-open' : ''}`}
              aria-label={`${title} actions`}
              aria-haspopup="menu"
              aria-expanded={Boolean(menuPos)}
              onMouseDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                setMenuPos((current) =>
                  current ? null : { x: rect.right, y: rect.bottom + 4 },
                );
              }}
            >
              <MoreHorizontal strokeWidth={2.25} aria-hidden />
            </button>
            {menuPos ? (
              <div
                className="sp-category-menu"
                role="menu"
                style={{ left: menuPos.x, top: menuPos.y }}
              >
                {onAdd ? (
                  <button
                    type="button"
                    className="sp-category-menu-item"
                    role="menuitem"
                    onClick={() => {
                      setMenuPos(null);
                      onAdd();
                    }}
                  >
                    <Plus strokeWidth={2} aria-hidden />
                    Create channel
                  </button>
                ) : null}
                {onOpenSettings ? (
                  <button
                    type="button"
                    className="sp-category-menu-item"
                    role="menuitem"
                    onClick={() => {
                      setMenuPos(null);
                      onOpenSettings();
                    }}
                  >
                    <Settings strokeWidth={2} aria-hidden />
                    Category settings
                  </button>
                ) : null}
              </div>
            ) : null}
          </span>
        ) : null}
      </div>
      {open ? <div className="sp-category-list">{children}</div> : null}
    </section>
  );
}
