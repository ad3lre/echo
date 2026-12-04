import { echoFetch } from './http';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function readString(rec: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = rec[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

export type CreateServerResult = {
  serverId: string;
  defaultChannelId: string;
};

export type JoinServerResult = {
  serverId: string;
  alreadyMember: boolean;
};

export type ServerPreferencesPatch = {
  name?: string;
  iconUrl?: string;
  bannerUrl?: string;
  bannerPositionY?: number;
  description?: string;
  tags?: string[];
  vanityCode?: string;
  listedInDirectory?: boolean;
};

export async function createServer(body: {
  name: string;
  iconUrl?: string;
}): Promise<CreateServerResult> {
  const raw = asRecord(
    await echoFetch('/servers', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  );
  return {
    serverId: readString(raw, 'serverId', 'id'),
    defaultChannelId: readString(raw, 'defaultChannelId', 'default_channel_id'),
  };
}

export async function joinDirectoryServer(
  serverId: string,
): Promise<JoinServerResult> {
  const raw = asRecord(
    await echoFetch(`/servers/${encodeURIComponent(serverId)}/join-directory`, {
      method: 'POST',
    }),
  );
  return {
    serverId: readString(raw, 'serverId', 'id') || serverId,
    alreadyMember: Boolean(raw.alreadyMember),
  };
}

export async function leaveServer(serverId: string): Promise<void> {
  await echoFetch(`/servers/${encodeURIComponent(serverId)}/leave`, {
    method: 'POST',
  });
}

export async function deleteServer(serverId: string): Promise<void> {
  await echoFetch(`/servers/${encodeURIComponent(serverId)}`, {
    method: 'DELETE',
  });
}

export async function patchServerPreferences(
  serverId: string,
  body: ServerPreferencesPatch,
): Promise<void> {
  await echoFetch(`/servers/${encodeURIComponent(serverId)}/preferences`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function putServerNotificationLevel(
  serverId: string,
  level: string,
): Promise<void> {
  await echoFetch(
    `/servers/${encodeURIComponent(serverId)}/notification-preferences`,
    {
      method: 'PUT',
      body: JSON.stringify({ level }),
    },
  );
}
