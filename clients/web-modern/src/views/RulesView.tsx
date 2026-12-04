import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { ViewShell } from './ViewShell';
import { rulesForServer, type SoftRule } from './demoContent';

type RulesViewProps = {
  serverId: string;
  serverName: string;
  canEdit?: boolean;
  rulesOverride?: SoftRule[];
  onSaveRules?: (rules: SoftRule[]) => void;
};

export function RulesView({
  serverId,
  serverName,
  canEdit = false,
  rulesOverride,
  onSaveRules,
}: RulesViewProps) {
  const rules = rulesOverride ?? rulesForServer(serverId);
  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState<SoftRule[]>(rules);

  const resetDraft = () => setDraft(rules);

  return (
    <ViewShell
      eyebrow={serverName}
      title="Rules"
      subtitle="A short house guide. Soft edges, clear intent."
      actions={
        canEdit ? (
          <button
            type="button"
            className="util-edit-btn"
            onClick={() => {
              resetDraft();
              setEditOpen(true);
            }}
          >
            <Pencil strokeWidth={2} aria-hidden />
            Edit Rules
          </button>
        ) : null
      }
    >
      <ol className="vw-rules">
        {rules.map((rule, index) => (
          <li key={rule.id} className="vw-rule">
            <span className="vw-rule-num" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <div className="vw-rule-copy">
              <h2 className="vw-rule-title">{rule.title}</h2>
              <p className="vw-rule-body">{rule.body}</p>
            </div>
          </li>
        ))}
      </ol>
      {editOpen ? (
        <section className="util-editor" aria-label="Edit rules">
          <div className="util-editor-head">
            <h2>Edit Rules</h2>
            <button
              type="button"
              className="util-editor-close"
              onClick={() => setEditOpen(false)}
            >
              Close
            </button>
          </div>
          <div className="util-editor-list">
            {draft.map((rule, index) => (
              <div key={rule.id} className="util-editor-rule">
                <input
                  value={rule.title}
                  onChange={(event) =>
                    setDraft((prev) =>
                      prev.map((row, i) =>
                        i === index
                          ? { ...row, title: event.target.value }
                          : row,
                      ),
                    )
                  }
                  placeholder={`Rule ${index + 1} title`}
                />
                <textarea
                  value={rule.body}
                  rows={2}
                  onChange={(event) =>
                    setDraft((prev) =>
                      prev.map((row, i) =>
                        i === index
                          ? { ...row, body: event.target.value }
                          : row,
                      ),
                    )
                  }
                  placeholder="Rule description"
                />
              </div>
            ))}
          </div>
          <div className="util-editor-actions">
            <button
              type="button"
              className="ev-create-btn"
              onClick={() =>
                setDraft((prev) => [
                  ...prev,
                  { id: `rule-${Date.now()}`, title: '', body: '' },
                ])
              }
            >
              Add Rule
            </button>
            <button
              type="button"
              className="ev-create-btn"
              onClick={() => {
                onSaveRules?.(draft);
                setEditOpen(false);
              }}
            >
              Save
            </button>
          </div>
        </section>
      ) : null}
    </ViewShell>
  );
}
