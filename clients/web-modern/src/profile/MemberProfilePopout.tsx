import { MessageCircle, MoreHorizontal, Plus } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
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
import { RoleChip, RoleManagePopout } from './RoleBits';
import type {
  MemberProfile,
  MemberRole,
  PopoutAnchor,
  RoleGroup,
} from './types';
import './member-profile.css';

type MemberProfilePopoutProps = {
  open: boolean;
  profile: MemberProfile | null;
  anchor: PopoutAnchor | null;
  note: string;
  serverRoles: MemberRole[];
  roleGroups: RoleGroup[];
  assignedRoleIds: string[];
  /** Live RBAC: canAssignRoles / canManageRoles from role-ui-bootstrap. */
  canManageRoles?: boolean;
  onClose: () => void;
  onNoteChange: (note: string) => void;
  onToggleRole: (roleId: string) => void;
  onOpenFull: () => void;
  onMessage: (draft?: string) => void;
};

const ROLE_PREVIEW = 5;

export function MemberProfilePopout({
  open,
  profile,
  anchor,
  note,
  serverRoles,
  roleGroups,
  assignedRoleIds,
  canManageRoles: canManageRolesProp,
  onClose,
  onNoteChange,
  onToggleRole,
  onOpenFull,
  onMessage,
}: MemberProfilePopoutProps) {
  const panelRef = useRef<HTMLElement>(null);
  const [placement, setPlacement] = useState<CSSProperties>({});
  const [side, setSide] = useState<'left' | 'right'>('right');
  const [noteOpen, setNoteOpen] = useState(false);
  const [draftNote, setDraftNote] = useState(note);
  const [rolesExpanded, setRolesExpanded] = useState(false);
  const [rolePanelOpen, setRolePanelOpen] = useState(false);
  const [quickDm, setQuickDm] = useState('');
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [modAction, setModAction] = useState<ModerationAction | null>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const overflowRef = useRef<HTMLDivElement>(null);

  const displayedRoles = useMemo(
    () => serverRoles.filter((role) => assignedRoleIds.includes(role.id)),
    [serverRoles, assignedRoleIds],
  );

  useEffect(() => {
    if (!open) {
      setNoteOpen(false);
      setRolesExpanded(false);
      setRolePanelOpen(false);
      setQuickDm('');
      setOverflowOpen(false);
      setReportOpen(false);
      setModAction(null);
      return;
    }
    setDraftNote(note);
  }, [open, note, profile?.id]);

  useEffect(() => {
    if (!overflowOpen) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && overflowRef.current?.contains(target)) return;
      setOverflowOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [overflowOpen]);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const width = Math.min(308, window.innerWidth - 32);
      const padding = 12;
      const gap = anchor?.source === 'member-list' ? 8 : 12;
      const height = panelRef.current?.offsetHeight ?? 420;

      if (!anchor) {
        setPlacement({
          left: Math.max(padding, (window.innerWidth - width) / 2),
          top: Math.max(padding, (window.innerHeight - height) / 2),
          width,
          maxHeight: window.innerHeight - padding * 2,
        });
        setSide('right');
        return;
      }

      const spaceRight = window.innerWidth - anchor.right - padding;
      const spaceLeft = anchor.left - padding;
      let nextSide: 'left' | 'right' =
        anchor.source === 'member-list' ? 'left' : 'right';
      if (
        nextSide === 'left' &&
        spaceLeft < width + gap &&
        spaceRight >= width + gap
      ) {
        nextSide = 'right';
      }
      if (
        nextSide === 'right' &&
        spaceRight < width + gap &&
        spaceLeft >= width + gap
      ) {
        nextSide = 'left';
      }
      setSide(nextSide);

      const left =
        nextSide === 'right'
          ? Math.min(anchor.right + gap, window.innerWidth - width - padding)
          : Math.max(padding, anchor.left - width - gap);

      let top =
        anchor.source === 'member-list'
          ? anchor.top - 44
          : anchor.source === 'chat-name'
            ? anchor.top - 42
            : anchor.top - 24;
      const maxH = Math.min(height, window.innerHeight - padding * 2);
      top = Math.max(
        padding,
        Math.min(top, window.innerHeight - maxH - padding),
      );

      setPlacement({
        left,
        top,
        width,
        maxHeight: window.innerHeight - top - padding,
      });
    };
    place();
    const raf = requestAnimationFrame(place);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, anchor, displayedRoles.length, noteOpen, rolePanelOpen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (rolePanelOpen) {
        setRolePanelOpen(false);
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, rolePanelOpen]);

  useEffect(() => {
    if (!noteOpen) return;
    const field = noteRef.current;
    if (!field) return;
    field.focus();
    field.style.height = '0px';
    field.style.height = `${Math.min(field.scrollHeight, 120)}px`;
  }, [noteOpen, draftNote]);

  if (!open || !profile) return null;

  const rolesToShow = rolesExpanded
    ? displayedRoles
    : displayedRoles.slice(0, ROLE_PREVIEW);
  const overflow = Math.max(0, displayedRoles.length - ROLE_PREVIEW);
  const isSelf = profile.id === 'self';
  // Live: explicit capability. Demo: role groups seeded ⇒ manage chrome.
  const canManageRoles =
    canManageRolesProp ?? (roleGroups.length > 0 && serverRoles.length > 0);
  const voiceActivity = voiceActivityForMember(profile.id);

  const commitNote = () => {
    onNoteChange(draftNote);
    if (!draftNote.trim()) setNoteOpen(false);
  };

  return createPortal(
    <div
      className="mp-root"
      role="presentation"
      onClick={() => {
        setRolePanelOpen(false);
        onClose();
      }}
    >
      <article
        ref={panelRef}
        className={`mp-popout mp-popout--${side}`}
        style={placement}
        role="dialog"
        aria-label={`${profile.displayName} profile`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mp-surface">
          <header className="mp-header">
            <div
              className="mp-banner"
              style={
                profile.bannerImage
                  ? undefined
                  : { background: profile.bannerColor }
              }
            >
              {profile.bannerImage ? (
                <SoftImage
                  className="mp-banner-img"
                  src={profile.bannerImage}
                  alt=""
                  displaySize={640}
                  loading="eager"
                  draggable={false}
                />
              ) : null}
              <div className="mp-banner-actions">
                {!isSelf ? (
                  <div className="mp-banner-more-wrap" ref={overflowRef}>
                    <button
                      type="button"
                      className={`mp-banner-btn ${overflowOpen ? 'is-open' : ''}`}
                      aria-label="More actions"
                      aria-haspopup="menu"
                      aria-expanded={overflowOpen}
                      title="More"
                      onClick={() => setOverflowOpen((prev) => !prev)}
                    >
                      <MoreHorizontal strokeWidth={2} />
                    </button>
                    {overflowOpen ? (
                      <div className="mp-banner-menu" role="menu">
                        <button
                          type="button"
                          role="menuitem"
                          className="mp-banner-menu-item"
                          onClick={() => {
                            setOverflowOpen(false);
                            setReportOpen(true);
                          }}
                        >
                          Report
                        </button>
                        <div className="mp-banner-menu-sep" role="separator" />
                        {(['timeout', 'kick', 'ban'] as ModerationAction[]).map(
                          (action) => (
                            <button
                              key={action}
                              type="button"
                              role="menuitem"
                              className={`mp-banner-menu-item ${action === 'ban' ? 'is-danger' : ''}`}
                              onClick={() => {
                                setOverflowOpen(false);
                                setModAction(action);
                              }}
                            >
                              {MODERATION_ACTION_LABEL[action]}
                            </button>
                          ),
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="mp-hero">
              <button
                type="button"
                className="mp-avatar-btn"
                aria-label="Open full profile"
                onClick={onOpenFull}
              >
                <PresenceAvatar
                  name={profile.displayName}
                  email={profile.email}
                  size={64}
                  status={profile.status}
                  ringColor="var(--mp-surface)"
                  src={profile.avatarSrc}
                />
              </button>
              {profile.customStatus ? (
                <div className="mp-status-bubble" title={profile.customStatus}>
                  {profile.customStatus}
                </div>
              ) : null}
            </div>
          </header>

          <div className="mp-scroll">
            <div className="mp-body">
              <div className="mp-identity">
                <div className="mp-name-row">
                  <h3 className="mp-display-name">{profile.displayName}</h3>
                  {profile.badges?.map((badge) => (
                    <span key={badge} className="mp-badge">
                      {badge}
                    </span>
                  ))}
                </div>
                <p className="mp-username">@{profile.username}</p>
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
                <BioText className="mp-bio" text={profile.bio} />
              ) : null}

              {voiceActivity ? (
                <ProfileVoiceActivity activity={voiceActivity} />
              ) : null}

              {!isSelf ? (
                <section className="mp-section">
                  {noteOpen || note.trim() ? (
                    <>
                      <div className="mp-section-label">Note</div>
                      <textarea
                        ref={noteRef}
                        className="mp-note-input"
                        rows={1}
                        maxLength={256}
                        value={draftNote}
                        placeholder="+"
                        onChange={(event) => setDraftNote(event.target.value)}
                        onBlur={commitNote}
                      />
                    </>
                  ) : (
                    <button
                      type="button"
                      className="mp-note-compact"
                      onClick={() => setNoteOpen(true)}
                    >
                      <span className="mp-section-label">Note</span>
                      <span className="mp-note-hint">+</span>
                    </button>
                  )}
                </section>
              ) : null}

              <section className="mp-section">
                <div className="mp-section-label">Roles</div>
                <div className="mp-roles">
                  {rolesToShow.map((role) => (
                    <RoleChip key={role.id} role={role} />
                  ))}
                  {overflow > 0 && !rolesExpanded ? (
                    <button
                      type="button"
                      className="mp-role-overflow"
                      onClick={() => setRolesExpanded(true)}
                    >
                      +{overflow}
                    </button>
                  ) : null}
                  {rolesExpanded && overflow > 0 ? (
                    <button
                      type="button"
                      className="mp-role-overflow"
                      onClick={() => setRolesExpanded(false)}
                    >
                      Less
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="mp-role-add"
                    disabled={!canManageRoles}
                    title={
                      canManageRoles
                        ? 'Add role'
                        : 'No role groups in this server'
                    }
                    aria-expanded={rolePanelOpen}
                    onClick={() => {
                      if (!canManageRoles) return;
                      setRolePanelOpen((value) => !value);
                    }}
                  >
                    <Plus strokeWidth={2.25} />
                    Add Role
                  </button>
                </div>
              </section>

              {!isSelf ? (
                <section className="mp-quick-dm">
                  <form
                    className="mp-quick-dm-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const draft = quickDm.trim();
                      if (!draft) return;
                      setQuickDm('');
                      onMessage(draft);
                    }}
                  >
                    <input
                      className="mp-quick-dm-input"
                      value={quickDm}
                      placeholder={`Message @${profile.username}`}
                      maxLength={2000}
                      onChange={(event) => setQuickDm(event.target.value)}
                    />
                    <button
                      type="submit"
                      className="mp-quick-dm-send"
                      disabled={!quickDm.trim()}
                      aria-label="Send message"
                    >
                      <MessageCircle strokeWidth={2} />
                    </button>
                  </form>
                </section>
              ) : null}
            </div>
          </div>
        </div>
      </article>

      <RoleManagePopout
        open={rolePanelOpen && canManageRoles}
        profileRef={panelRef}
        displayName={profile.displayName}
        roles={serverRoles}
        groups={roleGroups}
        assignedRoleIds={assignedRoleIds}
        onToggle={onToggleRole}
        onClose={() => setRolePanelOpen(false)}
      />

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
