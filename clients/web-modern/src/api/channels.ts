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

export type ChannelKind = 'text' | 'voice' | 'forum' | 'stage';

export async function createChannel(
  serverId: string,
  body: {
    name: string;
    type: ChannelKind;
    categoryId: string;
    iconKey?: string;
  },
): Promise<{ channelId: string }> {
  const raw = asRecord(
    await echoFetch(`/servers/${encodeURIComponent(serverId)}/channels`, {
      method: 'POST',
      body: JSON.stringify({
        name: body.name.trim(),
        type: body.type,
        categoryId: body.categoryId.trim(),
        ...(body.iconKey?.trim() ? { iconKey: body.iconKey.trim() } : {}),
      }),
    }),
  );
  return { channelId: readString(raw, 'channelId', 'id') };
}

export async function patchChannel(
  channelId: string,
  body: { name?: string; categoryId?: string; siblingIndex?: number },
): Promise<void> {
  await echoFetch(`/channels/${encodeURIComponent(channelId)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteChannel(channelId: string): Promise<void> {
  await echoFetch(`/channels/${encodeURIComponent(channelId)}`, {
    method: 'DELETE',
  });
}

export async function createCategory(
  serverId: string,
  body: { name: string; position?: number },
): Promise<{ categoryId: string }> {
  const raw = asRecord(
    await echoFetch(`/servers/${encodeURIComponent(serverId)}/categories`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  );
  return { categoryId: readString(raw, 'categoryId', 'id') };
}

export async function patchCategory(
  serverId: string,
  categoryId: string,
  body: { name?: string; position?: number; siblingIndex?: number },
): Promise<void> {
  await echoFetch(
    `/servers/${encodeURIComponent(serverId)}/categories/${encodeURIComponent(categoryId)}`,
    { method: 'PATCH', body: JSON.stringify(body) },
  );
}

export async function deleteCategory(
  serverId: string,
  categoryId: string,
): Promise<void> {
  await echoFetch(
    `/servers/${encodeURIComponent(serverId)}/categories/${encodeURIComponent(categoryId)}`,
    { method: 'DELETE' },
  );
}
