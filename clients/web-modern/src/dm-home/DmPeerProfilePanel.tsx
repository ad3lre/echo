import { useEffect, useState } from 'react';
import { PresenceAvatar } from '../avatars';
import { allowDemoFallback } from '../live';
import { SoftImage } from '../media';
import { BioText } from '../profile/BioText';
import { buildExpandedProfile } from '../profile/demoProfiles';
import { useProfile } from '../profile/ProfileContext';
import { readProfileNote, writeProfileNote } from '../profile/notesStorage';
import type { ExpandedProfile } from '../profile/types';
import type { DmConversation } from './types';
import { peerIdForDm } from './openDm';

type DmPeerProfilePanelProps = {
  conversation: DmConversation;
  onClose?: () => void;
};

/**
 * 1:1 DM right rail — Echo DMProfilePanel parity (banner, identity, bio, note,
 * mutual tabs). Expand opens the global full profile modal.
 */
export function DmPeerProfilePanel({ conversation }: DmPeerProfilePanelProps) {
  const { openProfile } = useProfile();
  const demoOk = allowDemoFallback();
  const peerId = peerIdForDm(conversation) ?? conversation.id;
  const [profile, setProfile] = useState<ExpandedProfile | null>(() =>
    demoOk ? buildExpandedProfile(peerId, '@me') : null,
  );
  const [note, setNote] = useState(() => readProfileNote(peerId));
  const [draftNote, setDraftNote] = useState(note);
  const [tab, setTab] = useState<'servers' | 'friends'>('servers');

  useEffect(() => {
    const next = demoOk ? buildExpandedProfile(peerId, '@me') : null;
    setProfile(next);
    const stored = readProfileNote(peerId);
    setNote(stored);
    setDraftNote(stored);
    setTab('servers');
  }, [demoOk, peerId, conversation.id]);

  const safeProfile: ExpandedProfile = profile ?? {
    id: peerId,
    displayName: conversation.name,
    username:
      conversation.username ||
      conversation.name.toLowerCase().replace(/\s+/g, ''),
    email: conversation.email,
    status: conversation.status,
    customStatus: '',
    bio: '',
    joinedAt: 'Recently',
    bannerColor: '#2d3569',
    bannerImage: '',
    avatarSrc: conversation.avatarSrc,
    roleIds: [],
    badges: [],
    serverImageUrl: '',
    serverName: '',
    mutualServers: [],
    mutualFriends: [],
    accountCreatedAt: 'Recently',
  };

  const commitNote = () => {
    setNote(draftNote);
    writeProfileNote(peerId, draftNote);
  };

  const openFull = () => {
    openProfile({
      memberId: peerId,
      serverId: '@me',
      anchor: {
        left: window.innerWidth - 340,
        top: 80,
        right: window.innerWidth - 40,
        bottom: 160,
        width: 300,
        height: 80,
        source: 'generic',
      },
    });
  };

  return (
    <aside
      className="dm-peer"
      aria-label={`${safeProfile.displayName} profile`}
    >
      <div
        className="dm-peer-banner"
        style={
          safeProfile.bannerImage
            ? undefined
            : { background: safeProfile.bannerColor }
        }
      >
        {safeProfile.bannerImage ? (
          <SoftImage
            src={safeProfile.bannerImage}
            alt=""
            displaySize={640}
            loading="eager"
            draggable={false}
          />
        ) : null}
      </div>

      <div className="dm-peer-hero">
        <button
          type="button"
          className="dm-peer-avatar-btn"
          aria-label={`Open full profile for ${safeProfile.displayName}`}
          onClick={openFull}
        >
          <PresenceAvatar
            name={safeProfile.displayName}
            email={safeProfile.email}
            size={72}
            status={safeProfile.status}
            ringColor="var(--bg-members)"
            src={safeProfile.avatarSrc}
          />
        </button>
        {safeProfile.customStatus ? (
          <div className="dm-peer-status-bubble">
            {safeProfile.customStatus}
          </div>
        ) : null}
      </div>

      <div className="dm-peer-scroll">
        <div className="dm-peer-identity">
          <button type="button" className="dm-peer-name" onClick={openFull}>
            {safeProfile.displayName}
          </button>
          <p className="dm-peer-username">@{safeProfile.username}</p>
          <div className="dm-peer-since">
            {safeProfile.serverImageUrl ? (
              <img
                className="dm-peer-since-icon"
                src={safeProfile.serverImageUrl}
                alt=""
              />
            ) : null}
            <span>
              Member since {safeProfile.joinedAt}
              {safeProfile.serverName ? ` · ${safeProfile.serverName}` : ''}
            </span>
          </div>
        </div>

        {safeProfile.bio.trim() ? (
          <section className="dm-peer-section">
            <div className="dm-peer-label">About me</div>
            <BioText className="dm-peer-bio" text={safeProfile.bio} />
          </section>
        ) : null}

        <section className="dm-peer-section">
          <div className="dm-peer-label">Note</div>
          <textarea
            className="dm-peer-note"
            rows={2}
            maxLength={256}
            value={draftNote}
            placeholder="Click to add a note"
            onChange={(event) => setDraftNote(event.target.value)}
            onBlur={commitNote}
          />
        </section>

        <div className="dm-peer-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'servers'}
            className={`dm-peer-tab${tab === 'servers' ? ' is-active' : ''}`}
            onClick={() => setTab('servers')}
          >
            Mutual Servers — {safeProfile.mutualServers.length}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'friends'}
            className={`dm-peer-tab${tab === 'friends' ? ' is-active' : ''}`}
            onClick={() => setTab('friends')}
          >
            Mutual Friends — {safeProfile.mutualFriends.length}
          </button>
        </div>

        {tab === 'servers' ? (
          <ul className="dm-peer-mutual">
            {safeProfile.mutualServers.map((server) => (
              <li key={server.id} className="dm-peer-mutual-row">
                <img
                  className="dm-peer-mutual-icon"
                  src={server.imageUrl}
                  alt=""
                />
                <span>{server.name}</span>
              </li>
            ))}
            {safeProfile.mutualServers.length === 0 ? (
              <li className="dm-peer-mutual-empty">No mutual servers</li>
            ) : null}
          </ul>
        ) : (
          <ul className="dm-peer-mutual">
            {safeProfile.mutualFriends.map((friend) => (
              <li key={friend.id} className="dm-peer-mutual-row">
                <PresenceAvatar
                  name={friend.displayName}
                  email={friend.username}
                  size={28}
                  status={friend.status}
                  ringColor="var(--bg-members)"
                  src={friend.avatarSrc}
                />
                <span className="dm-peer-mutual-copy">
                  <span className="dm-peer-mutual-name">
                    {friend.displayName}
                  </span>
                  <span className="dm-peer-mutual-sub">@{friend.username}</span>
                </span>
              </li>
            ))}
            {safeProfile.mutualFriends.length === 0 ? (
              <li className="dm-peer-mutual-empty">No mutual friends</li>
            ) : null}
          </ul>
        )}
      </div>
    </aside>
  );
}
