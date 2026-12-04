import { RefreshCw } from 'lucide-react';
import { publicAsset, SoftImage } from '../media';
import './boot-loading.css';

export type BootPhase = 'idle' | 'loading' | 'error';

type BootLoadingScreenProps = {
  phase?: BootPhase;
  error?: string | null;
  onRetry?: () => void;
  labels?: {
    brand?: string;
    connecting?: string;
    workspace?: string;
    errorTitle?: string;
    retry?: string;
  };
};

export function BootLoadingScreen({
  phase = 'loading',
  error = null,
  onRetry,
  labels,
}: BootLoadingScreenProps) {
  const brand = labels?.brand ?? 'Echo';
  const isError = phase === 'error';
  const status = isError
    ? (labels?.errorTitle ?? 'Couldn’t open Echo')
    : phase === 'idle'
      ? (labels?.connecting ?? 'Starting Echo…')
      : (labels?.workspace ?? 'Loading your workspace…');

  return (
    <div
      className={`shell-boot${isError ? ' is-error' : ''}`}
      role={isError ? 'alertdialog' : 'status'}
      aria-busy={!isError}
      aria-live="polite"
      aria-labelledby="shell-boot-brand"
      aria-describedby="shell-boot-status"
    >
      <div className="shell-boot-atmosphere" aria-hidden>
        <span className="shell-boot-orb is-a" />
        <span className="shell-boot-orb is-b" />
        <span className="shell-boot-ring" />
      </div>

      <div className="shell-boot-card">
        <div className="shell-boot-mark-wrap" aria-hidden>
          <SoftImage
            className="shell-boot-mark"
            src={publicAsset('echo-mark.png')}
            alt=""
            width={72}
            height={72}
            displaySize={96}
            loading="eager"
            fetchPriority="high"
            showMissing={false}
            draggable={false}
          />
          {!isError ? <span className="shell-boot-pulse" /> : null}
        </div>

        <p id="shell-boot-brand" className="shell-boot-brand">
          {brand}
        </p>
        <p id="shell-boot-status" className="shell-boot-status">
          {status}
        </p>
        {isError && error ? <p className="shell-boot-detail">{error}</p> : null}

        {!isError ? (
          <div className="shell-boot-bar" aria-hidden>
            <span className="shell-boot-bar-fill" />
          </div>
        ) : onRetry ? (
          <button type="button" className="shell-boot-retry" onClick={onRetry}>
            <RefreshCw strokeWidth={2.15} aria-hidden />
            {labels?.retry ?? 'Try again'}
          </button>
        ) : null}
      </div>
    </div>
  );
}
