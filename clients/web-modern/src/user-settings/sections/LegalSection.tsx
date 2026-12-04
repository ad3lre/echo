import { useState } from 'react';

const LEGAL_TABS = [
  {
    id: 'privacy',
    label: 'Privacy',
    body: `Echo Privacy Policy (demo)

We collect account details you provide, messages you send, and basic device metadata needed to run the service.

We don’t sell personal data. Server owners can see membership and moderation metadata for their communities.

Contact trust@echo.local for privacy requests.`,
  },
  {
    id: 'terms',
    label: 'Terms',
    body: `Echo Terms of Service (demo)

By using Echo you agree to follow community guidelines, respect other members, and not abuse the platform.

Accounts may be limited for spam, harassment, or security risk.

This demo document is illustrative only.`,
  },
  {
    id: 'community',
    label: 'Guidelines',
    body: `Community guidelines (demo)

Be respectful. No harassment, hate, or illegal content.
Don’t spam invites or scam links.
Report abuse from Settings → Report abuse.`,
  },
  {
    id: 'attr',
    label: 'Attributions',
    body: `Attributions (demo)

Icons: Lucide
Avatars: boring-avatars
Emoji: Twemoji
Built as a soft Echo shell prototype.`,
  },
] as const;

const FORMAT_TABS = [
  {
    id: 'md',
    label: 'Markdown',
    body: `**bold**  *italic*  ~~strike~~  ||spoiler||
\`inline code\`
\`\`\`
code block
\`\`\`
> quote
- lists`,
  },
  {
    id: 'math',
    label: 'Math',
    body: `Inline: $E = mc^2$
Block:
$$
\\int_0^1 x^2 \\, dx = \\tfrac{1}{3}
$$`,
  },
] as const;

function DocTabs({
  tabs,
}: {
  tabs: ReadonlyArray<{ id: string; label: string; body: string }>;
}) {
  const [tab, setTab] = useState(tabs[0].id);
  const active = tabs.find((t) => t.id === tab) ?? tabs[0];
  return (
    <div className="cs-stack">
      <div className="ss-tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`ss-tab ${tab === t.id ? 'is-active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <pre className="us-doc-panel">{active.body}</pre>
    </div>
  );
}

export function LegalSection() {
  return <DocTabs tabs={LEGAL_TABS} />;
}

export function FormattingGuideSection() {
  return <DocTabs tabs={FORMAT_TABS} />;
}

export function ReportAbuseSection() {
  const [sent, setSent] = useState(false);
  const [reason, setReason] = useState('spam');
  const [details, setDetails] = useState('');

  return (
    <div className="cs-stack">
      <p className="ss-note">
        Reports go to Echo Trust &amp; Safety. This demo records locally only.
      </p>
      {sent ? (
        <div className="ss-empty">
          <h4>Report submitted</h4>
          <p>Thanks — a human will review when the live pipeline ships.</p>
          <div className="ss-empty-action">
            <button
              type="button"
              className="cs-btn cs-btn-ghost"
              onClick={() => {
                setSent(false);
                setDetails('');
              }}
            >
              Submit another
            </button>
          </div>
        </div>
      ) : (
        <>
          <div>
            <p className="cs-field-label">Reason</p>
            <div className="ss-segmented" role="radiogroup" aria-label="Reason">
              {(
                [
                  ['spam', 'Spam'],
                  ['harassment', 'Harassment'],
                  ['other', 'Other'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={reason === id}
                  className={`ss-segmented-item ${reason === id ? 'is-active' : ''}`}
                  onClick={() => setReason(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="cs-field-label" htmlFor="us-report">
              Details
            </label>
            <textarea
              id="us-report"
              className="cs-textarea"
              rows={5}
              value={details}
              placeholder="What happened? Include usernames or message links if you can."
              onChange={(e) => setDetails(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="cs-btn cs-btn-primary"
            disabled={details.trim().length < 8}
            onClick={() => setSent(true)}
          >
            Submit report
          </button>
        </>
      )}
    </div>
  );
}

export function LogOutSection({ onLogOut }: { onLogOut: () => void }) {
  return (
    <div className="cs-stack">
      <div className="cs-danger-card">
        <p className="cs-danger-title">Log out</p>
        <p className="cs-danger-copy">
          End this session on this device. You can sign in again anytime. In
          this demo shell, logging out simply closes settings.
        </p>
        <button
          type="button"
          className="cs-btn cs-btn-danger"
          onClick={onLogOut}
        >
          Log out
        </button>
      </div>
    </div>
  );
}
