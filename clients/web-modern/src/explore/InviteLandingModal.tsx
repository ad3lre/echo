import { Users, X } from 'lucide-react';
import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { SoftImage } from '../media';
import { formatMemberCount, type ExploreListing } from './demoExplore';
import './explore.css';

type InviteLandingModalProps = {
  open: boolean;
  listing: ExploreListing | null;
  /** Shown when invite code did not resolve. */
  unresolvedCode?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
};

export function InviteLandingModal({
  open,
  listing,
  unresolvedCode = null,
  onConfirm,
  onCancel,
}: InviteLandingModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return createPortal(
    <div className="ilm-root" role="presentation" onClick={onCancel}>
      <div
        className="ilm"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        {listing ? (
          <>
            <div className="ilm-media">
              <SoftImage
                className="ilm-banner"
                src={listing.bannerSrc}
                alt=""
                width={720}
                height={240}
                displaySize={1280}
                draggable={false}
              />
              <span className="ilm-wash" aria-hidden />
              <SoftImage
                className="ilm-icon"
                src={listing.iconSrc}
                alt=""
                width={72}
                height={72}
                displaySize={96}
                draggable={false}
              />
              <button
                type="button"
                className="ilm-close"
                aria-label="Cancel"
                onClick={onCancel}
              >
                <X strokeWidth={2} aria-hidden />
              </button>
            </div>
            <div className="ilm-body">
              <p className="ilm-kicker">You&apos;ve been invited to</p>
              <h2 id={titleId} className="ilm-title">
                {listing.name}
              </h2>
              <p className="ilm-blurb">{listing.blurb}</p>
              <div className="ilm-meta">
                <span>
                  <Users strokeWidth={2} aria-hidden />
                  {formatMemberCount(listing.memberCount)} members
                </span>
                {listing.onlineCount ? (
                  <span className="exv-online">
                    <span className="exv-online-dot" aria-hidden />
                    {formatMemberCount(listing.onlineCount)} online
                  </span>
                ) : null}
              </div>
              <div className="ilm-actions">
                <button
                  type="button"
                  className="asm-btn is-ghost"
                  onClick={onCancel}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="asm-btn is-primary"
                  onClick={onConfirm}
                >
                  {listing.joined ? 'Open server' : 'Confirm join'}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="ilm-body is-empty">
            <button
              type="button"
              className="ilm-close is-inline"
              aria-label="Close"
              onClick={onCancel}
            >
              <X strokeWidth={2} aria-hidden />
            </button>
            <p className="ilm-kicker">Invite</p>
            <h2 id={titleId} className="ilm-title">
              Invite not found
            </h2>
            <p className="ilm-blurb">
              {unresolvedCode
                ? `No demo server matches “${unresolvedCode}”. Try folio, orchid-lab, or kiln-club.`
                : 'This invite link is empty or expired.'}
            </p>
            <div className="ilm-actions">
              <button
                type="button"
                className="asm-btn is-primary"
                onClick={onCancel}
              >
                Back
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
