import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from '../toast';
import { REPORT_REASON_OPTIONS, type ReportReasonId } from './moderationCopy';
import './safety.css';

export type ReportModalProps = {
  open: boolean;
  /** Display name of the reported user or message author. */
  targetLabel: string;
  /** Optional context line, e.g. “Message in #chat”. */
  contextLabel?: string;
  onClose: () => void;
  onSubmit?: (payload: { reason: ReportReasonId; details: string }) => void;
};

export function ReportModal({
  open,
  targetLabel,
  contextLabel,
  onClose,
  onSubmit,
}: ReportModalProps) {
  const titleId = useId();
  const detailsId = useId();
  const [reason, setReason] = useState<ReportReasonId>('spam');
  const [details, setDetails] = useState('');

  useEffect(() => {
    if (!open) return;
    setReason('spam');
    setDetails('');
  }, [open, targetLabel]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const canSubmit = details.trim().length >= 8;

  const submit = () => {
    if (!canSubmit) return;
    const payload = { reason, details: details.trim() };
    onSubmit?.(payload);
    toast('Report submitted — thanks for looking out', 'success', {
      subtitle: `About ${targetLabel}`,
    });
    onClose();
  };

  return createPortal(
    <div className="sf-root" role="presentation" onClick={onClose}>
      <div
        className="sf-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} className="sf-title">
          Report {targetLabel}
        </h2>
        <p className="sf-sub">
          {contextLabel
            ? contextLabel
            : 'Reports go to Echo Trust & Safety. This demo records locally only.'}
        </p>

        <div className="sf-stack">
          <div>
            <p className="sf-label" id={`${titleId}-reason`}>
              Reason
            </p>
            <div
              className="sf-chips"
              role="radiogroup"
              aria-labelledby={`${titleId}-reason`}
            >
              {REPORT_REASON_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={reason === option.id}
                  className={`sf-chip ${reason === option.id ? 'is-active' : ''}`}
                  onClick={() => setReason(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="sf-label" htmlFor={detailsId}>
              Details
            </label>
            <textarea
              id={detailsId}
              className="sf-textarea"
              value={details}
              placeholder="What happened? Include usernames or message links if you can."
              onChange={(event) => setDetails(event.target.value)}
            />
          </div>

          <div className="sf-actions">
            <button
              type="button"
              className="sf-btn sf-btn-ghost"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="sf-btn sf-btn-primary"
              disabled={!canSubmit}
              onClick={submit}
            >
              Submit report
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
