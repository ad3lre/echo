import { lazy, Suspense, useSyncExternalStore, type ReactNode } from 'react';
import { canManageChannels } from '../live/permissions';
import type { ServerPanelModel } from '../server-panel';
import type { JoinedVoice } from '../voice';
import { guideForServer, rulesForServer } from './demoContent';
import { HomeView } from './HomeView';
import { UtilityMembersShell } from './UtilityMembersShell';
import {
  getUtilityContentVersion,
  resolveGuide,
  resolveRules,
  saveGuide,
  saveRules,
  subscribeUtilityContent,
} from './utilityContentStore';
import type { WorkspaceView } from './types';

function withMembers(serverId: string, node: ReactNode) {
  return <UtilityMembersShell serverId={serverId}>{node}</UtilityMembersShell>;
}

const ChannelView = lazy(() =>
  import('./ChannelView').then((m) => ({ default: m.ChannelView })),
);
const EventsView = lazy(() =>
  import('./EventsView').then((m) => ({ default: m.EventsView })),
);
const RulesView = lazy(() =>
  import('./RulesView').then((m) => ({ default: m.RulesView })),
);

type WorkspaceProps = {
  server: ServerPanelModel;
  view: WorkspaceView;
  onViewChange: (view: WorkspaceView) => void;
  joinedVoice: JoinedVoice | null;
  onJoinVoice: (voice: JoinedVoice) => void;
  onLeaveVoice: () => void;
  muted: boolean;
  deafened: boolean;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
};

export function Workspace({
  server,
  view,
  onViewChange,
  joinedVoice,
  onJoinVoice,
  onLeaveVoice,
  muted,
  deafened,
  onToggleMute,
  onToggleDeafen,
}: WorkspaceProps) {
  const utilityVersion = useSyncExternalStore(
    subscribeUtilityContent,
    getUtilityContentVersion,
    () => 0,
  );
  void utilityVersion;
  const canEditUtility = canManageChannels(server.id);
  const guide = resolveGuide(server.id, guideForServer(server.id));
  const rules = resolveRules(server.id, rulesForServer(server.id));

  if (view.kind === 'utility') {
    switch (view.id) {
      case 'home':
        return withMembers(
          server.id,
          <HomeView
            server={server}
            canEdit={canEditUtility}
            guideOverride={guide}
            onSaveGuide={(next) => saveGuide(server.id, next)}
            onOpenChannel={(channelName) => {
              const match = server.textChannels.find(
                (channel) => channel.name === channelName,
              );
              if (!match) return;
              onViewChange({
                kind: 'text',
                channelId: match.id,
                name: match.name,
                iconKey: match.iconKey,
              });
            }}
          />,
        );
      case 'events':
        return withMembers(
          server.id,
          <Suspense fallback={null}>
            <EventsView
              serverId={server.id}
              serverName={server.name}
              canCreate={canManageChannels(server.id)}
            />
          </Suspense>,
        );
      case 'rules':
        return withMembers(
          server.id,
          <Suspense fallback={null}>
            <RulesView
              serverId={server.id}
              serverName={server.name}
              canEdit={canEditUtility}
              rulesOverride={rules}
              onSaveRules={(next) => saveRules(server.id, next)}
            />
          </Suspense>,
        );
    }
  }

  return (
    <Suspense fallback={null}>
      <ChannelView
        channelId={view.channelId}
        name={view.name}
        kind={view.kind}
        serverId={server.id}
        serverName={server.name}
        serverChannels={server.textChannels.map((channel) => channel.name)}
        iconKey={view.iconKey}
        highlightMessageId={
          view.kind === 'text' ? view.highlightMessageId : undefined
        }
        postId={view.kind === 'forum' ? view.postId : undefined}
        onOpenForumPost={
          view.kind === 'forum'
            ? (postId) =>
                onViewChange({
                  kind: 'forum',
                  channelId: view.channelId,
                  name: view.name,
                  iconKey: view.iconKey,
                  postId,
                })
            : undefined
        }
        onBackToForum={
          view.kind === 'forum'
            ? () =>
                onViewChange({
                  kind: 'forum',
                  channelId: view.channelId,
                  name: view.name,
                  iconKey: view.iconKey,
                })
            : undefined
        }
        joinedVoice={joinedVoice}
        onJoinVoice={onJoinVoice}
        onLeaveVoice={onLeaveVoice}
        muted={muted}
        deafened={deafened}
        onToggleMute={onToggleMute}
        onToggleDeafen={onToggleDeafen}
      />
    </Suspense>
  );
}
