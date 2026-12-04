import {
  Fingerprint,
  KeyRound,
  Mail,
  MonitorSmartphone,
  Phone,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { toast } from '../../toast';
import type { PatchProps } from './shared';

const DEMO_SESSIONS = [
  { id: 's1', label: 'Echo Web · Chrome', detail: 'This device · Active now' },
  { id: 's2', label: 'Echo Desktop · macOS', detail: '2 hours ago' },
  { id: 's3', label: 'Echo iOS · iPhone', detail: 'Yesterday' },
];

const DEMO_TOTP_SECRET = 'JBSWY3DPEHPK3PXP';
const DEMO_PHONE_CODE = '482913';
const DEMO_TOTP_CODE = '839201';

function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!user || !domain) return email;
  if (user.length <= 2) return `••@${domain}`;
  return `${user.slice(0, 2)}${'•'.repeat(Math.min(6, user.length - 2))}@${domain}`;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `•••• ••${digits.slice(-2)}`;
}

type PhoneStep = 'idle' | 'enter' | 'code';
type TwoFactorStep = 'idle' | 'setup' | 'verify';

export function AccountSection({ draft, onPatch }: PatchProps) {
  const [locked, setLocked] = useState(true);
  const [editingEmail, setEditingEmail] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [sessions, setSessions] = useState(DEMO_SESSIONS);
  const [passkeys] = useState([{ id: 'pk1', label: 'MacBook Touch ID' }]);
  const [disableConfirm, setDisableConfirm] = useState(false);

  const [phoneStep, setPhoneStep] = useState<PhoneStep>('idle');
  const [phoneDraft, setPhoneDraft] = useState(draft.phone || '');
  const [phoneCode, setPhoneCode] = useState('');

  const [twoFactorStep, setTwoFactorStep] = useState<TwoFactorStep>('idle');
  const [totpCode, setTotpCode] = useState('');

  const finishEdit = () => {
    setLocked(true);
    setEditingEmail(false);
    setPasswordOpen(false);
    setPhoneStep('idle');
    setTwoFactorStep('idle');
  };

  const resetPhoneFlow = () => {
    setPhoneStep('idle');
    setPhoneCode('');
    setPhoneDraft(draft.phone || '');
  };

  const resetTwoFactorFlow = () => {
    setTwoFactorStep('idle');
    setTotpCode('');
  };

  return (
    <div className="cs-stack us-authored">
      <section className="us-card">
        <div className="us-card-head">
          <div className="us-card-head-copy">
            <p className="us-card-title">
              <ShieldCheck aria-hidden strokeWidth={2} />
              Account security
            </p>
            <p className="cs-hint">
              Contact details stay masked until you unlock. Changes are
              demo-local until auth ships.
            </p>
          </div>
          <div className="ss-confirm-row">
            {locked ? (
              <button
                type="button"
                className="cs-btn cs-btn-primary ss-btn-sm"
                onClick={() => setLocked(false)}
              >
                Edit account
              </button>
            ) : (
              <button
                type="button"
                className="cs-btn cs-btn-primary ss-btn-sm"
                onClick={finishEdit}
              >
                Done
              </button>
            )}
          </div>
        </div>

        <div className="us-field-stack">
          <AccountField
            icon={<Mail strokeWidth={2} aria-hidden />}
            label="Email address"
            badge={draft.emailVerified ? 'Verified' : 'Unverified'}
            badgeTone={draft.emailVerified ? 'ok' : 'warn'}
          >
            {editingEmail && !locked ? (
              <input
                type="email"
                className="cs-input"
                value={draft.email}
                autoFocus
                onChange={(e) => onPatch({ email: e.target.value })}
                onBlur={() => setEditingEmail(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === 'Escape') {
                    setEditingEmail(false);
                  }
                }}
              />
            ) : (
              <button
                type="button"
                className={`us-reveal-row ${locked ? 'is-locked' : ''}`}
                onClick={() => {
                  if (!locked) setEditingEmail(true);
                }}
              >
                <span>{locked ? maskEmail(draft.email) : draft.email}</span>
                {!locked ? <span className="us-reveal-hint">Edit</span> : null}
              </button>
            )}
            {!draft.emailVerified ? (
              <button
                type="button"
                className="us-text-btn"
                onClick={() => onPatch({ emailVerified: true })}
              >
                Resend verification
              </button>
            ) : null}
          </AccountField>

          <AccountField
            icon={<Phone strokeWidth={2} aria-hidden />}
            label="Phone number"
            badge={
              draft.phoneVerified
                ? 'Verified'
                : draft.phone
                  ? 'Unverified'
                  : undefined
            }
            badgeTone={draft.phoneVerified ? 'ok' : 'warn'}
          >
            {phoneStep === 'enter' && !locked ? (
              <div className="us-inline-form">
                <input
                  type="tel"
                  className="cs-input"
                  placeholder="+1 555 010 4829"
                  value={phoneDraft}
                  autoFocus
                  onChange={(e) => setPhoneDraft(e.target.value)}
                />
                <p className="cs-hint">
                  Demo only — we won’t text a real code. Use{' '}
                  <code className="us-code-chip">{DEMO_PHONE_CODE}</code> next.
                </p>
                <div className="ss-confirm-row">
                  <button
                    type="button"
                    className="cs-btn cs-btn-primary ss-btn-sm"
                    disabled={phoneDraft.replace(/\D/g, '').length < 7}
                    onClick={() => {
                      setPhoneStep('code');
                      setPhoneCode('');
                      toast('Verification code sent (demo)', 'info');
                    }}
                  >
                    Send code
                  </button>
                  <button
                    type="button"
                    className="cs-btn cs-btn-ghost ss-btn-sm"
                    onClick={resetPhoneFlow}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : phoneStep === 'code' && !locked ? (
              <div className="us-inline-form">
                <input
                  type="text"
                  className="cs-input"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6-digit code"
                  value={phoneCode}
                  maxLength={6}
                  autoFocus
                  onChange={(e) =>
                    setPhoneCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                />
                <p className="cs-hint">
                  Enter <code className="us-code-chip">{DEMO_PHONE_CODE}</code>{' '}
                  to verify.
                </p>
                <div className="ss-confirm-row">
                  <button
                    type="button"
                    className="cs-btn cs-btn-primary ss-btn-sm"
                    disabled={phoneCode.length < 6}
                    onClick={() => {
                      if (phoneCode !== DEMO_PHONE_CODE) {
                        toast(
                          'That code doesn’t match — try the demo code',
                          'warning',
                        );
                        return;
                      }
                      onPatch({
                        phone: phoneDraft.trim(),
                        phoneVerified: true,
                      });
                      resetPhoneFlow();
                      toast('Phone verified', 'success');
                    }}
                  >
                    Verify phone
                  </button>
                  <button
                    type="button"
                    className="cs-btn cs-btn-ghost ss-btn-sm"
                    onClick={() => setPhoneStep('enter')}
                  >
                    Back
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className={`us-reveal-row ${locked ? 'is-locked' : ''}`}
                  disabled={locked}
                  onClick={() => {
                    if (locked) return;
                    setPhoneDraft(draft.phone || '');
                    setPhoneStep('enter');
                  }}
                >
                  <span>
                    {locked
                      ? draft.phone
                        ? maskPhone(draft.phone)
                        : '••••'
                      : draft.phone || 'Add a phone number'}
                  </span>
                  {!locked ? (
                    <span className="us-reveal-hint">
                      {draft.phoneVerified ? 'Change' : 'Add'}
                    </span>
                  ) : null}
                </button>
                {draft.phoneVerified && !locked ? (
                  <button
                    type="button"
                    className="us-text-btn"
                    onClick={() => {
                      onPatch({ phone: '', phoneVerified: false });
                      toast('Phone removed', 'info');
                    }}
                  >
                    Remove phone
                  </button>
                ) : null}
              </>
            )}
          </AccountField>

          <AccountField
            icon={<KeyRound strokeWidth={2} aria-hidden />}
            label="Password"
          >
            {passwordOpen && !locked ? (
              <div className="us-inline-form">
                <input
                  type="password"
                  className="cs-input"
                  placeholder="Current password"
                  value={passwords.current}
                  onChange={(e) =>
                    setPasswords({ ...passwords, current: e.target.value })
                  }
                />
                <input
                  type="password"
                  className="cs-input"
                  placeholder="New password"
                  value={passwords.next}
                  onChange={(e) =>
                    setPasswords({ ...passwords, next: e.target.value })
                  }
                />
                <input
                  type="password"
                  className="cs-input"
                  placeholder="Confirm password"
                  value={passwords.confirm}
                  onChange={(e) =>
                    setPasswords({ ...passwords, confirm: e.target.value })
                  }
                />
                <div className="ss-confirm-row">
                  <button
                    type="button"
                    className="cs-btn cs-btn-primary ss-btn-sm"
                    disabled={
                      !passwords.current ||
                      passwords.next.length < 8 ||
                      passwords.next !== passwords.confirm
                    }
                    onClick={() => {
                      setPasswords({ current: '', next: '', confirm: '' });
                      setPasswordOpen(false);
                      toast('Password updated (demo)', 'success');
                    }}
                  >
                    Update password
                  </button>
                  <button
                    type="button"
                    className="cs-btn cs-btn-ghost ss-btn-sm"
                    onClick={() => setPasswordOpen(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className={`us-reveal-row ${locked ? 'is-locked' : ''}`}
                disabled={locked}
                onClick={() => setPasswordOpen(true)}
              >
                <span>••••••••••••</span>
                {!locked ? (
                  <span className="us-reveal-hint">Change</span>
                ) : null}
              </button>
            )}
          </AccountField>
        </div>
      </section>

      <section className="us-card">
        <p className="us-card-title">
          <ShieldAlert aria-hidden strokeWidth={2} />
          Two-factor authentication
        </p>
        {draft.twoFactorEnabled && twoFactorStep === 'idle' ? (
          <div className="us-card-actions ss-gap-top">
            <span className="us-status-pill is-ok">Enabled</span>
            <button
              type="button"
              className="cs-btn cs-btn-ghost ss-btn-sm"
              onClick={() => {
                onPatch({ twoFactorEnabled: false });
                toast('2FA disabled', 'info');
              }}
            >
              Disable 2FA
            </button>
          </div>
        ) : twoFactorStep === 'setup' ? (
          <div className="us-inline-form ss-gap-top">
            <p className="cs-hint">
              Scan this placeholder with an authenticator app, or enter the
              secret manually.
            </p>
            <div className="us-totp-row">
              <div className="us-totp-qr" aria-hidden>
                <span className="us-totp-qr-grid" />
                <span className="us-totp-qr-label">QR</span>
              </div>
              <div className="us-totp-secret">
                <p className="cs-field-label">Secret</p>
                <code className="us-code-chip is-block">
                  {DEMO_TOTP_SECRET}
                </code>
                <button
                  type="button"
                  className="us-text-btn"
                  onClick={() => {
                    void navigator.clipboard?.writeText(DEMO_TOTP_SECRET);
                    toast('Secret copied', 'info');
                  }}
                >
                  Copy secret
                </button>
              </div>
            </div>
            <div className="ss-confirm-row">
              <button
                type="button"
                className="cs-btn cs-btn-primary ss-btn-sm"
                onClick={() => {
                  setTwoFactorStep('verify');
                  setTotpCode('');
                }}
              >
                Continue
              </button>
              <button
                type="button"
                className="cs-btn cs-btn-ghost ss-btn-sm"
                onClick={resetTwoFactorFlow}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : twoFactorStep === 'verify' ? (
          <div className="us-inline-form ss-gap-top">
            <label className="cs-field-label" htmlFor="us-totp-code">
              Authenticator code
            </label>
            <input
              id="us-totp-code"
              type="text"
              className="cs-input"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6-digit code"
              value={totpCode}
              maxLength={6}
              autoFocus
              onChange={(e) =>
                setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
              }
            />
            <p className="cs-hint">
              Demo verify with{' '}
              <code className="us-code-chip">{DEMO_TOTP_CODE}</code>.
            </p>
            <div className="ss-confirm-row">
              <button
                type="button"
                className="cs-btn cs-btn-primary ss-btn-sm"
                disabled={totpCode.length < 6}
                onClick={() => {
                  if (totpCode !== DEMO_TOTP_CODE) {
                    toast(
                      'That code doesn’t match — try the demo code',
                      'warning',
                    );
                    return;
                  }
                  onPatch({ twoFactorEnabled: true });
                  resetTwoFactorFlow();
                  toast('2FA enabled', 'success');
                }}
              >
                Enable 2FA
              </button>
              <button
                type="button"
                className="cs-btn cs-btn-ghost ss-btn-sm"
                onClick={() => setTwoFactorStep('setup')}
              >
                Back
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="cs-hint ss-gap-top">
              Soft TOTP setup — secret and codes stay local to this shell.
            </p>
            <div className="us-card-actions">
              <button
                type="button"
                className="cs-btn cs-btn-primary ss-btn-sm"
                onClick={() => setTwoFactorStep('setup')}
              >
                Enable 2FA
              </button>
            </div>
          </>
        )}
      </section>

      <section className="us-card">
        <p className="us-card-title">
          <Fingerprint aria-hidden strokeWidth={2} />
          Passkeys
        </p>
        <ul className="us-dense-list">
          {passkeys.map((pk) => (
            <li key={pk.id} className="us-dense-row">
              <span>{pk.label}</span>
              <span className="ss-soon-chip">Soon</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="cs-btn cs-btn-ghost ss-btn-sm ss-gap-top"
          disabled
        >
          Add passkey
        </button>
      </section>

      <section className="us-card">
        <p className="us-card-title">
          <MonitorSmartphone aria-hidden strokeWidth={2} />
          Active sessions
        </p>
        <ul className="us-dense-list">
          {sessions.map((session) => (
            <li key={session.id} className="us-dense-row">
              <div className="ss-grow">
                <span className="ss-member-name">{session.label}</span>
                <span className="ss-member-sub">{session.detail}</span>
              </div>
              {session.id !== 's1' ? (
                <button
                  type="button"
                  className="cs-btn cs-btn-ghost ss-btn-sm"
                  onClick={() =>
                    setSessions((rows) =>
                      rows.filter((row) => row.id !== session.id),
                    )
                  }
                >
                  Revoke
                </button>
              ) : (
                <span className="cs-type-chip">Current</span>
              )}
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="cs-btn cs-btn-ghost ss-btn-sm ss-gap-top"
          onClick={() =>
            setSessions((rows) => rows.filter((row) => row.id === 's1'))
          }
        >
          Sign out everywhere else
        </button>
      </section>

      <section className="cs-danger-card">
        <p className="cs-danger-title">Disable account</p>
        <p className="cs-danger-copy">
          Temporarily disable your account. Permanent deletion lives under Data
          &amp; Privacy.
        </p>
        {disableConfirm ? (
          <div className="ss-confirm-row">
            <button
              type="button"
              className="cs-btn cs-btn-danger"
              onClick={() => setDisableConfirm(false)}
            >
              Confirm disable
            </button>
            <button
              type="button"
              className="cs-btn cs-btn-ghost"
              onClick={() => setDisableConfirm(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="cs-btn cs-btn-danger"
            onClick={() => setDisableConfirm(true)}
          >
            Disable account
          </button>
        )}
      </section>
    </div>
  );
}

function AccountField({
  icon,
  label,
  badge,
  badgeTone,
  children,
}: {
  icon: ReactNode;
  label: string;
  badge?: string;
  badgeTone?: 'ok' | 'warn';
  children: ReactNode;
}) {
  return (
    <div className="us-account-field">
      <div className="us-account-field-label">
        <span className="us-account-field-icon">{icon}</span>
        <span>{label}</span>
        {badge ? (
          <span className={`us-status-pill is-${badgeTone ?? 'ok'}`}>
            {badge}
          </span>
        ) : null}
      </div>
      <div className="us-account-field-body">{children}</div>
    </div>
  );
}
