import {
  List,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChannelGlyph } from '../channel-icons';
import {
  channelSettingsShowDiscordSync,
  demoDiscordSyncInfo,
} from '../discord-bridge';
import { SoftSelect } from '../ui/SoftSelect';
import { ChannelIconPicker } from './ChannelIconPicker';
import { PermissionOverwriteEditor } from './PermissionOverwriteEditor';
import {
  AUTO_DELETE_OPTIONS,
  CHANNEL_TAB_COPY,
  SLOW_MODE_OPTIONS,
  type ChannelSettingsState,
  type ChannelSettingsTab,
  type ChannelSettingsTarget,
} from './types';
import './channel-settings.css';

type ChannelSettingsModalProps = {
  target: ChannelSettingsTarget | null;
  onClose: () => void;
  onSave: (next: ChannelSettingsState) => void;
  onDelete: (channelId: string) => void;
};

function Switch({
  on,
  onToggle,
  label,
}: {
  on: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className={`cs-switch ${on ? 'is-on' : ''}`}
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
    >
      <span className="cs-switch-knob" />
    </button>
  );
}

export function ChannelSettingsModal({
  target,
  onClose,
  onSave,
  onDelete,
}: ChannelSettingsModalProps) {
  const [tab, setTab] = useState<ChannelSettingsTab>('overview');
  const [draft, setDraft] = useState<ChannelSettingsState | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!target) {
      setDraft(null);
      setTab('overview');
      setConfirmDelete(false);
      return;
    }
    setDraft({
      ...target.channel,
      forumCreator: { ...target.channel.forumCreator },
      overrides: target.channel.overrides.map((row) => ({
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

  const tabs = useMemo(() => {
    if (!draft || !target) return [] as ChannelSettingsTab[];
    const list: ChannelSettingsTab[] = ['overview', 'permissions'];
    if (draft.kind === 'text' || draft.kind === 'forum') {
      list.push('format');
    }
    if (draft.kind === 'forum') list.push('forum_creator');
    if (channelSettingsShowDiscordSync(target.serverId)) {
      list.push('discord_sync');
    }
    list.push('danger_zone');
    return list;
  }, [draft, target]);

  if (!target || !draft) return null;

  const copy = CHANNEL_TAB_COPY[tab];

  const patch = (partial: Partial<ChannelSettingsState>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...partial };
      if (next.name.trim()) onSave(next);
      return next;
    });
  };

  const tabIcon = (id: ChannelSettingsTab) => {
    if (id === 'permissions') return <SlidersHorizontal strokeWidth={2} />;
    if (id === 'format') return <List strokeWidth={2} />;
    if (id === 'forum_creator') {
      return (
        <ChannelGlyph channel={{ name: 'forum', type: 'forum' }} size={14} />
      );
    }
    if (id === 'discord_sync') return <RefreshCw strokeWidth={2} />;
    if (id === 'danger_zone') return <Trash2 strokeWidth={2} />;
    return (
      <ChannelGlyph
        channel={{
          name: draft.name,
          type: draft.kind,
          iconKey: draft.iconKey,
        }}
        size={14}
      />
    );
  };

  const discordSync = demoDiscordSyncInfo(draft.id);

  return createPortal(
    <div className="cs-root" role="presentation" onClick={onClose}>
      <div
        className="cs-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cs-title"
        onClick={(event) => event.stopPropagation()}
      >
        <aside className="cs-sidebar">
          <p className="cs-kicker">Channel settings</p>
          <h2 id="cs-title" className="cs-sidebar-title" title={draft.name}>
            {draft.name || 'channel'}
          </h2>
          <p className="cs-sidebar-sub">{target.serverName}</p>
          <div className="cs-type-chip">
            <ChannelGlyph
              channel={{
                name: draft.name,
                type: draft.kind,
                iconKey: draft.iconKey,
              }}
              size={14}
            />
            {draft.kind === 'voice' ? 'Voice channel' : 'Text channel'}
          </div>

          <div className="cs-nav" role="tablist" aria-label="Settings sections">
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
                <span>{CHANNEL_TAB_COPY[id].title}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="cs-content">
          <div className="cs-content-head">
            <div>
              <p className="cs-kicker">Channel settings</p>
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
                  <label className="cs-field-label" htmlFor="cs-name">
                    Channel name
                  </label>
                  <input
                    id="cs-name"
                    className="cs-input"
                    value={draft.name}
                    maxLength={100}
                    onChange={(event) =>
                      patch({
                        name: event.target.value,
                      })
                    }
                  />
                </div>

                <ChannelIconPicker
                  name={draft.name}
                  kind={draft.kind}
                  iconKey={draft.iconKey}
                  onChange={(iconKey) => patch({ iconKey })}
                />

                <div>
                  <label className="cs-field-label" htmlFor="cs-category">
                    Category
                  </label>
                  <SoftSelect
                    id="cs-category"
                    aria-label="Category"
                    value={draft.categoryId}
                    options={target.categories.map((category) => ({
                      value: category.id,
                      label: category.label,
                    }))}
                    onChange={(categoryId) => patch({ categoryId })}
                  />
                </div>

                {draft.kind === 'voice' ? (
                  <>
                    <div>
                      <label className="cs-field-label" htmlFor="cs-limit">
                        User limit
                      </label>
                      <div className="cs-slider-row">
                        <input
                          id="cs-limit"
                          type="range"
                          min={0}
                          max={99}
                          value={draft.userLimit}
                          onChange={(event) =>
                            patch({
                              userLimit: Number(event.target.value),
                            })
                          }
                        />
                        <span className="cs-slider-value">
                          {draft.userLimit === 0 ? 'No limit' : draft.userLimit}
                        </span>
                      </div>
                      <p className="cs-hint">
                        Limits how many people can join this voice channel.
                      </p>
                    </div>

                    <div className="cs-toggle-row" style={{ borderTop: 0 }}>
                      <div className="cs-toggle-copy">
                        <div className="cs-toggle-title">
                          Use server bitrate
                        </div>
                        <div className="cs-toggle-hint">
                          Turn off to set a custom bitrate for this channel.
                        </div>
                      </div>
                      <Switch
                        on={draft.bitrateKbps === null}
                        label="Use server bitrate"
                        onToggle={() =>
                          patch({
                            bitrateKbps: draft.bitrateKbps === null ? 64 : null,
                          })
                        }
                      />
                    </div>

                    {draft.bitrateKbps !== null ? (
                      <div>
                        <label className="cs-field-label" htmlFor="cs-bitrate">
                          Bitrate
                        </label>
                        <div className="cs-slider-row">
                          <input
                            id="cs-bitrate"
                            type="range"
                            min={8}
                            max={384}
                            step={8}
                            value={draft.bitrateKbps}
                            onChange={(event) =>
                              patch({
                                bitrateKbps: Number(event.target.value),
                              })
                            }
                          />
                          <span className="cs-slider-value">
                            {draft.bitrateKbps} kbps
                          </span>
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div>
                    <label className="cs-field-label" htmlFor="cs-slow">
                      Slowmode
                    </label>
                    <SoftSelect
                      id="cs-slow"
                      aria-label="Slowmode"
                      value={draft.slowModeSeconds}
                      options={SLOW_MODE_OPTIONS.map((option) => ({
                        value: option.value,
                        label: option.label,
                      }))}
                      onChange={(slowModeSeconds) => patch({ slowModeSeconds })}
                    />
                    <p className="cs-hint">
                      {draft.kind === 'forum'
                        ? 'Members must wait between messages in posts.'
                        : 'Members must wait between messages in this channel.'}
                    </p>
                  </div>
                )}

                <div className="cs-toggle-row">
                  <div className="cs-toggle-copy">
                    <div className="cs-toggle-title">
                      Age-restricted channel
                    </div>
                    <div className="cs-toggle-hint">
                      Users need to confirm they are of age to view this
                      channel.
                    </div>
                  </div>
                  <Switch
                    on={draft.nsfw}
                    label="Age-restricted channel"
                    onToggle={() => patch({ nsfw: !draft.nsfw })}
                  />
                </div>
              </div>
            ) : null}

            {tab === 'permissions' ? (
              <div className="cs-perm-stack">
                <div className="cs-toggle-row" style={{ borderTop: 0 }}>
                  <div className="cs-toggle-copy">
                    <div className="cs-toggle-title">
                      <Shield
                        strokeWidth={2}
                        style={{
                          width: 14,
                          height: 14,
                          display: 'inline',
                          marginRight: 6,
                          verticalAlign: '-2px',
                        }}
                      />
                      Sync with category
                    </div>
                    <div className="cs-toggle-hint">
                      When on, this channel uses the category permission
                      defaults. Turn off to set channel-specific overwrites.
                    </div>
                  </div>
                  <Switch
                    on={draft.syncWithCategory}
                    label="Sync with category"
                    onToggle={() =>
                      patch({ syncWithCategory: !draft.syncWithCategory })
                    }
                  />
                </div>

                {draft.syncWithCategory ? (
                  <div className="cs-perm-banner" role="status">
                    Permissions are synced with the category. Disable sync to
                    edit role and member overwrites for this channel.
                  </div>
                ) : null}

                <PermissionOverwriteEditor
                  kind={draft.kind}
                  disabled={draft.syncWithCategory}
                  rows={draft.overrides}
                  roles={target.roleOptions}
                  members={target.memberOptions}
                  onChange={(overrides) => patch({ overrides })}
                />
              </div>
            ) : null}

            {tab === 'format' ? (
              <div className="cs-stack">
                <div>
                  <label className="cs-field-label" htmlFor="cs-format">
                    Message format template
                  </label>
                  <textarea
                    id="cs-format"
                    className="cs-textarea"
                    value={draft.messageFormatTemplate}
                    maxLength={2000}
                    placeholder="Optional text prefilled in the composer…"
                    onChange={(event) =>
                      patch({ messageFormatTemplate: event.target.value })
                    }
                  />
                </div>
                <div className="cs-toggle-row" style={{ borderTop: 0 }}>
                  <div className="cs-toggle-copy">
                    <div className="cs-toggle-title">Hard enforcement</div>
                    <div className="cs-toggle-hint">
                      Soft lets people clear the template. Hard keeps the prefix
                      required when sending.
                    </div>
                  </div>
                  <Switch
                    on={draft.messageFormatHard}
                    label="Hard enforcement"
                    onToggle={() =>
                      patch({
                        messageFormatHard: !draft.messageFormatHard,
                      })
                    }
                  />
                </div>
              </div>
            ) : null}

            {tab === 'discord_sync' ? (
              <div className="cs-stack">
                <div className="cs-discord-sync-card">
                  <div className="cs-discord-sync-head">
                    <span className="cs-discord-sync-mark" aria-hidden>
                      <RefreshCw strokeWidth={2.25} />
                    </span>
                    <div>
                      <p className="cs-discord-sync-title">
                        {discordSync.linked
                          ? 'Linked to Discord'
                          : 'Not linked'}
                      </p>
                      <p className="cs-hint" style={{ margin: '4px 0 0' }}>
                        Soft demo status — no live bridge or webhooks.
                      </p>
                    </div>
                    <span
                      className={`cs-discord-sync-status is-${discordSync.status}`}
                    >
                      {discordSync.status === 'synced'
                        ? 'Synced'
                        : discordSync.status === 'paused'
                          ? 'Paused'
                          : 'Idle'}
                    </span>
                  </div>
                  <dl className="cs-discord-sync-grid">
                    <div>
                      <dt>Remote channel</dt>
                      <dd>
                        {discordSync.linked ? discordSync.remoteName : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt>Last sync</dt>
                      <dd>{discordSync.lastSyncLabel}</dd>
                    </div>
                    <div>
                      <dt>Mirrored messages</dt>
                      <dd>
                        {discordSync.linked
                          ? discordSync.messageCount.toLocaleString()
                          : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt>Direction</dt>
                      <dd>Discord → Echo (read-only)</dd>
                    </div>
                  </dl>
                </div>
                <p className="cs-hint">
                  Webhooks stay dropped. This panel is informational chrome for
                  the deferred Discord bridge — nothing posts back to Discord.
                </p>
              </div>
            ) : null}

            {tab === 'forum_creator' ? (
              <div className="cs-stack">
                <p className="cs-hint" style={{ margin: 0 }}>
                  These defaults apply to people who start a post in this forum.
                  They get extra control over{' '}
                  <strong style={{ color: 'var(--ink)', fontWeight: 650 }}>
                    their own post
                  </strong>{' '}
                  without needing server-wide mod permissions.
                </p>
                <div className="cs-toggle-row" style={{ borderTop: 0 }}>
                  <div className="cs-toggle-copy">
                    <div className="cs-toggle-title">Manage post flags</div>
                    <div className="cs-toggle-hint">
                      Pin, lock, and archive their own post.
                    </div>
                  </div>
                  <Switch
                    on={draft.forumCreator.managePostFlags}
                    label="Manage post flags"
                    onToggle={() =>
                      patch({
                        forumCreator: {
                          ...draft.forumCreator,
                          managePostFlags: !draft.forumCreator.managePostFlags,
                        },
                      })
                    }
                  />
                </div>
                <div className="cs-toggle-row">
                  <div className="cs-toggle-copy">
                    <div className="cs-toggle-title">Delete own post</div>
                    <div className="cs-toggle-hint">
                      Remove the post thread they created.
                    </div>
                  </div>
                  <Switch
                    on={draft.forumCreator.deleteOwnPost}
                    label="Delete own post"
                    onToggle={() =>
                      patch({
                        forumCreator: {
                          ...draft.forumCreator,
                          deleteOwnPost: !draft.forumCreator.deleteOwnPost,
                        },
                      })
                    }
                  />
                </div>
                <div className="cs-toggle-row">
                  <div className="cs-toggle-copy">
                    <div className="cs-toggle-title">
                      Moderate messages in own post
                    </div>
                    <div className="cs-toggle-hint">
                      Delete other people’s messages inside their post.
                    </div>
                  </div>
                  <Switch
                    on={draft.forumCreator.moderateMessagesInOwnPost}
                    label="Moderate messages in own post"
                    onToggle={() =>
                      patch({
                        forumCreator: {
                          ...draft.forumCreator,
                          moderateMessagesInOwnPost:
                            !draft.forumCreator.moderateMessagesInOwnPost,
                        },
                      })
                    }
                  />
                </div>
              </div>
            ) : null}

            {tab === 'danger_zone' ? (
              <div className="cs-stack">
                {draft.kind === 'text' || draft.kind === 'forum' ? (
                  <>
                    <div className="cs-toggle-row" style={{ borderTop: 0 }}>
                      <div className="cs-toggle-copy">
                        <div className="cs-toggle-title">
                          Sync auto-delete with category
                        </div>
                        <div className="cs-toggle-hint">
                          Use the category TTL instead of a channel-specific
                          setting.
                        </div>
                      </div>
                      <Switch
                        on={draft.autoDeleteSyncedToCategory}
                        label="Sync auto-delete with category"
                        onToggle={() =>
                          patch({
                            autoDeleteSyncedToCategory:
                              !draft.autoDeleteSyncedToCategory,
                          })
                        }
                      />
                    </div>
                    {!draft.autoDeleteSyncedToCategory ? (
                      <div>
                        <label className="cs-field-label" htmlFor="cs-ttl">
                          Auto-delete messages
                        </label>
                        <SoftSelect
                          id="cs-ttl"
                          aria-label="Auto-delete messages"
                          value={draft.autoDeleteAfterSeconds}
                          options={AUTO_DELETE_OPTIONS.map((option) => ({
                            value: option.value,
                            label: option.label,
                          }))}
                          onChange={(autoDeleteAfterSeconds) =>
                            patch({ autoDeleteAfterSeconds })
                          }
                        />
                      </div>
                    ) : null}
                  </>
                ) : null}

                <div className="cs-danger-card">
                  <h4 className="cs-danger-title">Delete channel</h4>
                  <p className="cs-danger-copy">
                    Permanently deletes{' '}
                    <strong className="cs-danger-channel">
                      <ChannelGlyph
                        channel={{
                          name: draft.name,
                          type: draft.kind,
                          iconKey: draft.iconKey,
                        }}
                        size={14}
                      />
                      <span>{draft.name || 'channel'}</span>
                    </strong>
                    . This cannot be undone.
                  </p>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      className="cs-btn cs-btn-danger"
                      onClick={() => setConfirmDelete(true)}
                    >
                      Delete channel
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
