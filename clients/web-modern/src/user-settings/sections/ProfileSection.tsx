import {
  Aperture,
  ImagePlus,
  Moon,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { SoftImage, publicAsset } from '../../media';
import { BioText } from '../../profile/BioText';
import { toast } from '../../toast';
import type { UserSettingsState } from '../types';
import type { PatchProps } from './shared';

type FieldId = 'name' | 'username' | 'bio' | null;

const PROFILE_KEYS = [
  'displayName',
  'username',
  'bio',
  'bannerSrc',
  'avatarSrc',
  'bannerColor',
  'bannerPositionY',
  'useSolidBannerFallback',
  'blurBanner',
  'blackoutBanner',
  'refractionBanner',
] as const;

function profileSlice(state: UserSettingsState) {
  return Object.fromEntries(
    PROFILE_KEYS.map((key) => [key, state[key]]),
  ) as Pick<UserSettingsState, (typeof PROFILE_KEYS)[number]>;
}

export function ProfileSection({
  draft,
  baseline,
  onPatch,
  onSave,
  onReset,
}: PatchProps & {
  baseline: UserSettingsState;
  onSave: () => void;
  onReset: () => void;
}) {
  const [locked, setLocked] = useState(true);
  const [field, setField] = useState<FieldId>(null);
  const [repositionOpen, setRepositionOpen] = useState(false);
  const bannerInput = useRef<HTMLInputElement>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const identityRef = useRef<HTMLDivElement>(null);
  const banner = draft.bannerSrc;
  const avatar = draft.avatarSrc ?? publicAsset('profile-self.jpg');

  const dirty =
    JSON.stringify(profileSlice(draft)) !==
    JSON.stringify(profileSlice(baseline));

  useEffect(() => {
    if (locked || !field) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && identityRef.current?.contains(target)) return;
      setField(null);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [locked, field]);

  const pick = (
    files: FileList | null,
    key: 'bannerSrc' | 'avatarSrc',
    input: HTMLInputElement | null,
  ) => {
    const file = files?.[0];
    if (input) input.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    onPatch({ [key]: URL.createObjectURL(file) });
  };

  const startEdit = () => {
    setLocked(false);
    setField(null);
  };

  const saveEdit = () => {
    onSave();
    setLocked(true);
    setField(null);
    setRepositionOpen(false);
    toast('Profile saved', 'success');
  };

  const resetEdit = () => {
    onReset();
    setLocked(true);
    setField(null);
    setRepositionOpen(false);
  };

  return (
    <div className="cs-stack us-profile">
      <div className="us-profile-card">
        <div
          className={`us-profile-banner ${!locked ? 'is-editable' : ''}`}
          style={
            banner && !draft.useSolidBannerFallback
              ? undefined
              : {
                  background: draft.bannerColor.startsWith('#')
                    ? draft.bannerColor
                    : draft.bannerColor,
                }
          }
        >
          {banner && !draft.useSolidBannerFallback ? (
            <SoftImage
              className={`us-banner-img ${draft.blurBanner ? 'is-blur' : ''} ${draft.blackoutBanner ? 'is-blackout' : ''}`}
              src={banner}
              alt=""
              displaySize={640}
              draggable={false}
              style={{ objectPosition: `center ${draft.bannerPositionY}%` }}
            />
          ) : (
            <div className="us-banner-img is-empty" />
          )}

          <input
            ref={bannerInput}
            type="file"
            accept="image/*"
            hidden
            disabled={locked}
            onChange={(e) =>
              pick(e.target.files, 'bannerSrc', bannerInput.current)
            }
          />

          {!locked ? (
            <div className="us-banner-hover">
              <div
                className="us-banner-hover-group"
                role="group"
                aria-label="Banner options"
              >
                <button
                  type="button"
                  className="us-banner-chip"
                  onClick={() => bannerInput.current?.click()}
                >
                  <ImagePlus aria-hidden strokeWidth={2.25} />
                  Change banner
                </button>
                {draft.bannerSrc ? (
                  <>
                    <button
                      type="button"
                      className="us-banner-chip"
                      onClick={() => setRepositionOpen((open) => !open)}
                    >
                      <SlidersHorizontal aria-hidden strokeWidth={2.25} />
                      Reposition
                    </button>
                    <button
                      type="button"
                      className="us-banner-chip is-danger"
                      onClick={() =>
                        onPatch({ bannerSrc: undefined, bannerPositionY: 50 })
                      }
                    >
                      <Trash2 aria-hidden strokeWidth={2.25} />
                      Remove
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <div className="us-profile-body">
          <div className={`us-profile-avatar ${!locked ? 'is-editable' : ''}`}>
            <SoftImage
              className="us-avatar"
              src={avatar}
              alt=""
              displaySize={96}
              draggable={false}
            />
            {!locked ? (
              <button
                type="button"
                className="us-avatar-overlay"
                aria-label="Change avatar"
                onClick={() => avatarInput.current?.click()}
              >
                Change
                <br />
                Avatar
              </button>
            ) : null}
            <input
              ref={avatarInput}
              type="file"
              accept="image/*"
              hidden
              disabled={locked}
              onChange={(e) =>
                pick(e.target.files, 'avatarSrc', avatarInput.current)
              }
            />
          </div>

          {!locked && repositionOpen && draft.bannerSrc ? (
            <div className="us-reposition">
              <label className="cs-field-label" htmlFor="us-banner-y">
                Banner position — {draft.bannerPositionY}%
              </label>
              <div className="cs-slider-row">
                <input
                  id="us-banner-y"
                  type="range"
                  min={0}
                  max={100}
                  value={draft.bannerPositionY}
                  onChange={(e) =>
                    onPatch({ bannerPositionY: Number(e.target.value) })
                  }
                />
                <span className="cs-slider-value">
                  {draft.bannerPositionY}%
                </span>
              </div>
            </div>
          ) : null}

          <div className="us-identity" ref={identityRef}>
            <IdentityField
              label="Display name"
              locked={locked}
              editing={field === 'name'}
              onStart={() => setField('name')}
              display={
                <span className="us-identity-name">{draft.displayName}</span>
              }
            >
              <input
                className="cs-input us-identity-input is-name"
                value={draft.displayName}
                maxLength={32}
                autoFocus
                onChange={(e) => onPatch({ displayName: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setField(null);
                }}
              />
            </IdentityField>

            <IdentityField
              label="Username"
              locked={locked}
              editing={field === 'username'}
              onStart={() => setField('username')}
              display={
                <span className="us-identity-handle">@{draft.username}</span>
              }
            >
              <div className="us-handle-row">
                <span className="us-handle-at">@</span>
                <input
                  className="cs-input us-identity-input"
                  value={draft.username}
                  maxLength={32}
                  autoFocus
                  onChange={(e) =>
                    onPatch({
                      username: e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9._]/g, ''),
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setField(null);
                  }}
                />
              </div>
            </IdentityField>

            <IdentityField
              label="About me"
              locked={locked}
              editing={field === 'bio'}
              onStart={() => setField('bio')}
              display={
                draft.bio.trim() ? (
                  <BioText className="us-identity-bio" text={draft.bio} />
                ) : (
                  <p className="us-identity-bio is-empty">No bio yet</p>
                )
              }
            >
              <textarea
                className="cs-textarea us-identity-input"
                rows={4}
                maxLength={190}
                value={draft.bio}
                autoFocus
                onChange={(e) => onPatch({ bio: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setField(null);
                }}
              />
              <p className="cs-hint">{draft.bio.length}/190</p>
            </IdentityField>
          </div>

          <div className="us-profile-actions">
            {locked ? (
              <button
                type="button"
                className="cs-btn cs-btn-primary"
                onClick={startEdit}
              >
                Edit profile
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="cs-btn cs-btn-primary"
                  disabled={!dirty}
                  onClick={saveEdit}
                >
                  Save changes
                </button>
                <button
                  type="button"
                  className="cs-btn cs-btn-ghost"
                  onClick={resetEdit}
                >
                  Reset
                </button>
              </>
            )}
          </div>

          {!locked ? (
            <div className="us-fallback-row">
              <span className="us-fallback-label">Fallback color</span>
              <input
                type="color"
                className="us-color"
                value={
                  draft.bannerColor.startsWith('#')
                    ? draft.bannerColor.slice(0, 7)
                    : '#5865f2'
                }
                onChange={(e) =>
                  onPatch({
                    bannerColor: e.target.value,
                    useSolidBannerFallback: true,
                  })
                }
              />
              {draft.useSolidBannerFallback && draft.bannerSrc ? (
                <button
                  type="button"
                  className="cs-btn cs-btn-ghost ss-btn-sm"
                  onClick={() => onPatch({ useSolidBannerFallback: false })}
                >
                  Use image
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <section className="us-effects-card">
        <p className="cs-field-label">Banner effects</p>
        <p className="cs-hint us-effects-hint">
          Soft treatments for the banner — toggle any time.
        </p>
        <div className="us-effects-grid">
          <EffectWidget
            title="Blur"
            subtitle="Frosted"
            icon={<SlidersHorizontal strokeWidth={2} aria-hidden />}
            on={draft.blurBanner}
            onToggle={() => onPatch({ blurBanner: !draft.blurBanner })}
          />
          <EffectWidget
            title="Blackout"
            subtitle="Depth"
            icon={<Moon strokeWidth={2} aria-hidden />}
            on={draft.blackoutBanner}
            onToggle={() => onPatch({ blackoutBanner: !draft.blackoutBanner })}
          />
          <EffectWidget
            title="Refraction"
            subtitle="Ambient"
            icon={<Aperture strokeWidth={2} aria-hidden />}
            on={draft.refractionBanner}
            onToggle={() =>
              onPatch({ refractionBanner: !draft.refractionBanner })
            }
          />
        </div>
      </section>

      {draft.discordLinked ? (
        <button
          type="button"
          className="cs-btn cs-btn-ghost"
          disabled={locked}
          onClick={() =>
            onPatch({
              displayName: draft.displayName,
              bio: draft.bio,
            })
          }
        >
          Import from Discord
        </button>
      ) : null}
    </div>
  );
}

function IdentityField({
  label,
  locked,
  editing,
  onStart,
  display,
  children,
}: {
  label: string;
  locked: boolean;
  editing: boolean;
  onStart: () => void;
  display: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="us-identity-field">
      {!locked ? <p className="cs-field-label">{label}</p> : null}
      {editing && !locked ? (
        children
      ) : (
        <button
          type="button"
          className={`us-identity-display ${locked ? 'is-locked' : ''}`}
          onClick={() => {
            if (!locked) onStart();
          }}
          tabIndex={locked ? -1 : 0}
        >
          {display}
        </button>
      )}
    </div>
  );
}

function EffectWidget({
  title,
  subtitle,
  icon,
  on,
  onToggle,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className={`us-effect-widget ${on ? 'is-on' : ''}`}
      aria-pressed={on}
      onClick={onToggle}
    >
      <span className="us-effect-head">
        <span className="us-effect-icon">{icon}</span>
        <span className="us-effect-copy">
          <span className="us-effect-title">{title}</span>
          <span className="us-effect-sub">{subtitle}</span>
        </span>
      </span>
      <span className={`us-effect-pill ${on ? 'is-on' : ''}`} aria-hidden />
    </button>
  );
}
