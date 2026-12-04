import { RefreshCw, WifiOff } from 'lucide-react';
import './platform-gates.css';

type ServerDownGateProps = {
  onRetry: () => void;
  title?: string;
  body?: string;
  retryLabel?: string;
};

export function ServerDownGate({
  onRetry,
  title = 'Echo is taking a soft break',
  body = 'We’re refreshing the stage. Your chats will be right here when we’re back.',
  retryLabel = 'Try again',
}: ServerDownGateProps) {
  return (
    <div
      className="pgate"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="pgate-down-title"
    >
      <div className="pgate-card">
        <span className="pgate-orb" aria-hidden />
        <span className="pgate-icon" aria-hidden>
          <WifiOff strokeWidth={2} />
        </span>
        <h1 id="pgate-down-title" className="pgate-title">
          {title}
        </h1>
        <p className="pgate-body">{body}</p>
        <button type="button" className="pgate-cta" onClick={onRetry}>
          <RefreshCw strokeWidth={2.15} aria-hidden />
          {retryLabel}
        </button>
        <p className="pgate-hint">Demo gate — open without ?down=1 to skip.</p>
      </div>
    </div>
  );
}
