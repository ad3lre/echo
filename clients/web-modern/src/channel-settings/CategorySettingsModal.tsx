import { Folder, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { SoftSelect } from '../ui/SoftSelect';
import { PermissionOverwriteEditor } from './PermissionOverwriteEditor';
import {
  AUTO_DELETE_OPTIONS,
  CATEGORY_TAB_COPY,
  type CategorySettingsState,
  type CategorySettingsTab,
  type CategorySettingsTarget,
} from './types';
import './channel-settings.css';

type CategorySettingsModalProps = {
  target: CategorySettingsTarget | null;
  onClose: () => void;
  onSave: (next: CategorySettingsState) => void;
  onDelete: (categoryId: string) => void;
};

export function CategorySettingsModal({
  target,
  onClose,
  onSave,
  onDelete,
}: CategorySettingsModalProps) {
  const [tab, setTab] = useState<CategorySettingsTab>('overview');
  const [draft, setDraft] = useState<CategorySettingsState | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!target) {
      setDraft(null);
      setTab('overview');
      setConfirmDelete(false);
      return;
    }
    setDraft({
      ...target.category,
      overrides: target.category.overrides.map((row) => ({
        ...row,
        values: { ...row.values },
      })),
    });
    setTab('overview');
    setConfirmDelete(false);
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  const tabs: CategorySettingsTab[] = [
    'overview',
    'permissions',
    'danger_zone',
  ];

  if (!target || !draft) return null;

  const copy = CATEGORY_TAB_COPY[tab];

  const patch = (partial: Partial<CategorySettingsState>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...partial };
      if (next.name.trim()) onSave(next);
      return next;
    });
  };

  const tabIcon = (id: CategorySettingsTab) => {
    if (id === 'permissions') return <SlidersHorizontal strokeWidth={2} />;
    if (id === 'danger_zone') return <Trash2 strokeWidth={2} />;
    return <Folder strokeWidth={2} />;
  };

  return createPortal(
    <div className="cs-root" role="presentation" onClick={onClose}>
      <div
        className="cs-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cat-cs-title"
        onClick={(event) => event.stopPropagation()}
      >
        <aside className="cs-sidebar">
          <p className="cs-kicker">Category settings</p>
          <h2 id="cat-cs-title" className="cs-sidebar-title" title={draft.name}>
            {draft.name || 'category'}
          </h2>
          <p className="cs-sidebar-sub">{target.serverName}</p>
          <div className="cs-type-chip">
            <Folder strokeWidth={2} aria-hidden />
            Category
          </div>

          <div
            className="cs-nav"
            role="tablist"
            aria-label="Category settings sections"
          >
            <p className="cs-kicker" style={{ marginBottom: 8 }}>
              Settings
            </p>
            {tabs.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={`cs-nav-item ${tab === id ? 'is-active' : ''} ${id === 'danger_zone' ? 'is-danger' : ''}`}
                onClick={() => setTab(id)}
              >
                {tabIcon(id)}
                <span>{CATEGORY_TAB_COPY[id].title}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="cs-content">
          <div className="cs-content-head">
            <div>
              <p className="cs-kicker">Category settings</p>
              <h3 className="cs-content-title">{copy.title}</h3>
              <p className="cs-content-desc">{copy.description}</p>
            </div>
            <button type="button" className="cs-close" onClick={onClose}>
              <X
                strokeWidth={2.25}
                aria-hidden
                style={{ width: 14, height: 14 }}
              />{' '}
              Close
            </button>
          </div>

          <div className="cs-scroll">
            {tab === 'overview' ? (
              <div className="cs-stack">
                <div>
                  <label className="cs-field-label" htmlFor="cat-cs-name">
                    Category name
                  </label>
                  <input
                    id="cat-cs-name"
                    className="cs-input"
                    value={draft.name}
                    maxLength={100}
                    onChange={(event) => patch({ name: event.target.value })}
                  />
                </div>

                <div>
                  <label className="cs-field-label" htmlFor="cat-cs-autodelete">
                    Default message auto-delete
                  </label>
                  <SoftSelect
                    id="cat-cs-autodelete"
                    aria-label="Default message auto-delete"
                    value={draft.autoDeleteAfterSeconds}
                    options={AUTO_DELETE_OPTIONS.map((row) => ({
                      value: row.value,
                      label: row.label,
                    }))}
                    onChange={(autoDeleteAfterSeconds) =>
                      patch({ autoDeleteAfterSeconds })
                    }
                  />
                  <p className="cs-hint">
                    Channels that sync auto-delete with this category inherit
                    this TTL.
                  </p>
                </div>
              </div>
            ) : null}

            {tab === 'permissions' ? (
              <PermissionOverwriteEditor
                kind="category"
                rows={draft.overrides}
                roles={target.roleOptions}
                members={target.memberOptions}
                onChange={(overrides) => patch({ overrides })}
              />
            ) : null}

            {tab === 'danger_zone' ? (
              <div className="cs-stack">
                <div className="cs-danger-card">
                  <h4 className="cs-danger-title">Delete category</h4>
                  <p className="cs-danger-copy">
                    Removes <strong>{draft.name || 'this category'}</strong>
                    {target.channelCount > 0
                      ? ` and moves its ${target.channelCount} channel${target.channelCount === 1 ? '' : 's'} out of the group`
                      : ''}
                    . This cannot be undone.
                  </p>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      className="cs-btn cs-btn-danger"
                      onClick={() => setConfirmDelete(true)}
                    >
                      Delete category
                    </button>
                  ) : (
                    <div className="cs-danger-actions">
                      <button
                        type="button"
                        className="cs-btn cs-btn-danger"
                        onClick={() => {
                          onDelete(draft.id);
                          onClose();
                        }}
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        className="cs-btn cs-btn-ghost"
                        onClick={() => setConfirmDelete(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>,
    document.body,
  );
}
