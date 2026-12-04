import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { PresenceAvatar, statusLabel } from '../avatars';
import { dmFriendsList } from './demoData';
import type { DmFriend } from './types';

const MAX_FRIEND_SLOTS = 9; // you + 9 friends

type GroupDMCreateModalProps = {
  open: boolean;
  /** Existing members when adding people to a group (locked). */
  lockedIds?: string[];
  /** Pre-checked friends (e.g. current DM peer). */
  preselectedIds?: string[];
  title?: string;
  subtitle?: string;
  confirmLabel?: string;
  onClose: () => void;
  onSubmit: (payload: { name: string; memberIds: string[] }) => void;
};

export function GroupDMCreateModal({
  open,
  lockedIds = [],
  preselectedIds = [],
  title = 'New group DM',
  subtitle = 'Pick at least two friends. Name is optional.',
  confirmLabel = 'Create group',
  onClose,
  onSubmit,
}: GroupDMCreateModalProps) {
  const friends = useMemo(() => dmFriendsList().filter((f) => !f.pending), []);
  const locked = useMemo(() => new Set(lockedIds), [lockedIds]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const seed = preselectedIds.filter((id) =>
      friends.some((f) => f.id === id),
    );
    setSelectedIds([...new Set([...lockedIds, ...seed])]);
    setGroupName('');
    setError(null);
  }, [open, preselectedIds, lockedIds, friends]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const pickable = friends.filter((f) => !locked.has(f.id));
  const lockedFriends = friends.filter((f) => locked.has(f.id));
  const totalMembers = 1 + selectedIds.length;
  const isAddMode = lockedIds.length > 0;

  const toggle = (id: string) => {
    if (locked.has(id)) return;
    setError(null);
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_FRIEND_SLOTS) return prev;
      return [...prev, id];
    });
  };

  const submit = () => {
    if (isAddMode) {
      const newOnly = selectedIds.filter((id) => !locked.has(id));
      if (newOnly.length === 0) {
        setError('Select at least one friend to add.');
        return;
      }
      onSubmit({ name: groupName.trim(), memberIds: selectedIds });
      onClose();
      return;
    }
    if (totalMembers < 3) {
      setError('Pick at least two friends for a group.');
      return;
    }
    if (totalMembers > MAX_FRIEND_SLOTS + 1) {
      setError(`Groups are capped at ${MAX_FRIEND_SLOTS + 1} people.`);
      return;
    }
    onSubmit({ name: groupName.trim(), memberIds: selectedIds });
    onClose();
  };

  return createPortal(
    <div className="dm-modal-root" role="presentation" onClick={onClose}>
      <div
        className="dm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gdm-create-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="dm-modal-head">
          <h2 id="gdm-create-title" className="dm-modal-title">
            {title}
          </h2>
          <p className="dm-modal-sub">{subtitle}</p>
        </header>

        {!isAddMode ? (
          <div className="dm-modal-field">
            <label className="dm-field-label" htmlFor="gdm-create-name">
              Group name
            </label>
            <input
              id="gdm-create-name"
              className="dm-input is-block"
              placeholder="Optional"
              maxLength={100}
              value={groupName}
              autoFocus
              onChange={(e) => setGroupName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  submit();
                }
              }}
            />
          </div>
        ) : null}

        <div className="dm-modal-field">
          <div className="dm-modal-field-row">
            <span className="dm-field-label">Friends</span>
            <span className="dm-modal-count">
              {selectedIds.length}/{MAX_FRIEND_SLOTS}
            </span>
          </div>

          {lockedFriends.length > 0 ? (
            <ul className="dm-modal-friend-list is-locked">
              {lockedFriends.map((friend) => (
                <FriendPickRow
                  key={`locked-${friend.id}`}
                  friend={friend}
                  selected
                  locked
                  onToggle={() => undefined}
                />
              ))}
            </ul>
          ) : null}

          {pickable.length > 0 ? (
            <ul className="dm-modal-friend-list">
              {pickable.map((friend) => (
                <FriendPickRow
                  key={friend.id}
                  friend={friend}
                  selected={selectedIds.includes(friend.id)}
                  onToggle={() => toggle(friend.id)}
                />
              ))}
            </ul>
          ) : (
            <p className="dm-modal-empty">No more friends to add.</p>
          )}
        </div>

        {error ? (
          <p className="dm-modal-error" role="alert">
            {error}
          </p>
        ) : null}

        <footer className="dm-modal-footer">
          <button
            type="button"
            className="dm-btn dm-btn-ghost"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="dm-btn dm-btn-primary"
            onClick={submit}
          >
            {confirmLabel}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}

function FriendPickRow({
  friend,
  selected,
  locked,
  onToggle,
}: {
  friend: DmFriend;
  selected: boolean;
  locked?: boolean;
  onToggle: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        className={`dm-modal-friend ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}`}
        onClick={onToggle}
        disabled={locked}
        aria-pressed={selected}
      >
        <PresenceAvatar
          name={friend.name}
          email={friend.email}
          size={36}
          status={friend.status}
          ringColor="var(--surface-strong, var(--bg-panel))"
          src={friend.avatarSrc}
        />
        <span className="dm-modal-friend-copy">
          <span className="dm-row-name">{friend.name}</span>
          <span className="dm-row-snippet">
            {locked ? 'Already in group' : statusLabel(friend.status)}
          </span>
        </span>
        <span
          className={`dm-modal-check ${selected ? 'is-on' : ''}`}
          aria-hidden
        >
          {selected ? '✓' : null}
        </span>
      </button>
    </li>
  );
}
