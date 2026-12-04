import { MessageCircle, MoreHorizontal, UserPlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PresenceAvatar } from '../avatars';
import { SoftImage } from '../media';
import {
  MODERATION_ACTION_LABEL,
  ModerationActionModal,
  ReportModal,
  type ModerationAction,
} from '../safety';
import { voiceActivityForMember } from '../voice/demoVoice';
import { BioText } from './BioText';
import { ProfileVoiceActivity } from './ProfileVoiceActivity';
import type { ExpandedProfile } from './types';
import './member-profile.css';

type ExpandedProfileModalProps = {
  open: boolean;
  profile: ExpandedProfile | null;
  note: string;
  onClose: () => void;
  onNoteChange: (note: string) => void;
  onMessage: () => void;
  onOpenServer?: (serverId: string) => void;
  onOpenFriend?: (memberId: string) => void;
};

type TabId = 'servers' | 'friends';

export function ExpandedProfileModal({
  open,
  profile,
  note,
  onClose,
  onNoteChange,
  onMessage,
  onOpenServer,
  onOpenFriend,
}: ExpandedProfileModalProps) {
  const [tab, setTab] = useState<TabId>('servers');
  const [draftNote, setDraftNote] = useState(note);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [modAction, setModAction] = useState<ModerationAction | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setTab('servers');
      setMenuOpen(false);
      setReportOpen(false);
      setModAction(null);
      return;
    }
    setDraftNote(note);
  }, [open, note, profile?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && menuRef.current?.contains(target)) return;
      setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [menuOpen]);

  if (!open || !profile) return null;

  const isSelf = profile.id === 'self';
  const voiceActivity = voiceActivityForMember(profile.id);

  return createPortal(
    <div className="mp-full-root" role="presentation" onClick={onClose}>
      <article
        className="mp-full"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mp-full-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mp-full-layout">
          <div className="mp-full-left">
            <div
              className="mp-full-banner"
              style={
                profile.bannerImage
                  ? undefined
                  : { background: profile.bannerColor }
              }
            >
              {profile.bannerImage ? (
                <SoftImage
                  src={profile.bannerImage}
                  alt=""
                  displaySize={1280}
                  loading="eager"
                  fetchPriority="high"
                  draggable={false}
                />
              ) : null}
            </div>

            <div className="mp-full-hero">
              <PresenceAvatar
                name={profile.displayName}
                email={profile.email}
                size={80}
                status={profile.status}
                ringColor="var(--mp-surface)"
                src={profile.avatarSrc}
              />
              {profile.customStatus ? (
                <div className="mp-status-bubble is-full">
                  {profile.customStatus}
                </div>
              ) : null}
            </div>

            <div className="mp-full-left-scroll">
              <div className="mp-full-identity">
                <div className="mp-full-head-row">
                  <div className="mp-full-head-primary">
                    <div className="mp-name-row">
                      <h2 id="mp-full-title" className="mp-full-name">
                        {profile.displayName}
                      </h2>
                      {profile.badges?.map((badge) => (
                        <span key={badge} className="mp-badge">
                          {badge}
                        </span>
                      ))}
                    </div>
                    <p className="mp-username">@{profile.username}</p>
                  </div>

                  {!isSelf ? (
                    <div className="mp-full-head-actions">
                      <button
                        type="button"
                        className="mp-full-icon-btn"
                        aria-label="Message"
                        title="Message"
                        onClick={onMessage}
                      >
                        <MessageCircle strokeWidth={2} aria-hidden />
                      </button>
                      <button
                        type="button"
                        className="mp-full-friend-btn"
                        aria-label="Add friend"
                        title="Add friend"
                      >
                        <UserPlus strokeWidth={2} aria-hidden />
                        <span>Add friend</span>
                      </button>
                      <div className="mp-full-more-wrap" ref={menuRef}>
                        <button
                          type="button"
                          className={`mp-full-icon-btn ${menuOpen ? 'is-open' : ''}`}
                          aria-label="More actions"
                          aria-haspopup="menu"
                          aria-expanded={menuOpen}
                          title="More"
                          onClick={() => setMenuOpen((prev) => !prev)}
                        >
                          <MoreHorizontal strokeWidth={2} aria-hidden />
                        </button>
                        {menuOpen ? (
                          <div className="mp-full-menu" role="menu">
                            <button
                              type="button"
                              role="menuitem"
                              className="mp-full-menu-item"
                              onClick={() => {
                                setMenuOpen(false);
                                onMessage();
                              }}
                            >
                              Message
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              className="mp-full-menu-item"
                              onClick={() => {
                                void navigator.clipboard?.writeText(
                                  profile.username,
                                );
                                setMenuOpen(false);
                              }}
                            >
                              Copy username
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              className="mp-full-menu-item"
                              onClick={() => {
                                setMenuOpen(false);
                                setReportOpen(true);
                              }}
                            >
                              Report
                            </button>
                            {(
                              ['timeout', 'kick', 'ban'] as ModerationAction[]
                            ).map((action) => (
                              <button
                                key={action}
                                type="button"
                                role="menuitem"
                                className={`mp-full-menu-item ${action === 'ban' ? 'is-danger' : ''}`}
                                onClick={() => {
                                  setMenuOpen(false);
                                  setModAction(action);
                                }}
                              >
                                {MODERATION_ACTION_LABEL[action]}
                              </button>
                            ))}
                            <button
                              type="button"
                              role="menuitem"
                              className="mp-full-menu-item is-danger"
                              onClick={() => setMenuOpen(false)}
                            >
                              Block
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="mp-since">
                  {profile.serverImageUrl ? (
                    <img
                      className="mp-since-icon"
                      src={profile.serverImageUrl}
                      alt=""
                    />
                  ) : null}
                  <span>
                    Member since {profile.joinedAt}
                    {profile.serverName ? ` · ${profile.serverName}` : ''}
                  </span>
                </div>
              </div>

              {profile.bio.trim() ? (
                <section className="mp-section">
                  <div className="mp-section-label">About me</div>
                  <BioText className="mp-bio" text={profile.bio} />
                </section>
              ) : null}

              {voiceActivity ? (
                <ProfileVoiceActivity activity={voiceActivity} variant="full" />
              ) : null}

              {!isSelf ? (
                <section className="mp-section">
                  <div className="mp-section-label">Note</div>
                  <textarea
                    className="mp-note-input"
                    rows={2}
                    maxLength={256}
                    value={draftNote}
                    placeholder="+"
                    onChange={(event) => setDraftNote(event.target.value)}
                    onBlur={() => onNoteChange(draftNote)}
                  />
                </section>
              ) : null}
            </div>
          </div>

          <div className="mp-full-right">
            <div className="mp-full-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'servers'}
                className={`mp-full-tab ${tab === 'servers' ? 'is-active' : ''}`}
                onClick={() => setTab('servers')}
              >
                Mutual Servers
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'friends'}
                className={`mp-full-tab ${tab === 'friends' ? 'is-active' : ''}`}
                onClick={() => setTab('friends')}
              >
                Mutual Friends
              </button>
              <button
                type="button"
                className="mp-full-close"
                aria-label="Close profile"
                onClick={onClose}
              >
                <X strokeWidth={2.25} aria-hidden />
              </button>
            </div>

            {tab === 'servers' ? (
              <ul className="mp-mutual-list">
                {profile.mutualServers.map((server) => (
                  <li key={server.id}>
                    <button
                      type="button"
                      className="mp-mutual-row"
                      onClick={() => onOpenServer?.(server.id)}
                    >
                      <img
                        className="mp-mutual-icon"
                        src={server.imageUrl}
                        alt=""
                      />
                      <span className="mp-mutual-name">{server.name}</span>
                    </button>
                  </li>
                ))}
                {profile.mutualServers.length === 0 ? (
                  <li className="mp-mutual-empty">No mutual servers</li>
                ) : null}
              </ul>
            ) : (
              <ul className="mp-mutual-list">
                {profile.mutualFriends.map((friend) => (
                  <li key={friend.id}>
                    <button
                      type="button"
                      className="mp-mutual-row"
                      onClick={() => onOpenFriend?.(friend.id)}
                    >
                      <PresenceAvatar
                        name={friend.displayName}
                        email={friend.username}
                        size={32}
                        status={friend.status}
                        ringColor="var(--mp-surface)"
                        src={friend.avatarSrc}
                      />
                      <span className="mp-mutual-copy">
                        <span className="mp-mutual-name">
                          {friend.displayName}
                        </span>
                        <span className="mp-mutual-sub">
                          @{friend.username}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
                {profile.mutualFriends.length === 0 ? (
                  <li className="mp-mutual-empty">No mutual friends</li>
                ) : null}
              </ul>
            )}
          </div>
        </div>
      </article>

      <ReportModal
        open={reportOpen}
        targetLabel={profile.displayName}
        contextLabel={`Member profile · @${profile.username}`}
        onClose={() => setReportOpen(false)}
      />
      <ModerationActionModal
        open={modAction != null}
        action={modAction}
        memberName={profile.displayName}
        onClose={() => setModAction(null)}
      />
    </div>,
    document.body,
  );
}
