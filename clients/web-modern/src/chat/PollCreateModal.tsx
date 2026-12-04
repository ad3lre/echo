import { Plus, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SoftSelect } from '../ui/SoftSelect';
import { createPollDraft } from './polls';
import type { PollData } from './types';

type PollCreateModalProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (poll: PollData) => void;
};

const DURATION_OPTIONS = [
  { value: '', label: 'No time limit' },
  { value: '5', label: '5 minutes' },
  { value: '15', label: '15 minutes' },
  { value: '60', label: '1 hour' },
  { value: '1440', label: '1 day' },
  { value: '10080', label: '1 week' },
];

function freshOptions(): string[] {
  return ['', ''];
}

export function PollCreateModal({
  open,
  onClose,
  onCreate,
}: PollCreateModalProps) {
  const titleId = useId();
  const questionRef = useRef<HTMLInputElement>(null);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(freshOptions);
  const [duration, setDuration] = useState('');
  const [anonymous, setAnonymous] = useState(false);

  useEffect(() => {
    if (!open) return;
    setQuestion('');
    setOptions(freshOptions());
    setDuration('');
    setAnonymous(false);
    queueMicrotask(() => questionRef.current?.focus());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const validOptions = options.map((row) => row.trim()).filter(Boolean);
  const canSubmit = question.trim().length > 0 && validOptions.length >= 2;

  const submit = () => {
    if (!canSubmit) return;
    const mins = duration ? Number(duration) : 0;
    const endsAt =
      Number.isFinite(mins) && mins > 0
        ? new Date(Date.now() + mins * 60_000).toISOString()
        : undefined;
    onCreate(
      createPollDraft(question, validOptions, {
        endsAt,
        anonymous: anonymous || undefined,
      }),
    );
    onClose();
  };

  return createPortal(
    <div className="ch-modal-root" role="presentation" onClick={onClose}>
      <div
        className="ch-modal ch-poll-create"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="ch-modal-head">
          <div>
            <h2 id={titleId} className="ch-modal-title">
              Create poll
            </h2>
            <p className="ch-modal-sub">
              Soft question, clear options — votes stay local for now.
            </p>
          </div>
          <button
            type="button"
            className="ch-modal-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X strokeWidth={2.25} />
          </button>
        </div>

        <label className="ch-modal-field">
          <span className="ch-modal-label">Question</span>
          <input
            ref={questionRef}
            className="ch-modal-input"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="What should we decide?"
            maxLength={200}
          />
        </label>

        <div className="ch-modal-field">
          <span className="ch-modal-label">Options</span>
          <div className="ch-poll-create-options">
            {options.map((option, index) => (
              <div key={index} className="ch-poll-create-option-row">
                <input
                  className="ch-modal-input"
                  value={option}
                  onChange={(event) => {
                    const next = [...options];
                    next[index] = event.target.value;
                    setOptions(next);
                  }}
                  placeholder={`Option ${index + 1}`}
                  maxLength={100}
                />
                {options.length > 2 ? (
                  <button
                    type="button"
                    className="ch-modal-icon-btn"
                    aria-label={`Remove option ${index + 1}`}
                    onClick={() =>
                      setOptions((current) =>
                        current.filter((_, row) => row !== index),
                      )
                    }
                  >
                    <X strokeWidth={2.25} />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
          {options.length < 8 ? (
            <button
              type="button"
              className="ch-poll-create-add"
              onClick={() => setOptions((current) => [...current, ''])}
            >
              <Plus strokeWidth={2.25} aria-hidden />
              Add option
            </button>
          ) : null}
        </div>

        <label className="ch-modal-field">
          <span className="ch-modal-label">Duration</span>
          <SoftSelect
            value={duration}
            options={DURATION_OPTIONS}
            onChange={setDuration}
            aria-label="Poll duration"
          />
        </label>

        <label className="ch-poll-create-anon">
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(event) => setAnonymous(event.target.checked)}
          />
          <span>Anonymous votes</span>
        </label>

        <div className="ch-modal-footer">
          <button type="button" className="ch-modal-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="ch-modal-btn is-primary"
            disabled={!canSubmit}
            onClick={submit}
          >
            Create poll
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
