import { MessageSquare, UserPlus, Users } from 'lucide-react';
import { Switch, type PatchProps } from './shared';

export function FriendsSection({ draft, onPatch }: PatchProps) {
  return (
    <div className="cs-stack us-authored">
      <section className="us-card">
        <p className="us-card-title">
          <Users aria-hidden strokeWidth={2} />
          Requests &amp; reachability
        </p>
        <p className="cs-hint">
          Who can add you and how strangers reach you in DMs. Sound and desktop
          alerts live under Sounds and Notifications.
        </p>
        <div className="us-toggle-list ss-gap-top">
          <div className="us-toggle-row">
            <span className="us-toggle-main">
              <span className="us-toggle-icon">
                <UserPlus strokeWidth={2} aria-hidden />
              </span>
              <span className="us-toggle-copy">
                <span className="us-toggle-title">Friend requests</span>
                <span className="us-toggle-hint">
                  Allow people to send you friend requests.
                </span>
              </span>
            </span>
            <Switch
              label="Friend requests"
              on={draft.friendRequests}
              onToggle={() =>
                onPatch({ friendRequests: !draft.friendRequests })
              }
            />
          </div>
          <div className="us-toggle-row">
            <span className="us-toggle-main">
              <span className="us-toggle-icon">
                <MessageSquare strokeWidth={2} aria-hidden />
              </span>
              <span className="us-toggle-copy">
                <span className="us-toggle-title">Message requests</span>
                <span className="us-toggle-hint">
                  Filter DMs from people who aren’t friends yet.
                </span>
              </span>
            </span>
            <Switch
              label="Message requests"
              on={draft.allowMessages}
              onToggle={() => onPatch({ allowMessages: !draft.allowMessages })}
            />
          </div>
          <div className="us-toggle-row">
            <span className="us-toggle-main">
              <span className="us-toggle-icon">
                <Users strokeWidth={2} aria-hidden />
              </span>
              <span className="us-toggle-copy">
                <span className="us-toggle-title">Show last online</span>
                <span className="us-toggle-hint">
                  Friends can see when you were last active.
                </span>
              </span>
            </span>
            <Switch
              label="Show last online"
              on={draft.showLastOnline}
              onToggle={() =>
                onPatch({ showLastOnline: !draft.showLastOnline })
              }
            />
          </div>
        </div>
      </section>
    </div>
  );
}
