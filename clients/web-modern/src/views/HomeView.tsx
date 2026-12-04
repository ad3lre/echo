import { Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ChannelGlyph, lookupChannelByName } from '../channel-icons';
import { SoftImage } from '../media';
import type { ServerPanelModel } from '../server-panel';
import {
  guideForServer,
  type GuideResource,
  type ServerGuideMeta,
} from './demoContent';
import { GlyphGlobe } from './glyphs';

type HomeViewProps = {
  server: ServerPanelModel;
  onOpenChannel?: (channelName: string) => void;
  canEdit?: boolean;
  guideOverride?: ServerGuideMeta;
  onSaveGuide?: (next: {
    about: string;
    tags: string[];
    resources: GuideResource[];
  }) => void;
};

function resolveGuideChannel(
  server: ServerPanelModel,
  channelName: string,
): { name: string; type: 'text' | 'forum' | 'voice'; iconKey?: string } {
  const live = lookupChannelByName(channelName);
  if (live) {
    return {
      name: live.name,
      type: live.type,
      iconKey: live.iconKey,
    };
  }

  const fromText = server.textChannels.find(
    (channel) => channel.name === channelName,
  );
  if (fromText) {
    return { name: fromText.name, type: 'text', iconKey: fromText.iconKey };
  }

  const fromForum = server.forumChannels?.find(
    (channel) => channel.name === channelName,
  );
  if (fromForum) {
    return { name: fromForum.name, type: 'forum', iconKey: fromForum.iconKey };
  }

  const fromVoice = server.voiceChannels.find(
    (channel) => channel.name === channelName,
  );
  if (fromVoice) {
    return { name: fromVoice.name, type: 'voice', iconKey: fromVoice.iconKey };
  }

  for (const group of server.channelCategories ?? []) {
    const text = group.textChannels?.find((c) => c.name === channelName);
    if (text) return { name: text.name, type: 'text', iconKey: text.iconKey };
    const forum = group.forumChannels?.find((c) => c.name === channelName);
    if (forum)
      return { name: forum.name, type: 'forum', iconKey: forum.iconKey };
    const voice = group.voiceChannels?.find((c) => c.name === channelName);
    if (voice)
      return { name: voice.name, type: 'voice', iconKey: voice.iconKey };
  }

  return { name: channelName, type: 'text' };
}

/** Discord Server Guide layout — soft skin, same structure. */
export function HomeView({
  server,
  onOpenChannel,
  canEdit = false,
  guideOverride,
  onSaveGuide,
}: HomeViewProps) {
  const guide = guideOverride ?? guideForServer(server.id);
  const iconSrc = server.iconSrc ?? server.bannerSrc;
  const [editOpen, setEditOpen] = useState(false);
  const [about, setAbout] = useState(guide.about);
  const [tagsText, setTagsText] = useState(guide.tags.join(', '));
  const [resources, setResources] = useState<GuideResource[]>(guide.resources);

  const resetDraft = () => {
    setAbout(guide.about);
    setTagsText(guide.tags.join(', '));
    setResources(guide.resources);
  };

  const parsedTags = useMemo(
    () =>
      tagsText
        .split(',')
        .map((row) => row.trim())
        .filter(Boolean),
    [tagsText],
  );

  return (
    <section className="guide" aria-label={`${server.name} server guide`}>
      {canEdit ? (
        <button
          type="button"
          className="util-edit-btn util-edit-btn--floating"
          onClick={() => {
            resetDraft();
            setEditOpen(true);
          }}
        >
          <Pencil strokeWidth={2} aria-hidden />
          Edit Home
        </button>
      ) : null}
      <div className="guide-scroll">
        <div className="guide-banner">
          {server.bannerSrc ? (
            <SoftImage
              className="guide-banner-img"
              src={server.bannerSrc}
              alt=""
              width={1280}
              height={320}
              displaySize={1280}
              loading="eager"
              fetchPriority="high"
              draggable={false}
            />
          ) : (
            <div className="guide-banner-fallback" aria-hidden="true" />
          )}
        </div>

        <div className="guide-identity">
          <div className="guide-identity-main">
            {iconSrc ? (
              <SoftImage
                className="guide-icon"
                src={iconSrc}
                alt=""
                width={72}
                height={72}
                displaySize={192}
                loading="eager"
                fetchPriority="low"
                draggable={false}
              />
            ) : (
              <span
                className="guide-icon guide-icon--fallback"
                aria-hidden="true"
              />
            )}
            <div className="guide-identity-copy">
              <h1 className="guide-name">
                <span>{server.name}</span>
                <GlyphGlobe className="guide-name-glyph" />
              </h1>
              <p className="guide-tagline">{server.subtitle}</p>
            </div>
          </div>
        </div>

        <div className="guide-grid">
          <div className="guide-main">
            <h2 className="guide-section-label">Resources</h2>
            <ul className="guide-resources">
              {guide.resources.map((resource) => {
                const channel = resolveGuideChannel(server, resource.channel);
                return (
                  <li key={resource.id}>
                    <button
                      type="button"
                      className="guide-resource"
                      onClick={() => onOpenChannel?.(resource.channel)}
                    >
                      <div className="guide-resource-copy">
                        <span className="guide-channel-tile" aria-hidden="true">
                          <ChannelGlyph channel={channel} size={22} />
                        </span>
                        <span className="guide-resource-text">
                          <span className="guide-channel-name">
                            {resource.channel}
                          </span>
                          <p className="guide-resource-body">{resource.body}</p>
                        </span>
                      </div>
                      {resource.imageSrc ? (
                        <SoftImage
                          className="guide-resource-thumb"
                          src={resource.imageSrc}
                          alt=""
                          displaySize={280}
                          draggable={false}
                        />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <aside className={`guide-about accent-${guide.accent}`}>
            <div className="guide-about-banner" aria-hidden="true" />
            <div className="guide-about-body">
              {iconSrc ? (
                <SoftImage
                  className="guide-about-icon"
                  src={iconSrc}
                  alt=""
                  displaySize={96}
                  draggable={false}
                />
              ) : null}
              <h2 className="guide-about-name">{server.name}</h2>
              <div className="guide-about-stats">
                <span>
                  <i className="guide-online-dot" aria-hidden="true" />
                  {guide.online.toLocaleString()} Online
                </span>
                <span>
                  <i className="guide-member-dot" aria-hidden="true" />
                  {guide.members.toLocaleString()} Members
                </span>
              </div>
              <p className="guide-about-text">{guide.about}</p>
              <div className="guide-tags">
                {guide.tags.map((tag) => (
                  <span key={tag} className="guide-tag">
                    {tag}
                  </span>
                ))}
              </div>
              <button type="button" className="guide-invite">
                Invite
              </button>
            </div>
          </aside>
        </div>

        {editOpen ? (
          <section className="util-editor" aria-label="Edit home">
            <div className="util-editor-head">
              <h2>Edit Home</h2>
              <button
                type="button"
                className="util-editor-close"
                onClick={() => setEditOpen(false)}
              >
                Close
              </button>
            </div>
            <label className="util-editor-field">
              <span>About</span>
              <textarea
                value={about}
                onChange={(event) => setAbout(event.target.value)}
                rows={4}
              />
            </label>
            <label className="util-editor-field">
              <span>Tags (comma-separated)</span>
              <input
                value={tagsText}
                onChange={(event) => setTagsText(event.target.value)}
              />
            </label>
            <div className="util-editor-list">
              <p>Resources</p>
              {resources.map((row, index) => (
                <div key={row.id} className="util-editor-row">
                  <input
                    value={row.channel}
                    onChange={(event) =>
                      setResources((prev) =>
                        prev.map((entry, i) =>
                          i === index
                            ? { ...entry, channel: event.target.value }
                            : entry,
                        ),
                      )
                    }
                    placeholder="Channel"
                  />
                  <input
                    value={row.body}
                    onChange={(event) =>
                      setResources((prev) =>
                        prev.map((entry, i) =>
                          i === index
                            ? { ...entry, body: event.target.value }
                            : entry,
                        ),
                      )
                    }
                    placeholder="Description"
                  />
                </div>
              ))}
            </div>
            <div className="util-editor-actions">
              <button
                type="button"
                className="ev-create-btn"
                onClick={() =>
                  setResources((prev) => [
                    ...prev,
                    { id: `res-${Date.now()}`, channel: '', body: '' },
                  ])
                }
              >
                Add Resource
              </button>
              <button
                type="button"
                className="ev-create-btn"
                onClick={() => {
                  onSaveGuide?.({
                    about,
                    tags: parsedTags,
                    resources,
                  });
                  setEditOpen(false);
                }}
              >
                Save
              </button>
            </div>
          </section>
        ) : null}
      </div>
    </section>
  );
}
