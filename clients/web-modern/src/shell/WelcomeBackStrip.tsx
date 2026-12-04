import { Radio, RefreshCw, Sparkles, X } from 'lucide-react';
import type { ReactNode } from 'react';
import './platform-gates.css';

export type ShellStatusKind = 'welcome' | 'connected' | 'reconnecting';

type WelcomeBackStripProps = {
  kind?: ShellStatusKind;
  name?: string;
  onDismiss?: () => void;
  message?: string;
  dismissLabel?: string;
};

function StatusIcon({ kind }: { kind: ShellStatusKind }): ReactNode {
  if (kind === 'reconnecting') {
    return <RefreshCw className="wb-strip-spin" strokeWidth={2.25} />;
  }
  if (kind === 'connected') {
    return <Radio strokeWidth={2.25} />;
  }
  return <Sparkles strokeWidth={2} />;
}

export function WelcomeBackStrip({
  kind = 'welcome',
  name = 'there',
  onDismiss,
  message,
  dismissLabel = 'Dismiss',
}: WelcomeBackStripProps) {
  const copy =
    message ??
    (kind === 'reconnecting'
      ? 'Reconnecting…'
      : kind === 'connected'
        ? 'Connected'
        : `Welcome back, ${name}. Your soft shell is ready.`);

  return (
    <div className={`wb-strip is-${kind}`} role="status" aria-live="polite">
      <span className="wb-strip-icon" aria-hidden>
        <StatusIcon kind={kind} />
      </span>
      <p className="wb-strip-copy">{copy}</p>
      {onDismiss ? (
        <button
          type="button"
          className="wb-strip-dismiss"
          aria-label={dismissLabel}
          onClick={onDismiss}
        >
          <X strokeWidth={2.25} aria-hidden />
        </button>
      ) : (
        <span className="wb-strip-spacer" aria-hidden />
      )}
    </div>
  );
}
