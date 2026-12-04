import { ArrowLeft, Fingerprint, KeyRound } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { publicAsset, SoftImage } from '../media';
import './welcome.css';

const SUPPORT_EMAIL = 'support@app-echo.net';

type AuthView = 'welcome' | 'login' | 'register' | 'passkey';

type WelcomeGateProps = {
  onEnter: (opts?: { viaPasskey?: boolean }) => void;
  labels?: {
    passkeyContinue?: string;
    passkeyWaiting?: string;
    passkeySuccess?: string;
  };
};

export function WelcomeGate({ onEnter, labels }: WelcomeGateProps) {
  const [view, setView] = useState<AuthView>('welcome');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [passkeyPhase, setPasskeyPhase] = useState<
    'idle' | 'waiting' | 'success'
  >('idle');
  const formId = useId();

  const enter = (viaPasskey = false) => {
    setBusy(true);
    window.setTimeout(() => {
      onEnter({ viaPasskey });
      setBusy(false);
    }, 280);
  };

  const onLogin = (event: FormEvent) => {
    event.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Enter your Echo username or email, and password.');
      return;
    }
    setError(null);
    enter();
  };

  const onRegister = (event: FormEvent) => {
    event.preventDefault();
    if (!displayName.trim() || !email.trim() || !password.trim()) {
      setError('Fill in display name, email, and password to continue.');
      return;
    }
    setError(null);
    enter();
  };

  const startPasskey = () => {
    setError(null);
    setView('passkey');
    setPasskeyPhase('waiting');
    window.setTimeout(() => {
      setPasskeyPhase('success');
      window.setTimeout(() => enter(true), 520);
    }, 1100);
  };

  return (
    <div className="wg" role="region" aria-label="Sign in">
      <div className="wg-shell">
        <section className="wg-hero" aria-label="Welcome">
          <div className="wg-hero-atmosphere" aria-hidden>
            <span className="wg-orb wg-orb-a" />
            <span className="wg-orb wg-orb-b" />
            <span className="wg-orb wg-orb-c" />
            <div className="wg-hero-logo-bg">
              <SoftImage
                className="wg-hero-logo-img"
                src={publicAsset('echo-rounded-logo.png')}
                alt=""
                displaySize={640}
                showMissing={false}
                draggable={false}
              />
            </div>
            <span className="wg-hero-scrim" />
          </div>

          <header className="wg-hero-copy">
            <p className="wg-eyebrow">Echo</p>
            <h1 className="wg-title">Welcome back</h1>
            <p className="wg-sub">Pick up where you left off.</p>
          </header>

          <p className="wg-support">
            Support, legal, or other concerns:{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </p>
        </section>

        <aside className="wg-panel" aria-labelledby={`${formId}-heading`}>
          <div className="wg-narrow-head" aria-hidden>
            <p className="wg-eyebrow">Echo</p>
            <h1 className="wg-narrow-title">Welcome back</h1>
            <p className="wg-narrow-sub">Pick up where you left off.</p>
          </div>

          <div className="wg-panel-stack">
            {view === 'welcome' ? (
              <div className="wg-view" key="welcome">
                <h2 id={`${formId}-heading`} className="wg-sr-only">
                  Sign in or create an account
                </h2>
                <button
                  type="button"
                  className="wg-echo-cta"
                  onClick={() => {
                    setError(null);
                    setView('login');
                  }}
                >
                  <SoftImage
                    className="wg-echo-cta-glyph"
                    src={publicAsset('echo-rounded-logo.png')}
                    alt=""
                    displaySize={64}
                    showMissing={false}
                    draggable={false}
                  />
                  <span>Login with Echo</span>
                  <SoftImage
                    className="wg-echo-cta-accent"
                    src={publicAsset('echo-rounded-logo.png')}
                    alt=""
                    displaySize={128}
                    showMissing={false}
                    draggable={false}
                  />
                </button>
                <button
                  type="button"
                  className="wg-btn wg-btn-passkey"
                  onClick={startPasskey}
                >
                  <Fingerprint strokeWidth={2.1} aria-hidden />
                  <span>
                    {labels?.passkeyContinue ?? 'Continue with passkey'}
                  </span>
                </button>
                <button
                  type="button"
                  className="wg-btn wg-btn-secondary"
                  onClick={() => {
                    setError(null);
                    setView('register');
                  }}
                >
                  Create an account
                </button>
                <p className="wg-legal">
                  By continuing you agree to our Terms and Privacy policy.
                </p>
                <p className="wg-preview">
                  Preview mode: connect the full app to sign in.
                </p>
              </div>
            ) : null}

            {view === 'passkey' ? (
              <div className="wg-view wg-passkey" key="passkey">
                <header className="wg-nav">
                  <button
                    type="button"
                    className="wg-back"
                    aria-label="Back"
                    disabled={passkeyPhase !== 'waiting'}
                    onClick={() => {
                      setPasskeyPhase('idle');
                      setView('welcome');
                    }}
                  >
                    <ArrowLeft strokeWidth={2.25} />
                  </button>
                  <h2 id={`${formId}-heading`} className="wg-nav-title">
                    Passkey
                  </h2>
                  <span className="wg-back is-ghost" aria-hidden />
                </header>

                <div
                  className={`wg-passkey-ceremony is-${passkeyPhase}`}
                  role="status"
                  aria-live="polite"
                >
                  <span className="wg-passkey-glyph" aria-hidden>
                    {passkeyPhase === 'success' ? (
                      <KeyRound strokeWidth={2} />
                    ) : (
                      <Fingerprint strokeWidth={2} />
                    )}
                  </span>
                  <p className="wg-passkey-title">
                    {passkeyPhase === 'success'
                      ? (labels?.passkeySuccess ?? 'Passkey verified')
                      : (labels?.passkeyWaiting ?? 'Touch your passkey…')}
                  </p>
                  <p className="wg-passkey-sub">
                    Soft sign-in ceremony with passkey-style flow.
                  </p>
                  <span className="wg-passkey-bar" aria-hidden />
                </div>
              </div>
            ) : null}

            {view === 'login' ? (
              <form className="wg-view" key="login" onSubmit={onLogin}>
                <header className="wg-nav">
                  <button
                    type="button"
                    className="wg-back"
                    aria-label="Back"
                    onClick={() => {
                      setError(null);
                      setView('welcome');
                    }}
                  >
                    <ArrowLeft strokeWidth={2.25} />
                  </button>
                  <h2 id={`${formId}-heading`} className="wg-nav-title">
                    Log in
                  </h2>
                  <span className="wg-back is-ghost" aria-hidden />
                </header>

                <label className="wg-field">
                  <span>Email or username</span>
                  <input
                    autoComplete="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="you@echo.chat"
                  />
                </label>
                <label className="wg-field">
                  <span>Password</span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••"
                  />
                </label>

                {error ? <p className="wg-error">{error}</p> : null}

                <button
                  type="submit"
                  className="wg-btn wg-btn-primary"
                  disabled={busy}
                >
                  {busy ? 'Signing in…' : 'Sign in'}
                </button>
                <button
                  type="button"
                  className="wg-btn wg-btn-passkey"
                  onClick={startPasskey}
                  disabled={busy}
                >
                  <Fingerprint strokeWidth={2.1} aria-hidden />
                  <span>
                    {labels?.passkeyContinue ?? 'Continue with passkey'}
                  </span>
                </button>
                <button
                  type="button"
                  className="wg-text-link"
                  onClick={() => {
                    setError(null);
                    setView('register');
                  }}
                >
                  New to Echo? Create an account
                </button>
              </form>
            ) : null}

            {view === 'register' ? (
              <form className="wg-view" key="register" onSubmit={onRegister}>
                <header className="wg-nav">
                  <button
                    type="button"
                    className="wg-back"
                    aria-label="Back"
                    onClick={() => {
                      setError(null);
                      setView('welcome');
                    }}
                  >
                    <ArrowLeft strokeWidth={2.25} />
                  </button>
                  <h2 id={`${formId}-heading`} className="wg-nav-title">
                    Create an account
                  </h2>
                  <span className="wg-back is-ghost" aria-hidden />
                </header>

                <label className="wg-field">
                  <span>Display name</span>
                  <input
                    autoComplete="nickname"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    placeholder="Your name"
                  />
                </label>
                <label className="wg-field">
                  <span>Email</span>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@echo.chat"
                  />
                </label>
                <label className="wg-field">
                  <span>Password</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••"
                  />
                </label>

                {error ? <p className="wg-error">{error}</p> : null}

                <button
                  type="submit"
                  className="wg-btn wg-btn-primary"
                  disabled={busy}
                >
                  {busy ? 'Creating…' : 'Create account'}
                </button>
                <button
                  type="button"
                  className="wg-text-link"
                  onClick={() => {
                    setError(null);
                    setView('login');
                  }}
                >
                  Already have one? Log in
                </button>
              </form>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
