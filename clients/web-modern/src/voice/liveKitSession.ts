import { Room, RoomEvent, Track, type RemoteParticipant } from 'livekit-client';
import {
  fetchLiveKitSession,
  joinVoiceChannel,
  leaveVoiceChannel,
} from '../api';

export type LiveKitRemote = {
  identity: string;
  name: string;
  speaking: boolean;
};

type SessionState = {
  room: Room | null;
  remotes: LiveKitRemote[];
  serverId: string | null;
  channelId: string | null;
};

const listeners = new Set<() => void>();
let state: SessionState = {
  room: null,
  remotes: [],
  serverId: null,
  channelId: null,
};

function emit() {
  for (const listener of listeners) listener();
}

function setState(patch: Partial<SessionState>) {
  state = { ...state, ...patch };
  emit();
}

function remotesFromRoom(room: Room): LiveKitRemote[] {
  const rows: LiveKitRemote[] = [];
  room.remoteParticipants.forEach((participant: RemoteParticipant) => {
    rows.push({
      identity: participant.identity,
      name: participant.name || participant.identity,
      speaking: participant.isSpeaking,
    });
  });
  return rows;
}

function wireRoom(room: Room) {
  const refresh = () => setState({ remotes: remotesFromRoom(room) });
  room.on(RoomEvent.ParticipantConnected, refresh);
  room.on(RoomEvent.ParticipantDisconnected, refresh);
  room.on(RoomEvent.ActiveSpeakersChanged, refresh);
  room.on(RoomEvent.TrackSubscribed, refresh);
  room.on(RoomEvent.TrackUnsubscribed, refresh);
  room.on(RoomEvent.TrackMuted, () => refresh());
  room.on(RoomEvent.TrackUnmuted, () => refresh());
}

export function subscribeLiveKitSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLiveKitSessionState(): SessionState {
  return state;
}

export async function connectLiveKitVoice(
  serverId: string,
  channelId: string,
): Promise<void> {
  await disconnectLiveKitVoice();
  await joinVoiceChannel(serverId, channelId);
  const session = await fetchLiveKitSession(serverId, channelId);
  const room = new Room({
    adaptiveStream: true,
    dynacast: true,
  });
  wireRoom(room);
  await room.connect(session.url, session.token);
  await room.localParticipant.setMicrophoneEnabled(true);
  setState({
    room,
    remotes: remotesFromRoom(room),
    serverId,
    channelId,
  });
}

export async function disconnectLiveKitVoice(): Promise<void> {
  const { room, serverId, channelId } = state;
  if (room) {
    try {
      await room.disconnect();
    } catch {
      /* ignore */
    }
  }
  if (serverId) {
    try {
      await leaveVoiceChannel(serverId, channelId ?? undefined);
    } catch {
      /* ignore */
    }
  }
  setState({
    room: null,
    remotes: [],
    serverId: null,
    channelId: null,
  });
}

export async function setLiveKitMicEnabled(enabled: boolean): Promise<void> {
  const room = state.room;
  if (!room) return;
  await room.localParticipant.setMicrophoneEnabled(enabled);
}

export async function setLiveKitCameraEnabled(enabled: boolean): Promise<void> {
  const room = state.room;
  if (!room) return;
  await room.localParticipant.setCameraEnabled(enabled);
}

export async function setLiveKitScreenShareEnabled(
  enabled: boolean,
): Promise<void> {
  const room = state.room;
  if (!room) return;
  await room.localParticipant.setScreenShareEnabled(enabled);
}

export function liveKitHasAudio(identity: string): boolean {
  const room = state.room;
  if (!room) return false;
  const participant = room.remoteParticipants.get(identity);
  if (!participant) return false;
  for (const pub of participant.trackPublications.values()) {
    if (pub.kind === Track.Kind.Audio && !pub.isMuted) return true;
  }
  return false;
}
