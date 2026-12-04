import { echoFetch } from './http';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

export type LiveKitSession = {
  url: string;
  token: string;
  roomName: string;
  bitrateBps: number | null;
};

export async function joinVoiceChannel(
  serverId: string,
  channelId: string,
): Promise<void> {
  await echoFetch(
    `/servers/${encodeURIComponent(serverId)}/channels/${encodeURIComponent(channelId)}/voice/join`,
    { method: 'POST' },
  );
}

export async function leaveVoiceChannel(
  serverId: string,
  channelId?: string,
): Promise<void> {
  const query = channelId?.trim()
    ? `?channelId=${encodeURIComponent(channelId.trim())}`
    : '';
  await echoFetch(
    `/servers/${encodeURIComponent(serverId)}/voice/leave${query}`,
    { method: 'POST' },
  );
}

export async function fetchVoiceParticipants(
  serverId: string,
  channelId: string,
): Promise<string[]> {
  const raw = asRecord(
    await echoFetch(
      `/servers/${encodeURIComponent(serverId)}/channels/${encodeURIComponent(channelId)}/voice/participants`,
    ),
  );
  return Array.isArray(raw.participants)
    ? raw.participants.filter((id): id is string => typeof id === 'string')
    : [];
}

export async function fetchLiveKitSession(
  serverId: string,
  channelId: string,
): Promise<LiveKitSession> {
  const raw = asRecord(
    await echoFetch(
      `/servers/${encodeURIComponent(serverId)}/channels/${encodeURIComponent(channelId)}/voice/livekit-session`,
      { method: 'POST', body: JSON.stringify({}) },
    ),
  );
  const url = typeof raw.url === 'string' ? raw.url : '';
  const token = typeof raw.token === 'string' ? raw.token : '';
  const roomName = typeof raw.roomName === 'string' ? raw.roomName : '';
  if (!url || !token || !roomName) {
    throw new Error('Invalid LiveKit session response');
  }
  return {
    url,
    token,
    roomName,
    bitrateBps: typeof raw.bitrateBps === 'number' ? raw.bitrateBps : null,
  };
}
