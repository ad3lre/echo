import { Download, Shield, Trash2 } from 'lucide-react';
import { useState } from 'react';

export function DataPrivacySection() {
  const [confirm, setConfirm] = useState(false);
  const [password, setPassword] = useState('');
  const [phrase, setPhrase] = useState('');

  return (
    <div className="cs-stack us-authored">
      <section className="us-card">
        <p className="us-card-title">
          <Shield aria-hidden strokeWidth={2} />
          Your data
        </p>
        <p className="cs-hint">
          Export or remove account data. Live flows require auth; this is the
          demo shell.
        </p>
        <div className="us-toggle-list ss-gap-top">
          <button type="button" className="us-action-row">
            <Download aria-hidden strokeWidth={2.25} />
            <span>
              <strong>Download all my data</strong>
              <span>Export a ZIP of your profile, messages, and media.</span>
            </span>
          </button>

          {!confirm ? (
            <button
              type="button"
              className="us-action-row is-danger"
              onClick={() => setConfirm(true)}
            >
              <Trash2 aria-hidden strokeWidth={2.25} />
              <span>
                <strong>Request account removal</strong>
                <span>Permanently delete your Echo account and data.</span>
              </span>
            </button>
          ) : (
            <div className="cs-danger-card">
              <p className="cs-danger-title">Permanently delete account</p>
              <p className="cs-danger-copy">
                This demo only validates the form. Live deletion requires auth.
              </p>
              <label className="cs-field-label" htmlFor="us-del-pw">
                Password
              </label>
              <input
                id="us-del-pw"
                type="password"
                className="cs-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <label className="cs-field-label" htmlFor="us-del-phrase">
                Type DELETE to confirm
              </label>
              <input
                id="us-del-phrase"
                className="cs-input"
                value={phrase}
                onChange={(e) => setPhrase(e.target.value)}
              />
              <div className="ss-confirm-row ss-gap-top">
                <button
                  type="button"
                  className="cs-btn cs-btn-danger"
                  disabled={!password || phrase !== 'DELETE'}
                  onClick={() => {
                    setConfirm(false);
                    setPassword('');
                    setPhrase('');
                  }}
                >
                  Permanently delete
                </button>
                <button
                  type="button"
                  className="cs-btn cs-btn-ghost"
                  onClick={() => {
                    setConfirm(false);
                    setPassword('');
                    setPhrase('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
