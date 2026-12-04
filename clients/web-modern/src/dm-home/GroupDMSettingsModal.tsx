import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { PresenceAvatar, UserAvatar } from '../avatars';
import { publicAsset } from '../media';
import type { DmConversation, DmParticipant } from './types';

type GroupDMSettingsModalProps = {
  open: boolean;
  conversation: DmConversation;
  onClose: () => void;
  onSave: (payload: { name: string }) => void;
  onLeave: () => void;
  onRemoveMember: (memberId: string) => void;
  onAddMembers: () => void;
};

export function GroupDMSettingsModal({
  open,
  conversation,
  onClose,
  onSave,
  onLeave,
  onRemoveMember,
  onAddMembers,
}: GroupDMSettingsModalProps) {
  const [draftName, setDraftName] = useState(conversation.name);

  useEffect(() => {
    if (!open) return;
    setDraftName(conversation.name);
  }, [open, conversation.name, conversation.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const members = conversation.members ?? [];

  const save = () => {
    const next = draftName.trim() || conversation.name;
    onSave({ name: next });
    onClose();
  };

  return createPortal(
    <div className="dm-modal-root" role="presentation" onClick={onClose}>
      <div
        className="dm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gdm-settings-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="dm-modal-head">
          <h2 id="gdm-settings-title" className="dm-modal-title">
            Group settings
          </h2>
          <p className="dm-modal-sub">
            Rename this group, manage members, or leave.
          </p>
        </header>

        <div className="dm-modal-identity">
          <span className="dm-modal-identity-face" aria-hidden>
            {members[0] ? (
              <UserAvatar
                name={members[0].name}
                email={members[0].email}
                size={56}
                src={members[0].avatarSrc}
              />
            ) : (
              <UserAvatar
                name={conversation.name}
                email={conversation.email}
                size={56}
              />
            )}
          </span>
          <div className="dm-modal-field is-grow">
            <label className="dm-field-label" htmlFor="gdm-settings-name">
              Group name
            </label>
            <input
              id="gdm-settings-name"
              className="dm-input is-block"
              maxLength={100}
              value={draftName}
              autoFocus
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  save();
                }
              }}
            />
          </div>
        </div>

        <div className="dm-modal-field">
          <div className="dm-modal-field-row">
            <span className="dm-field-label">
              Members · {members.length + 1}
            </span>
            <button
              type="button"
              className="dm-modal-text-btn"
              onClick={() => {
                onClose();
                onAddMembers();
              }}
            >
              Add people
            </button>
          </div>
          <ul className="dm-modal-member-list">
            <li className="dm-modal-member">
              <PresenceAvatar
                name="You"
                email="you"
                size={32}
                status="ONLINE"
                ringColor="var(--surface-strong, var(--bg-panel))"
                src={publicAsset('profile-self.jpg')}
              />
              <span className="dm-modal-friend-copy">
                <span className="dm-row-name">You</span>
                <span className="dm-row-snippet">You</span>
              </span>
            </li>
            {members.map((member: DmParticipant) => (
              <li key={member.id} className="dm-modal-member">
                <PresenceAvatar
                  name={member.name}
                  email={member.email}
                  size={32}
                  status={member.status}
                  ringColor="var(--surface-strong, var(--bg-panel))"
                  src={member.avatarSrc}
                />
                <span className="dm-modal-friend-copy">
                  <span className="dm-row-name">{member.name}</span>
                  <span className="dm-row-snippet">@{member.username}</span>
                </span>
                <button
                  type="button"
                  className="dm-modal-text-btn is-danger"
                  onClick={() => onRemoveMember(member.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          className="dm-modal-leave"
          onClick={() => {
            onLeave();
            onClose();
          }}
        >
          Leave group
        </button>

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
            onClick={save}
          >
            Save
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
