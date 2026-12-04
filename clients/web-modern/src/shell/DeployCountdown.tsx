import { Rocket } from 'lucide-react';
import { useEffect, useState } from 'react';
import './platform-gates.css';

type DeployCountdownProps = {
  seconds?: number;
  onDone: () => void;
  title?: string;
};

export function DeployCountdown({
  seconds = 3,
  onDone,
  title = 'Soft deploy in progress',
}: DeployCountdownProps) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (left <= 0) {
      const done = window.setTimeout(onDone, 480);
      return () => window.clearTimeout(done);
    }
    const tick = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(tick);
  }, [left, onDone]);

  return (
    <div className="pgate pgate-deploy" role="status" aria-live="polite">
      <div className="pgate-card is-compact">
        <span className="pgate-icon is-accent" aria-hidden>
          <Rocket strokeWidth={2} />
        </span>
        <h2 className="pgate-title is-sm">{title}</h2>
        <p className="pgate-count" aria-hidden={left <= 0}>
          {left > 0 ? left : '✓'}
        </p>
        <p className="pgate-body">
          {left > 0
            ? 'Hold still — polishing the shell.'
            : 'Deployed. Welcome back in.'}
        </p>
      </div>
    </div>
  );
}
