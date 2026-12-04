import { ChannelChatView } from '../chat';
import '../chat/chat.css';
import { ForumView } from '../forum';
import { VoiceCallView, type JoinedVoice } from '../voice';

type ChannelViewProps = {
  channelId: string;
  name: string;
  kind: 'text' | 'voice' | 'forum';
  serverId: string;
  serverName: string;
  serverChannels?: string[];
  iconKey?: string;
  highlightMessageId?: string;
  postId?: string;
  onOpenForumPost?: (postId: string) => void;
  onBackToForum?: () => void;
  joinedVoice: JoinedVoice | null;
  onJoinVoice: (voice: JoinedVoice) => void;
  onLeaveVoice: () => void;
  muted: boolean;
  deafened: boolean;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
};

export function ChannelView({
  channelId,
  name,
  kind,
  serverId,
  serverName,
  serverChannels,
  iconKey,
  highlightMessageId,
  postId,
  onOpenForumPost,
  onBackToForum,
  joinedVoice,
  onJoinVoice,
  onLeaveVoice,
  muted,
  deafened,
  onToggleMute,
  onToggleDeafen,
}: ChannelViewProps) {
  if (kind === 'voice') {
    return (
      <VoiceCallView
        channelId={channelId}
        channelName={name}
        serverId={serverId}
        iconKey={iconKey}
        joined={joinedVoice}
        onJoin={onJoinVoice}
        onLeave={onLeaveVoice}
        muted={muted}
        deafened={deafened}
        onToggleMute={onToggleMute}
        onToggleDeafen={onToggleDeafen}
      />
    );
  }

  if (kind === 'forum') {
    return (
      <ForumView
        channelId={channelId}
        name={name}
        serverId={serverId}
        iconKey={iconKey}
        postId={postId}
        onOpenPost={(id) => onOpenForumPost?.(id)}
        onBackToForum={() => onBackToForum?.()}
      />
    );
  }

  return (
    <ChannelChatView
      channelId={channelId}
      name={name}
      kind={kind}
      serverId={serverId}
      serverName={serverName}
      serverChannels={serverChannels}
      iconKey={iconKey}
      highlightMessageId={highlightMessageId}
    />
  );
}
