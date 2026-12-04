import { Image, Keyboard } from 'lucide-react';
import { useState } from 'react';
import {
  KEYBIND_ACTION_LABELS,
  KEYBIND_ACTION_ORDER,
  type KeybindActionId,
  defaultUserSettings,
} from '../types';
import { Switch, type PatchProps } from './shared';

export function KeybindsSection({ draft, onPatch }: PatchProps) {
  const [recording, setRecording] = useState<KeybindActionId | null>(null);

  return (
    <div className="cs-stack us-authored">
      <section className="us-card">
        <div className="us-card-head">
          <div className="us-card-head-copy">
            <p className="us-card-title">
              <Keyboard aria-hidden strokeWidth={2} />
              Shortcuts
            </p>
            <p className="cs-hint">
              Click a binding, then press a key combo. Esc cancels. Unbound
              actions show as empty.
            </p>
          </div>
          <button
            type="button"
            className="cs-btn cs-btn-ghost ss-btn-sm"
            onClick={() =>
              onPatch({ keybinds: defaultUserSettings().keybinds })
            }
          >
            Reset defaults
          </button>
        </div>

        <ul className="us-dense-list">
          {KEYBIND_ACTION_ORDER.map((id) => (
            <li key={id} className="us-dense-row us-keybind-row">
              <span className="ss-grow">{KEYBIND_ACTION_LABELS[id]}</span>
              <button
                type="button"
                className={`us-keybind ${recording === id ? 'is-recording' : ''}`}
                onClick={() => setRecording(id)}
                onKeyDown={(event) => {
                  if (recording !== id) return;
                  event.preventDefault();
                  if (event.key === 'Escape') {
                    setRecording(null);
                    return;
                  }
                  if (event.key === 'Backspace' || event.key === 'Delete') {
                    onPatch({
                      keybinds: { ...draft.keybinds, [id]: '' },
                    });
                    setRecording(null);
                    return;
                  }
                  const parts: string[] = [];
                  if (event.ctrlKey || event.metaKey) parts.push('Ctrl');
                  if (event.altKey) parts.push('Alt');
                  if (event.shiftKey) parts.push('Shift');
                  if (
                    !['Control', 'Alt', 'Shift', 'Meta'].includes(event.key)
                  ) {
                    const key =
                      event.key.length === 1
                        ? event.key.toUpperCase()
                        : event.key;
                    parts.push(key === ' ' ? 'Space' : key);
                  }
                  if (parts.length) {
                    onPatch({
                      keybinds: { ...draft.keybinds, [id]: parts.join('+') },
                    });
                    setRecording(null);
                  }
                }}
              >
                {recording === id
                  ? 'Press keys…'
                  : draft.keybinds[id] || 'None'}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="us-card">
        <p className="us-card-title">
          <Image aria-hidden strokeWidth={2} />
          Image viewer
        </p>
        <div className="us-toggle-list ss-gap-top">
          <div className="us-toggle-row">
            <span className="us-toggle-main">
              <span className="us-toggle-copy">
                <span className="us-toggle-title">Scroll to pan</span>
                <span className="us-toggle-hint">
                  Use the scroll wheel to pan zoomed images.
                </span>
              </span>
            </span>
            <Switch
              label="Scroll to pan"
              on={draft.imageViewerScrollPan}
              onToggle={() =>
                onPatch({
                  imageViewerScrollPan: !draft.imageViewerScrollPan,
                })
              }
            />
          </div>
        </div>
      </section>
    </div>
  );
}
