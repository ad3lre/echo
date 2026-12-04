import { EllipsisVertical, Pencil } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SoftImage, publicAsset } from '../../media';
import type { TextChannel } from '../../server-panel/types';
import { SoftSelect } from '../../ui/SoftSelect';
import { DISCOVERY_TAGS } from '../../explore/discoveryTags';
import type { ServerSettingsState } from '../types';
import { Switch } from './shared';

export type OverviewSectionProps = {
  draft: ServerSettingsState;
  canManage: boolean;
  onPatch: (partial: Partial<ServerSettingsState>) => void;
  textChannels: TextChannel[];
  bannerSrc?: string;
  iconSrc?: string;
};

const SUGGESTED_TAGS = [...DISCOVERY_TAGS];

export function OverviewSection({
  draft,
  canManage,
  onPatch,
  textChannels,
  bannerSrc,
  iconSrc,
}: OverviewSectionProps) {
  const banner = bannerSrc ?? draft.bannerSrc;
  const icon = iconSrc ?? draft.iconSrc ?? publicAsset('echo-mark.png');
  const [tagDraft, setTagDraft] = useState('');
  const [bannerMenuOpen, setBannerMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });

  const bannerInput = useRef<HTMLInputElement>(null);
  const iconInput = useRef<HTMLInputElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  /* Object URLs are intentionally not revoked — live draft may still show them. */

  const pickImage = (
    files: FileList | null,
    field: 'bannerSrc' | 'iconSrc',
    input: HTMLInputElement | null,
  ) => {
    const file = files?.[0];
    if (input) input.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    onPatch({ [field]: url });
  };

  const addTag = (raw: string) => {
    const tag = raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');
    if (!tag || draft.tags.includes(tag) || draft.tags.length >= 8) return;
    onPatch({ tags: [...draft.tags, tag] });
    setTagDraft('');
  };

  useEffect(() => {
    if (!bannerMenuOpen) return;
    const trigger = menuTriggerRef.current;
    if (trigger) {
      const rect = trigger.getBoundingClientRect();
      const width = 200;
      setMenuPos({
        top: Math.round(rect.bottom + 8),
        left: Math.round(
          Math.min(rect.right - width, window.innerWidth - width - 8),
        ),
      });
    }
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (menuRef.current?.contains(target)) return;
      if (menuTriggerRef.current?.contains(target)) return;
      setBannerMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setBannerMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [bannerMenuOpen]);

  return (
    <div className="ss-overview">
      {/* Left: server details — matches old Echo overview column */}
      <section className="ss-soft-panel ss-overview-details">
        <p className="ss-overview-subtitle">Server details</p>
        <div className="ss-field-stack">
          <div>
            <label className="ss-soft-label" htmlFor="ss-name">
              Server name
            </label>
            <input
              id="ss-name"
              className="cs-input"
              value={draft.name}
              maxLength={100}
              disabled={!canManage}
              onChange={(event) => onPatch({ name: event.target.value })}
            />
          </div>

          <div>
            <label className="ss-soft-label" htmlFor="ss-desc">
              Description
            </label>
            <textarea
              id="ss-desc"
              className="cs-textarea ss-overview-desc"
              value={draft.description}
              maxLength={400}
              rows={5}
              disabled={!canManage}
              placeholder="What is this community about?"
              onChange={(event) => onPatch({ description: event.target.value })}
            />
            <p className="cs-hint">{draft.description.length}/400</p>
          </div>

          <div>
            <p className="ss-soft-label">Server tags</p>
            <p className="cs-hint">
              Up to eight soft labels for discovery. Hover a chip to remove it.
            </p>
            <div className="ss-tag-row">
              {draft.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="ss-tag is-on"
                  disabled={!canManage}
                  onClick={() =>
                    onPatch({ tags: draft.tags.filter((t) => t !== tag) })
                  }
                >
                  {tag}
                  {canManage ? <span className="ss-tag-x">×</span> : null}
                </button>
              ))}
              {draft.tags.length === 0 ? (
                <span className="cs-hint">No tags yet.</span>
              ) : null}
            </div>
            {canManage ? (
              <>
                <div className="ss-inline-form ss-gap-top">
                  <input
                    className="cs-input"
                    placeholder="Add a tag"
                    value={tagDraft}
                    maxLength={24}
                    disabled={draft.tags.length >= 8}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag(tagDraft);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="cs-btn cs-btn-ghost ss-btn-sm"
                    disabled={!tagDraft.trim() || draft.tags.length >= 8}
                    onClick={() => addTag(tagDraft)}
                  >
                    Add
                  </button>
                </div>
                <div className="ss-tag-row">
                  {SUGGESTED_TAGS.filter((t) => !draft.tags.includes(t)).map(
                    (tag) => (
                      <button
                        key={tag}
                        type="button"
                        className="ss-tag"
                        disabled={draft.tags.length >= 8}
                        onClick={() => addTag(tag)}
                      >
                        {tag}
                      </button>
                    ),
                  )}
                </div>
              </>
            ) : null}
          </div>

          <div>
            <label className="ss-soft-label" htmlFor="ss-vanity">
              Vanity URL
            </label>
            <div className="ss-vanity-input">
              <span className="ss-vanity-prefix">echo.chat/</span>
              <input
                id="ss-vanity"
                className="ss-vanity-field"
                value={draft.vanityCode}
                disabled={!canManage}
                spellCheck={false}
                autoComplete="off"
                onChange={(event) =>
                  onPatch({
                    vanityCode: event.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, ''),
                  })
                }
              />
            </div>
          </div>
        </div>
      </section>

      {/* Right: branding preview + header prefs + welcome — old Echo column */}
      <div className="ss-overview-aside">
        <section className="ss-soft-panel ss-overview-brand ss-banner-interactive">
          <div className="ss-banner-stage">
            {banner ? (
              <SoftImage
                className={`ss-banner-img ${draft.bannerBlur ? 'is-blur' : ''} ${draft.bannerBlackout ? 'is-blackout' : ''}`}
                src={banner}
                alt=""
                displaySize={640}
                draggable={false}
              />
            ) : (
              <div
                className={`ss-banner-img is-empty ${draft.bannerBlur ? 'is-blur' : ''} ${draft.bannerBlackout ? 'is-blackout' : ''}`}
              />
            )}
            <input
              ref={bannerInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) =>
                pickImage(event.target.files, 'bannerSrc', bannerInput.current)
              }
            />
            {canManage ? (
              <div className="ss-banner-actions">
                <button
                  ref={menuTriggerRef}
                  type="button"
                  className="ss-banner-menu-btn"
                  aria-label="Banner options"
                  aria-haspopup="menu"
                  aria-expanded={bannerMenuOpen}
                  onClick={() => setBannerMenuOpen((v) => !v)}
                >
                  <EllipsisVertical aria-hidden strokeWidth={2.25} />
                </button>
              </div>
            ) : null}
          </div>

          {bannerMenuOpen
            ? createPortal(
                <div
                  ref={menuRef}
                  className="ss-banner-menu"
                  role="menu"
                  aria-label="Banner options"
                  style={{ top: menuPos.top, left: menuPos.left }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    className="ss-banner-menu-item"
                    onClick={() => {
                      setBannerMenuOpen(false);
                      bannerInput.current?.click();
                    }}
                  >
                    Change banner
                  </button>
                  {draft.bannerSrc ? (
                    <button
                      type="button"
                      role="menuitem"
                      className="ss-banner-menu-item is-danger"
                      onClick={() => {
                        setBannerMenuOpen(false);
                        onPatch({ bannerSrc: undefined });
                      }}
                    >
                      Remove
                    </button>
                  ) : null}
                </div>,
                document.body,
              )
            : null}

          <div className="ss-overview-brand-body">
            <label
              className={`ss-icon-picker ${canManage ? '' : 'is-readonly'}`}
              title={canManage ? 'Change server icon' : undefined}
            >
              <SoftImage
                className="ss-icon-picker-img"
                src={icon}
                alt=""
                displaySize={96}
                draggable={false}
              />
              {canManage ? (
                <span className="ss-icon-picker-overlay" aria-hidden>
                  <span className="ss-icon-picker-glyph">
                    <Pencil strokeWidth={2.25} />
                  </span>
                </span>
              ) : null}
              <input
                ref={iconInput}
                type="file"
                accept="image/*"
                className="ss-icon-picker-input"
                disabled={!canManage}
                onChange={(event) =>
                  pickImage(event.target.files, 'iconSrc', iconInput.current)
                }
              />
            </label>

            <div className="ss-overview-brand-copy">
              <p className="ss-overview-brand-name">
                {draft.name || 'Server name'}
              </p>
              <p className="ss-overview-brand-desc">
                {draft.description || 'No description yet.'}
              </p>
            </div>
          </div>
        </section>

        <section className="ss-soft-panel">
          <p className="ss-overview-subtitle">Channel banner</p>
          <div className="ss-soft-toggles">
            <div className="ss-soft-toggle">
              <span className="ss-toggle-copy">
                <span className="ss-toggle-title">Frosted blur</span>
                <span className="ss-toggle-hint">
                  Soften the live banner in the channel header.
                </span>
              </span>
              <Switch
                label="Frosted blur"
                on={draft.bannerBlur}
                disabled={!canManage}
                onToggle={() => onPatch({ bannerBlur: !draft.bannerBlur })}
              />
            </div>
            <div className="ss-soft-toggle">
              <span className="ss-toggle-copy">
                <span className="ss-toggle-title">Blackout wash</span>
                <span className="ss-toggle-hint">
                  Darken the banner so titles stay readable.
                </span>
              </span>
              <Switch
                label="Blackout wash"
                on={draft.bannerBlackout}
                disabled={!canManage}
                onToggle={() =>
                  onPatch({ bannerBlackout: !draft.bannerBlackout })
                }
              />
            </div>
          </div>
        </section>

        <section className="ss-soft-panel">
          <p className="ss-overview-subtitle">Welcome channel</p>
          <p className="cs-hint">New members land here first.</p>
          <div className="ss-gap-top">
            <SoftSelect
              aria-label="Welcome channel"
              value={draft.welcomeChannelId}
              disabled={!canManage || textChannels.length === 0}
              placeholder="Choose a text channel"
              options={[
                { value: '', label: 'None' },
                ...textChannels.map((channel) => ({
                  value: channel.id,
                  label: `# ${channel.name}`,
                })),
              ]}
              onChange={(welcomeChannelId) => onPatch({ welcomeChannelId })}
            />
          </div>
          <p className="ss-note ss-gap-top">
            Discovery and who can join are managed in Access.
          </p>
        </section>
      </div>
    </div>
  );
}
