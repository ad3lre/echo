import { ImagePlus, X } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { SoftImage, publicAsset } from '../media';
import './explore.css';

export type AddServerCreatePayload = {
  name: string;
  /** Blob preview when a file was chosen. Null uses the default mark. */
  iconSrc: string | null;
  /** Original file, matching old Echo's create payload. */
  iconFile?: File | null;
};

type AddServerModalProps = {
  open: boolean;
  /** Which field to focus. Both sections stay on screen. */
  initialFocus?: 'create' | 'join';
  onClose: () => void;
  onCreate: (payload: AddServerCreatePayload) => void;
  onJoinCode: (code: string) => void;
};

const MAX_SERVER_ICON_BYTES = 5 * 1024 * 1024;
const DEFAULT_MARK = publicAsset('echo-mark.png');

export function AddServerModal({
  open,
  initialFocus = 'create',
  onClose,
  onCreate,
  onJoinCode,
}: AddServerModalProps) {
  const titleId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const inviteRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);
  const committedRef = useRef(false);
  const [name, setName] = useState('');
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const revokePreview = () => {
    const url = previewRef.current;
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
    previewRef.current = null;
  };

  const clearIcon = () => {
    revokePreview();
    setIconFile(null);
    setIconPreview(null);
  };

  useEffect(() => {
    if (!open) return;
    committedRef.current = false;
    setName('');
    setInviteCode('');
    setError(null);
    clearIcon();
    const focusId = window.setTimeout(() => {
      if (initialFocus === 'join') inviteRef.current?.focus();
      else nameRef.current?.focus();
    }, 0);
    return () => {
      window.clearTimeout(focusId);
      if (!committedRef.current) {
        revokePreview();
      }
    };
    // Reset only when the modal opens or the entry focus changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialFocus]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const onIconChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.');
      return;
    }
    if (file.size > MAX_SERVER_ICON_BYTES) {
      setError('Images need to be 5 MB or smaller.');
      return;
    }
    revokePreview();
    const url = URL.createObjectURL(file);
    previewRef.current = url;
    setIconFile(file);
    setIconPreview(url);
    setError(null);
  };

  const submitCreate = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Give your server a name.');
      return;
    }
    committedRef.current = true;
    previewRef.current = null;
    setError(null);
    onCreate({
      name: trimmed,
      iconSrc: iconPreview,
      iconFile,
    });
    onClose();
  };

  const submitJoin = (event: FormEvent) => {
    event.preventDefault();
    const code = inviteCode.trim();
    if (!code) {
      setError('Paste an invite code or vanity link.');
      return;
    }
    setError(null);
    onJoinCode(code);
    onClose();
  };

  return createPortal(
    <div className="asm-root" role="presentation" onClick={onClose}>
      <div
        className="asm"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="asm-head">
          <div>
            <p className="asm-kicker">Servers</p>
            <h2 id={titleId} className="asm-title">
              Add a server
            </h2>
            <p className="asm-lede">
              Name a new space and give it an icon, or join one with an invite.
            </p>
          </div>
          <button
            type="button"
            className="asm-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X strokeWidth={2} aria-hidden />
          </button>
        </header>

        <div className="asm-body">
          <form className="asm-create" onSubmit={submitCreate}>
            <div className="asm-create-hero">
              <label className="asm-icon-drop">
                <input
                  type="file"
                  accept="image/*"
                  className="asm-icon-input"
                  onChange={onIconChange}
                />
                <span className="asm-sr">Upload a server icon</span>
                <span className="asm-icon-frame">
                  <SoftImage
                    src={iconPreview ?? DEFAULT_MARK}
                    alt=""
                    width={112}
                    height={112}
                    displaySize={iconPreview ? undefined : 192}
                    draggable={false}
                    className={
                      iconPreview
                        ? 'asm-icon-img is-preview'
                        : 'asm-icon-img is-mark'
                    }
                  />
                  {iconPreview ? null : (
                    <span className="asm-icon-veil" aria-hidden>
                      <ImagePlus strokeWidth={1.75} />
                    </span>
                  )}
                </span>
              </label>
              <div className="asm-create-copy">
                <p className="asm-label">Server icon</p>
                <p className="asm-hint">
                  Optional. PNG, JPG, GIF, or WebP, up to 5 MB.
                </p>
                {iconPreview ? (
                  <button
                    type="button"
                    className="asm-link"
                    onClick={clearIcon}
                  >
                    Remove icon
                  </button>
                ) : null}
              </div>
            </div>

            <label className="asm-field">
              <span className="asm-label">Server name</span>
              <input
                ref={nameRef}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Soft Studio"
                maxLength={80}
                autoComplete="organization"
              />
            </label>
            <div className="asm-actions">
              <button type="submit" className="asm-btn is-primary">
                Create server
              </button>
            </div>
          </form>

          <div className="asm-or" role="separator">
            <span>or join with an invite</span>
          </div>

          <form className="asm-join" onSubmit={submitJoin}>
            <label className="asm-field">
              <span className="asm-label">Invite code</span>
              <input
                ref={inviteRef}
                value={inviteCode}
                onChange={(event) => setInviteCode(event.target.value)}
                placeholder="folio · orchid-lab · kiln"
                maxLength={120}
              />
            </label>
            <p className="asm-hint">
              Demo vanities: folio, orchid-lab, northwind, kiln-club.
            </p>
            <div className="asm-actions">
              <button type="submit" className="asm-btn is-secondary">
                Join server
              </button>
            </div>
          </form>

          {error ? <p className="asm-error">{error}</p> : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
