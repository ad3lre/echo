import {
  ClipboardList,
  FileText,
  Globe2,
  Lock,
  Plus,
  UserPlus,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { ServerJoinMode } from '../types';
import { EmptyState } from './controls';
import { Switch } from './shared';
import type { PatchSectionProps } from './SecuritySection';

const MODES: Array<{
  value: ServerJoinMode;
  label: string;
  hint: string;
  icon: ReactNode;
}> = [
  {
    value: 'public',
    label: 'Public',
    hint: 'Anyone can find and join this server.',
    icon: <Globe2 strokeWidth={2} aria-hidden />,
  },
  {
    value: 'invite',
    label: 'Invite only',
    hint: 'Visible in discovery, but joining needs an invite.',
    icon: <UserPlus strokeWidth={2} aria-hidden />,
  },
  {
    value: 'private',
    label: 'Private',
    hint: 'Hidden from discovery. Only direct invites work.',
    icon: <Lock strokeWidth={2} aria-hidden />,
  },
];

const QUESTION_TYPES = [
  { id: 'short', label: 'Short text' },
  { id: 'long', label: 'Long text' },
  { id: 'choice', label: 'Multiple choice' },
  { id: 'file', label: 'Attachment' },
] as const;

export function AccessSection({
  draft,
  canManage,
  onPatch,
}: PatchSectionProps) {
  const questions = draft.applicationQuestions;
  const setQuestions = (next: string[]) =>
    onPatch({ applicationQuestions: next });
  const [newQuestion, setNewQuestion] = useState('');
  const [questionType, setQuestionType] =
    useState<(typeof QUESTION_TYPES)[number]['id']>('short');

  const addQuestion = () => {
    const text = newQuestion.trim();
    if (!text) return;
    setQuestions([...questions, text]);
    setNewQuestion('');
  };

  const activeHint =
    MODES.find((mode) => mode.value === draft.joinMode)?.hint ?? '';

  return (
    <div className="cs-stack ss-soft-stack">
      <section>
        <p className="ss-overview-subtitle">Who can join</p>
        <p className="cs-hint">
          Pick how open this community is. Big clear goals, one choice at a
          time.
        </p>
        <div
          className="ss-access-modes"
          role="radiogroup"
          aria-label="Join mode"
        >
          {MODES.map((mode) => {
            const active = draft.joinMode === mode.value;
            return (
              <button
                key={mode.value}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={!canManage}
                className={`ss-access-mode ${active ? 'is-active' : ''}`}
                onClick={() =>
                  onPatch({
                    joinMode: mode.value,
                    publicDiscoverable: mode.value !== 'private',
                  })
                }
              >
                <span className="ss-access-mode-icon">{mode.icon}</span>
                <span className="ss-access-mode-label">{mode.label}</span>
              </button>
            );
          })}
        </div>
        <p className="cs-hint ss-gap-top">{activeHint}</p>
      </section>

      <section className="ss-soft-panel">
        <p className="ss-overview-subtitle">
          <ClipboardList aria-hidden strokeWidth={2} />
          Join applications
        </p>
        <p className="cs-hint">
          Gate joins behind short answers when you want a quieter community.
        </p>
        <div className="ss-soft-toggles ss-gap-top">
          <div className="ss-soft-toggle">
            <span className="ss-toggle-copy">
              <span className="ss-toggle-title">Require applications</span>
              <span className="ss-toggle-hint">
                Applicants answer questions and wait for approval.
              </span>
            </span>
            <Switch
              label="Require applications"
              on={draft.applicationsEnabled}
              disabled={!canManage}
              onToggle={() =>
                onPatch({ applicationsEnabled: !draft.applicationsEnabled })
              }
            />
          </div>
        </div>

        {draft.applicationsEnabled ? (
          <div className="ss-gap-top">
            <p className="ss-soft-label">Question types</p>
            <div className="ss-access-type-row">
              {QUESTION_TYPES.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  className={`ss-access-type ${questionType === type.id ? 'is-active' : ''}`}
                  disabled={!canManage || type.id !== 'short'}
                  onClick={() => setQuestionType(type.id)}
                  title={
                    type.id === 'short'
                      ? undefined
                      : 'More question types land with live applications'
                  }
                >
                  <FileText strokeWidth={2} aria-hidden />
                  {type.label}
                  {type.id !== 'short' ? (
                    <span className="ss-soon-chip">Soon</span>
                  ) : null}
                </button>
              ))}
            </div>

            <p className="ss-soft-label ss-gap-top">Questions</p>
            <ul className="ss-access-questions">
              {questions.map((question, index) => (
                <li key={`${index}-${question}`} className="ss-access-question">
                  <span className="ss-access-question-mark">{index + 1}</span>
                  <span className="ss-grow">{question}</span>
                  <span className="ss-type-soft">Short text</span>
                  <button
                    type="button"
                    className="ss-icon-btn is-danger"
                    aria-label="Remove question"
                    disabled={!canManage}
                    onClick={() =>
                      setQuestions(questions.filter((_, i) => i !== index))
                    }
                  >
                    <X strokeWidth={2.25} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="ss-inline-form">
              <input
                className="cs-input"
                placeholder="Add a short-text question"
                value={newQuestion}
                maxLength={120}
                disabled={!canManage}
                onChange={(event) => setNewQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') addQuestion();
                }}
              />
              <button
                type="button"
                className="cs-btn cs-btn-primary ss-btn-icon ss-inline-btn"
                disabled={!canManage || !newQuestion.trim()}
                onClick={addQuestion}
              >
                <Plus aria-hidden strokeWidth={2.25} />
                Add
              </button>
            </div>

            <div className="ss-gap-top">
              <p className="ss-soft-label">Pending applications</p>
              <EmptyState
                title="No pending applications"
                body="New applicants will show up here for review."
              />
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
