import { Link2, X } from 'lucide-react';
import { DiscordMark } from '../../brand/DiscordMark';
import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from '../../toast';
import type { PatchProps } from './shared';

type OAuthProvider = 'discord' | 'google';

type SoftOAuthModalProps = {
  open: boolean;
  provider: OAuthProvider;
  onClose: () => void;
  onConfirm: () => void;
};

function SoftOAuthModal({
  open,
  provider,
  onClose,
  onConfirm,
}: SoftOAuthModalProps) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setBusy(false);
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const label = provider === 'discord' ? 'Discord' : 'Google';
  const scopes =
    provider === 'discord'
      ? ['identify', 'email', 'guilds.join (optional)']
      : ['openid', 'email', 'profile'];

  return createPortal(
    <div className="us-oauth-root" role="presentation" onClick={onClose}>
      <div
        className="us-oauth-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="us-oauth-head">
          <p id={titleId} className="us-oauth-title">
            Connect {label}
          </p>
          <button
            type="button"
            className="us-oauth-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X strokeWidth={2.25} />
          </button>
        </div>
        <p className="us-oauth-body">
          Soft OAuth demo — confirming links {label} on this device only. No
          tokens leave the shell.
        </p>
        <ul className="us-oauth-scopes">
          {scopes.map((scope) => (
            <li key={scope}>{scope}</li>
          ))}
        </ul>
        <div className="us-oauth-actions">
          <button
            type="button"
            className="cs-btn cs-btn-ghost ss-btn-sm"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="cs-btn cs-btn-primary ss-btn-sm"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              window.setTimeout(() => {
                onConfirm();
                setBusy(false);
              }, 420);
            }}
          >
            {busy ? 'Connecting…' : `Authorize ${label}`}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function DiscordSection({ draft, onPatch }: PatchProps) {
  const [oauthOpen, setOauthOpen] = useState(false);

  return (
    <div className="cs-stack us-authored">
      {draft.discordLinked ? (
        <section className="us-card">
          <p className="us-card-title">
            <DiscordMark size={16} tone="blurple" />
            Discord linked
          </p>
          <p className="cs-hint">
            Display name, username, and email can be imported into Echo.
          </p>
          <dl className="us-detail-grid ss-gap-top">
            <div>
              <dt>Username</dt>
              <dd>@{draft.username}</dd>
            </div>
            <div>
              <dt>Email shared</dt>
              <dd>{draft.email}</dd>
            </div>
          </dl>
          <div className="ss-confirm-row ss-gap-top">
            <button
              type="button"
              className="cs-btn cs-btn-primary"
              onClick={() => {
                onPatch({
                  displayName: draft.displayName,
                  bio: draft.bio,
                });
                toast('Discord profile imported', 'success');
              }}
            >
              Import profile into Echo
            </button>
            <button
              type="button"
              className="cs-btn cs-btn-danger"
              onClick={() => {
                onPatch({ discordLinked: false });
                toast('Discord disconnected', 'info');
              }}
            >
              Disconnect Discord
            </button>
          </div>
        </section>
      ) : (
        <section className="us-card">
          <p className="us-card-title">
            <DiscordMark size={16} tone="blurple" />
            Connect Discord
          </p>
          <p className="cs-hint">
            Link for profile import and a consistent identity across apps.
          </p>
          <div className="us-card-actions">
            <button
              type="button"
              className="cs-btn cs-btn-primary ss-btn-icon"
              onClick={() => setOauthOpen(true)}
            >
              <Link2 aria-hidden strokeWidth={2.25} />
              Connect Discord
            </button>
          </div>
        </section>
      )}
      <p className="ss-note">
        Echo never posts to Discord without an explicit action from you. OAuth
        scopes and merge details match the live Discord link panel.
      </p>
      <SoftOAuthModal
        open={oauthOpen}
        provider="discord"
        onClose={() => setOauthOpen(false)}
        onConfirm={() => {
          onPatch({ discordLinked: true });
          setOauthOpen(false);
          toast('Discord linked', 'success');
        }}
      />
    </div>
  );
}

export function GoogleSection({ draft, onPatch }: PatchProps) {
  const [oauthOpen, setOauthOpen] = useState(false);

  return (
    <div className="cs-stack us-authored">
      {draft.googleLinked ? (
        <section className="us-card">
          <p className="us-card-title">
            <Link2 aria-hidden strokeWidth={2} />
            Google linked
          </p>
          <dl className="us-detail-grid ss-gap-top">
            <div>
              <dt>Email</dt>
              <dd>{draft.email}</dd>
            </div>
            <div>
              <dt>Account ID</dt>
              <dd>google-demo-48291</dd>
            </div>
          </dl>
          <div className="us-card-actions">
            <button
              type="button"
              className="cs-btn cs-btn-danger"
              onClick={() => {
                onPatch({ googleLinked: false });
                toast('Google disconnected', 'info');
              }}
            >
              Disconnect Google
            </button>
          </div>
        </section>
      ) : (
        <section className="us-card">
          <p className="us-card-title">
            <Link2 aria-hidden strokeWidth={2} />
            Link Google account
          </p>
          <p className="cs-hint">Used for sign-in across Echo.</p>
          <div className="us-card-actions">
            <button
              type="button"
              className="cs-btn cs-btn-primary"
              onClick={() => setOauthOpen(true)}
            >
              Link Google account
            </button>
          </div>
        </section>
      )}
      <p className="ss-note">Google is used for sign-in on Echo.</p>
      <SoftOAuthModal
        open={oauthOpen}
        provider="google"
        onClose={() => setOauthOpen(false)}
        onConfirm={() => {
          onPatch({ googleLinked: true });
          setOauthOpen(false);
          toast('Google linked', 'success');
        }}
      />
    </div>
  );
}
