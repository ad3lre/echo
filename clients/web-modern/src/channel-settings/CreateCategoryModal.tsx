import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import './channel-settings.css';

type CreateCategoryModalProps = {
  open: boolean;
  serverName: string;
  existingNames: string[];
  onClose: () => void;
  onCreate: (input: { name: string }) => void;
};

export function CreateCategoryModal({
  open,
  serverName,
  existingNames,
  onClose,
  onCreate,
}: CreateCategoryModalProps) {
  const [name, setName] = useState('');

  useEffect(() => {
    if (!open) return;
    setName('');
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

  const trimmed = name.trim();
  const duplicate = existingNames.some(
    (row) => row.toLowerCase() === trimmed.toLowerCase(),
  );
  const canSubmit = trimmed.length > 0 && !duplicate;

  const submit = () => {
    if (!canSubmit) return;
    onCreate({ name: trimmed });
    onClose();
  };

  return createPortal(
    <div className="cs-root" role="presentation" onClick={onClose}>
      <div
        className="cs-create"
        role="dialog"
        aria-modal="true"
        aria-label="Create category"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="cs-create-title">Create category</h2>
        <p className="cs-hint" style={{ marginTop: 6 }}>
          Group channels in {serverName}
        </p>

        <label
          className="cs-field-label"
          htmlFor="cs-create-category-name"
          style={{ marginTop: 16 }}
        >
          Category name
        </label>
        <input
          id="cs-create-category-name"
          className="cs-input"
          value={name}
          placeholder="New category"
          maxLength={100}
          autoFocus
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            submit();
          }}
        />
        {trimmed && duplicate ? (
          <p className="cs-hint" style={{ marginTop: 8, color: '#ed4245' }}>
            A category with this name already exists.
          </p>
        ) : null}

        <div className="cs-footer" style={{ borderTop: 0, paddingTop: 18 }}>
          <button
            type="button"
            className="cs-btn cs-btn-ghost"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="cs-btn cs-btn-primary"
            disabled={!canSubmit}
            onClick={submit}
          >
            Create category
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
