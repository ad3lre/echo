import {
  AlertTriangle,
  Ban,
  ClipboardList,
  Compass,
  Info,
  KeyRound,
  Tags,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type {
  ChannelCategoryGroup,
  ServerPanelModel,
} from '../server-panel/types';
import { seedManagedRoles, type ManagedRole } from './managedRoles';
import {
  AccessSection,
  AuditLogSection,
  BansSection,
  DangerZoneSection,
  MembersSection,
  OverviewSection,
  RolesSection,
  SecuritySection,
} from './sections';
import {
  SERVER_SETTINGS_SECTION_COPY,
  SERVER_SETTINGS_SECTION_GROUPS,
  defaultServerSettings,
  type ServerSettingsGroup,
  type ServerSettingsSection,
  type ServerSettingsState,
} from './types';
import '../channel-settings/channel-settings.css';
import './server-settings.css';

type ServerSettingsModalProps = {
  server: ServerPanelModel | null;
  canManage: boolean;
  canLeave: boolean;
  /** Live category layout for welcome channels. */
  structure?: ChannelCategoryGroup[];
  initialSection?: ServerSettingsSection;
  onClose: () => void;
  onSave: (next: ServerSettingsState) => void;
  onRolesChange?: (serverId: string, roles: ManagedRole[]) => void;
  onLeave: (serverId: string) => void;
  onDelete?: (serverId: string) => void;
};

const SECTION_ICONS: Record<ServerSettingsSection, ReactNode> = {
  Overview: <Info strokeWidth={2} />,
  Members: <Users strokeWidth={2} />,
  Roles: <Tags strokeWidth={2} />,
  Security: <KeyRound strokeWidth={2} />,
  Access: <Compass strokeWidth={2} />,
  Bans: <Ban strokeWidth={2} />,
  'Audit Log': <ClipboardList strokeWidth={2} />,
  'Danger Zone': <AlertTriangle strokeWidth={2} />,
};

function groupForSection(section: ServerSettingsSection): ServerSettingsGroup {
  for (const group of SERVER_SETTINGS_SECTION_GROUPS) {
    if (group.items.includes(section)) return group.label;
  }
  return 'General';
}

export function ServerSettingsModal({
  server,
  canManage,
  canLeave,
  structure,
  initialSection = 'Overview',
  onClose,
  onSave,
  onRolesChange,
  onLeave,
  onDelete,
}: ServerSettingsModalProps) {
  const [tab, setTab] = useState<ServerSettingsSection>(initialSection);
  const [draft, setDraft] = useState<ServerSettingsState | null>(null);
  const [roles, setRoles] = useState<ManagedRole[]>([]);

  useEffect(() => {
    if (!server) {
      setDraft(null);
      setRoles([]);
      setTab(initialSection);
      return;
    }
    const seededRoles = seedManagedRoles(server.id);
    const next: ServerSettingsState = {
      ...defaultServerSettings({
        id: server.id,
        name: server.name,
        subtitle: server.subtitle,
      }),
      bannerSrc: server.bannerSrc,
      iconSrc: server.iconSrc,
      welcomeChannelId: server.textChannels[0]?.id ?? '',
    };
    setDraft(next);
    setRoles(seededRoles);
    setTab(initialSection);
    void import('../live/liveRolesStore').then(({ ensureLiveRoles }) =>
      ensureLiveRoles(server.id).then(() => {
        setRoles(seedManagedRoles(server.id));
      }),
    );
    // Seed once per open — live onSave updates must not remount draft/tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server?.id, initialSection]);

  useEffect(() => {
    if (!server) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [server, onClose]);

  const groups = useMemo(() => {
    return SERVER_SETTINGS_SECTION_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!canManage) return false;
        if (item === 'Danger Zone') return canManage || canLeave;
        return true;
      }),
    })).filter((group) => group.items.length > 0);
  }, [canManage, canLeave]);

  if (!server || !draft || !canManage) return null;

  const activeGroup = groupForSection(tab);
  const isDanger = tab === 'Danger Zone';

  const patch = (partial: Partial<ServerSettingsState>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...partial };
      onSave(next);
      return next;
    });
  };

  const textChannels =
    structure?.flatMap((group) => group.textChannels ?? []) ??
    server.textChannels;

  return createPortal(
    <div className="cs-root" role="presentation" onClick={onClose}>
      <div
        className="cs-modal ss-modal ss-modal-shell"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ss-title"
        onClick={(event) => event.stopPropagation()}
      >
        <aside className="cs-sidebar">
          <p className="cs-kicker ss-nav-accent">Server settings</p>
          <h2 id="ss-title" className="cs-sidebar-title" title={draft.name}>
            {draft.name}
          </h2>
          <p className="cs-sidebar-sub">{draft.subtitle || 'Community'}</p>

          <div className="cs-nav" role="tablist" aria-label="Settings sections">
            {groups.map((group) => (
              <div
                key={group.label}
                className={`ss-nav-group ${group.label === 'Danger zone' ? 'is-danger-group' : ''}`}
              >
                <p
                  className={`cs-kicker ss-nav-group-label ss-nav-accent ${group.label === 'Danger zone' ? 'is-danger' : ''}`}
                >
                  {group.label}
                </p>
                {group.items.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    className={`cs-nav-item ${tab === id ? 'is-active' : ''} ${id === 'Danger Zone' ? 'is-danger' : ''}`}
                    onClick={() => setTab(id)}
                  >
                    {SECTION_ICONS[id]}
                    <span>{id}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </aside>

        <div className="cs-content">
          <div className="cs-content-head ss-content-head">
            <div className="ss-head-copy">
              <p
                className={`ss-group-kicker ${isDanger ? 'is-danger' : ''}`}
                aria-hidden
              >
                {activeGroup}
              </p>
              <h3
                className={`cs-content-title ss-section-title ${isDanger ? 'is-danger' : ''}`}
              >
                {tab}
              </h3>
              <p className="cs-content-desc">
                {SERVER_SETTINGS_SECTION_COPY[tab]}
              </p>
            </div>
            <button
              type="button"
              className="ss-exit"
              aria-label="Exit"
              onClick={onClose}
            >
              Exit
            </button>
          </div>

          <div
            className={`cs-content-body ${tab === 'Roles' ? 'is-flush' : ''}`}
          >
            {tab === 'Overview' ? (
              <OverviewSection
                draft={draft}
                canManage={canManage}
                onPatch={patch}
                textChannels={textChannels}
                bannerSrc={draft.bannerSrc}
                iconSrc={draft.iconSrc}
              />
            ) : null}

            {tab === 'Members' ? (
              <MembersSection serverId={server.id} canManage={canManage} />
            ) : null}

            {tab === 'Roles' ? (
              <RolesSection
                serverId={server.id}
                canManage={canManage}
                roles={roles}
                onChange={(next) => {
                  setRoles(next);
                  onRolesChange?.(server.id, next);
                }}
              />
            ) : null}

            {tab === 'Security' ? (
              <SecuritySection
                draft={draft}
                canManage={canManage}
                onPatch={patch}
              />
            ) : null}

            {tab === 'Access' ? (
              <AccessSection
                draft={draft}
                canManage={canManage}
                onPatch={patch}
              />
            ) : null}

            {tab === 'Bans' ? (
              <BansSection canManage={canManage} serverId={server.id} />
            ) : null}

            {tab === 'Audit Log' ? (
              <AuditLogSection serverId={server.id} serverName={draft.name} />
            ) : null}

            {tab === 'Danger Zone' ? (
              <DangerZoneSection
                serverId={server.id}
                serverName={draft.name}
                canManage={canManage}
                canLeave={canLeave}
                onLeave={() => {
                  onLeave(server.id);
                  onClose();
                }}
                onDelete={() => {
                  onDelete?.(server.id);
                  onClose();
                }}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
