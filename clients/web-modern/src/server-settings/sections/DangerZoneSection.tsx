import { Check, ChevronDown, Search } from 'lucide-react';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { UserAvatar } from '../../avatars';
import { membersForServer } from '../../chat/demoChat';
import { allowDemoFallback, liveMembersForServer } from '../../live';

export type DangerZoneSectionProps = {
  serverId: string;
  serverName: string;
  canManage: boolean;
  canLeave: boolean;
  onLeave: () => void;
  onDelete: () => void;
  onTransfer?: (memberId: string) => void;
};

export function DangerZoneSection({
  serverId,
  serverName,
  canManage,
  canLeave,
  onLeave,
  onDelete,
  onTransfer,
}: DangerZoneSectionProps) {
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmTransfer, setConfirmTransfer] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState('');
  const [target, setTarget] = useState('');

  const members = useMemo(() => {
    const roster = allowDemoFallback()
      ? membersForServer(serverId)
      : liveMembersForServer(serverId);
    return roster.filter((m) => m.id !== 'self');
  }, [serverId]);
  const selected = members.find((m) => m.id === target);

  return (
    <div className="cs-stack ss-soft-stack ss-danger">
      {canLeave ? (
        <section>
          <p className="ss-overview-subtitle">Leave server</p>
          <p className="cs-hint">
            You will lose access to every channel until someone invites you
            back.
          </p>
          {confirmLeave ? (
            <div className="ss-confirm-row ss-gap-top">
              <button
                type="button"
                className="cs-btn cs-btn-danger"
                onClick={onLeave}
              >
                Yes, leave
              </button>
              <button
                type="button"
                className="cs-btn cs-btn-ghost"
                onClick={() => setConfirmLeave(false)}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="cs-btn cs-btn-danger ss-gap-top"
              onClick={() => setConfirmLeave(true)}
            >
              Leave server
            </button>
          )}
        </section>
      ) : null}

      {canManage ? (
        <>
          <section>
            <p className="ss-overview-subtitle">Transfer ownership</p>
            <p className="cs-hint">
              Hand this server to another member. You become a regular admin.
            </p>
            <div className="ss-gap-top">
              <MemberPicker
                members={members}
                value={target}
                onChange={(next) => {
                  setTarget(next);
                  setConfirmTransfer(false);
                }}
              />
            </div>
            <div className="ss-confirm-row ss-gap-top">
              {confirmTransfer && selected ? (
                <>
                  <button
                    type="button"
                    className="cs-btn cs-btn-danger"
                    onClick={() => {
                      onTransfer?.(target);
                      setConfirmTransfer(false);
                      setTarget('');
                    }}
                  >
                    Transfer to {selected.name}
                  </button>
                  <button
                    type="button"
                    className="cs-btn cs-btn-ghost"
                    onClick={() => setConfirmTransfer(false)}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="cs-btn cs-btn-danger"
                  disabled={!target}
                  onClick={() => setConfirmTransfer(true)}
                >
                  Transfer ownership
                </button>
              )}
            </div>
          </section>

          <section>
            <p className="ss-overview-subtitle">Delete server</p>
            <p className="cs-hint">
              Permanently removes all channels, messages, and roles. This cannot
              be undone.
            </p>
            {deleting ? (
              <>
                <label
                  className="cs-field-label ss-gap-top"
                  htmlFor="ss-delete-confirm"
                >
                  Type “{serverName}” to confirm
                </label>
                <input
                  id="ss-delete-confirm"
                  className="cs-input"
                  value={typed}
                  autoFocus
                  onChange={(event) => setTyped(event.target.value)}
                />
                <div className="ss-confirm-row ss-gap-top">
                  <button
                    type="button"
                    className="cs-btn cs-btn-danger"
                    disabled={typed !== serverName}
                    onClick={onDelete}
                  >
                    Delete forever
                  </button>
                  <button
                    type="button"
                    className="cs-btn cs-btn-ghost"
                    onClick={() => {
                      setDeleting(false);
                      setTyped('');
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                className="cs-btn cs-btn-danger ss-gap-top"
                onClick={() => setDeleting(true)}
              >
                Delete server
              </button>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}

type MemberOption = {
  id: string;
  name: string;
  email: string;
  avatarSrc?: string;
};

function MemberPicker({
  members,
  value,
  onChange,
}: {
  members: MemberOption[];
  value: string;
  onChange: (id: string) => void;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [placement, setPlacement] = useState<CSSProperties>({});

  const selected = members.find((member) => member.id === value);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (member) =>
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q),
    );
  }, [members, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const place = () => {
      const trigger = triggerRef.current?.getBoundingClientRect();
      if (!trigger) return;
      const padding = 10;
      const width = Math.max(trigger.width, 280);
      const estimated = Math.min(320, 56 + filtered.length * 48);
      let top = trigger.bottom + 6;
      if (top + estimated > window.innerHeight - padding) {
        top = Math.max(padding, trigger.top - estimated - 6);
      }
      setPlacement({
        left: trigger.left,
        top,
        width,
        maxHeight: Math.min(320, window.innerHeight - padding * 2),
      });
    };
    place();
    const raf = requestAnimationFrame(place);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    const focusTimer = window.setTimeout(() => searchRef.current?.focus(), 0);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(focusTimer);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, filtered.length]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  return (
    <div className="ss-member-picker" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`ss-member-picker-trigger ${open ? 'is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((prev) => !prev)}
      >
        {selected ? (
          <span className="ss-member-picker-value">
            <UserAvatar
              name={selected.name}
              email={selected.email}
              src={selected.avatarSrc}
              size={28}
            />
            <span className="ss-member-picker-copy">
              <span className="ss-member-name">{selected.name}</span>
              <span className="ss-member-sub">{selected.email}</span>
            </span>
          </span>
        ) : (
          <span className="ss-member-picker-placeholder">Choose a member</span>
        )}
        <ChevronDown aria-hidden strokeWidth={2} />
      </button>

      {open
        ? createPortal(
            <div
              ref={menuRef}
              id={listId}
              className="ss-member-picker-menu"
              role="listbox"
              style={placement}
            >
              <label className="ss-member-picker-search">
                <Search aria-hidden strokeWidth={2} />
                <input
                  ref={searchRef}
                  className="ss-member-picker-search-input"
                  placeholder="Search members"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <div className="ss-member-picker-list">
                {filtered.length === 0 ? (
                  <p className="ss-member-picker-empty">No members found</p>
                ) : (
                  filtered.map((member) => {
                    const active = member.id === value;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        className={`ss-member-picker-option ${active ? 'is-active' : ''}`}
                        onClick={() => {
                          onChange(member.id);
                          setOpen(false);
                        }}
                      >
                        <UserAvatar
                          name={member.name}
                          email={member.email}
                          src={member.avatarSrc}
                          size={28}
                        />
                        <span className="ss-member-picker-copy">
                          <span className="ss-member-name">{member.name}</span>
                          <span className="ss-member-sub">{member.email}</span>
                        </span>
                        {active ? (
                          <Check aria-hidden strokeWidth={2.25} />
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
