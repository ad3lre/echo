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

export type LiveRole = {
  id: string;
  name: string;
  color?: string;
  position?: number;
};

export type LiveBan = {
  userId: string;
  reason?: string;
  createdAt?: string;
};

export type LiveAuditRow = {
  id: string;
  action: string;
  actorId?: string;
  targetId?: string;
  createdAt?: string;
  summary?: string;
};

export async function fetchServerRoles(serverId: string): Promise<LiveRole[]> {
  const raw = asRecord(
    await echoFetch(`/servers/${encodeURIComponent(serverId)}/roles`),
  );
  const list = Array.isArray(raw.roles)
    ? raw.roles
    : Array.isArray(raw)
      ? raw
      : [];
  const out: LiveRole[] = [];
  for (const row of list) {
    const rec = asRecord(row);
    const id = readString(rec, 'id');
    if (!id) continue;
    out.push({
      id,
      name: readString(rec, 'name') || 'Role',
      color: readString(rec, 'color') || undefined,
      position: typeof rec.position === 'number' ? rec.position : undefined,
    });
  }
  return out;
}

export async function createServerRole(
  serverId: string,
  body: { name: string; color?: string },
): Promise<LiveRole> {
  const raw = asRecord(
    await echoFetch(`/servers/${encodeURIComponent(serverId)}/roles`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  );
  const role = asRecord(raw.role ?? raw);
  return {
    id: readString(role, 'id'),
    name: readString(role, 'name') || body.name,
    color: readString(role, 'color') || body.color,
  };
}

export async function fetchServerBans(serverId: string): Promise<LiveBan[]> {
  const raw = asRecord(
    await echoFetch(`/servers/${encodeURIComponent(serverId)}/bans`),
  );
  const list = Array.isArray(raw.bans)
    ? raw.bans
    : Array.isArray(raw)
      ? raw
      : [];
  const out: LiveBan[] = [];
  for (const row of list) {
    const rec = asRecord(row);
    const userId = readString(rec, 'userId', 'targetUserId', 'id');
    if (!userId) continue;
    out.push({
      userId,
      reason: readString(rec, 'reason') || undefined,
      createdAt: readString(rec, 'createdAt', 'bannedAt') || undefined,
    });
  }
  return out;
}

export async function postModerationAction(
  serverId: string,
  body: {
    action: 'ban' | 'unban';
    targetUserId: string;
    reason?: string;
  },
): Promise<void> {
  await echoFetch(`/servers/${encodeURIComponent(serverId)}/moderation`, {
    method: 'POST',
    body: JSON.stringify({
      action: body.action,
      targetUserId: body.targetUserId,
      meta: { reason: body.reason || 'Moderation action' },
    }),
  });
}

export async function fetchAuditLog(
  serverId: string,
  limit = 50,
): Promise<LiveAuditRow[]> {
  const raw = asRecord(
    await echoFetch(
      `/servers/${encodeURIComponent(serverId)}/audit?limit=${limit}`,
    ),
  );
  const list = Array.isArray(raw.entries)
    ? raw.entries
    : Array.isArray(raw.rows)
      ? raw.rows
      : Array.isArray(raw)
        ? raw
        : [];
  return list
    .map((row, index) => {
      const rec = asRecord(row);
      const id = readString(rec, 'id') || `audit-${index}`;
      return {
        id,
        action: readString(rec, 'action', 'type', 'kind') || 'action',
        actorId: readString(rec, 'actorId', 'actor_id') || undefined,
        targetId: readString(rec, 'targetId', 'target_id') || undefined,
        createdAt: readString(rec, 'createdAt', 'timestamp') || undefined,
        summary: readString(rec, 'summary', 'message', 'detail') || undefined,
      } satisfies LiveAuditRow;
    })
    .filter(Boolean);
}
