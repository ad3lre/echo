import { Folder, Hash, Mic } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChannelGlyph } from '../channel-icons';
import { SoftSelect } from '../ui/SoftSelect';
import { ChannelIconPicker } from './ChannelIconPicker';
import type { ChannelKind } from './types';
import './channel-settings.css';

export type CreateChannelCategoryOption = { id: string; label: string };

export type CreateChannelSubmit =
  | {
      mode: 'channel';
      name: string;
      kind: ChannelKind;
      categoryId: string;
      iconKey: string;
    }
  | { mode: 'category'; name: string };

type CreationMode = ChannelKind | 'category';

type CreateChannelModalProps = {
  open: boolean;
  serverName: string;
  defaultKind?: ChannelKind;
  categoryId: string;
  categoryOptions: CreateChannelCategoryOption[];
  onClose: () => void;
  onCreate: (input: CreateChannelSubmit) => void;
};

const TYPE_OPTIONS: Array<{
  id: CreationMode;
  label: string;
  icon: ReactNode;
}> = [
  {
    id: 'text',
    label: 'Text',
    icon: <Hash strokeWidth={2} aria-hidden />,
  },
  {
    id: 'forum',
    label: 'Forum',
    icon: (
      <ChannelGlyph
        channel={{ name: 'forum', type: 'forum', iconKey: 'messageAlt' }}
        size={20}
      />
    ),
  },
  {
    id: 'voice',
    label: 'Voice',
    icon: <Mic strokeWidth={2} aria-hidden />,
  },
  {
    id: 'category',
    label: 'Category',
    icon: <Folder strokeWidth={2} aria-hidden />,
  },
];

function defaultIconForKind(kind: ChannelKind): string {
  if (kind === 'forum') return 'messageAlt';
  if (kind === 'voice') return '';
  return '';
}

export function CreateChannelModal({
  open,
  serverName,
  defaultKind = 'text',
  categoryId,
  categoryOptions,
  onClose,
  onCreate,
}: CreateChannelModalProps) {
  const [mode, setMode] = useState<CreationMode>(defaultKind);
  const [name, setName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(categoryId);
  const [iconKey, setIconKey] = useState(() => defaultIconForKind(defaultKind));

  useEffect(() => {
    if (!open) return;
    setMode(defaultKind);
    setName('');
    setSelectedCategory(
      categoryOptions.some((row) => row.id === categoryId)
        ? categoryId
        : (categoryOptions[0]?.id ?? ''),
    );
    setIconKey(defaultIconForKind(defaultKind));
  }, [open, defaultKind, categoryId, categoryOptions]);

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
  const isCategory = mode === 'category';
  const duplicateCategory =
    isCategory &&
    categoryOptions.some(
      (row) => row.label.toLowerCase() === trimmed.toLowerCase(),
    );
  const canSubmit =
    trimmed.length > 0 &&
    !duplicateCategory &&
    (isCategory || !!selectedCategory);

  const submit = () => {
    if (!canSubmit) return;
    if (isCategory) {
      onCreate({ mode: 'category', name: trimmed });
    } else {
      onCreate({
        mode: 'channel',
        name: trimmed,
        kind: mode,
        categoryId: selectedCategory,
        iconKey,
      });
    }
    onClose();
  };

  const channelKind: ChannelKind = isCategory ? 'text' : mode;

  return createPortal(
    <div className="cs-root" role="presentation" onClick={onClose}>
      <div
        className="cs-create"
        role="dialog"
        aria-modal="true"
        aria-label="Create channel"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cs-create-head">
          <div>
            <h2 className="cs-create-title">
              {isCategory ? 'Create category' : 'Create channel'}
            </h2>
            <p className="cs-hint cs-create-sub">{serverName}</p>
          </div>
        </div>

        <fieldset className="cs-create-types">
          <legend className="cs-field-label">Type</legend>
          <div className="cs-type-grid" role="radiogroup" aria-label="Type">
            {TYPE_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={mode === option.id}
                className={`cs-type-tile ${mode === option.id ? 'is-active' : ''}`}
                onClick={() => {
                  setMode(option.id);
                  if (option.id !== 'category') {
                    setIconKey(defaultIconForKind(option.id));
                  }
                }}
              >
                <span className="cs-type-tile-icon">{option.icon}</span>
                <span className="cs-type-tile-label">{option.label}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="cs-create-field">
          <label className="cs-field-label" htmlFor="cs-create-name">
            {isCategory ? 'Category name' : 'Channel name'}
          </label>
          <div className={`cs-name-row ${isCategory ? 'is-plain' : ''}`}>
            {!isCategory ? (
              <span className="cs-name-prefix" aria-hidden>
                <ChannelGlyph
                  channel={{
                    name: trimmed || 'channel',
                    type: channelKind,
                    iconKey: iconKey || undefined,
                  }}
                  size={18}
                />
              </span>
            ) : null}
            <input
              id="cs-create-name"
              className="cs-name-input"
              value={name}
              placeholder={isCategory ? 'New category' : 'New channel'}
              maxLength={100}
              autoFocus
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                submit();
              }}
            />
            {!isCategory ? (
              <ChannelIconPicker
                compact
                name={trimmed || 'channel'}
                kind={channelKind}
                iconKey={iconKey}
                onChange={setIconKey}
              />
            ) : null}
          </div>
          {duplicateCategory ? (
            <p className="cs-hint cs-create-warn">
              A category with this name already exists.
            </p>
          ) : null}
        </div>

        {!isCategory ? (
          <div className="cs-create-field">
            <label className="cs-field-label" htmlFor="cs-create-category">
              Category
            </label>
            <SoftSelect
              id="cs-create-category"
              aria-label="Category"
              value={selectedCategory}
              options={categoryOptions.map((row) => ({
                value: row.id,
                label: row.label,
              }))}
              onChange={setSelectedCategory}
            />
          </div>
        ) : null}

        <div className="cs-footer cs-create-footer">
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
            {isCategory ? 'Create category' : 'Create channel'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
