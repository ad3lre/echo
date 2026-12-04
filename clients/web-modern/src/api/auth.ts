import { authFetch, EchoHttpError } from './http';

export type EchoAuthUser = {
  id: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  email?: string;
  bio?: string;
  bannerImage?: string;
  bannerColor?: string;
  customStatus?: string;
  status?: 'ONLINE' | 'AWAY' | 'DND' | 'OFFLINE';
};

function normalizeAuthUser(raw: unknown): EchoAuthUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  const id = typeof rec.id === 'string' ? rec.id : '';
  if (!id) return null;
  const username =
    (typeof rec.username === 'string' && rec.username) ||
    (typeof rec.name === 'string' && rec.name) ||
    id;
  const displayName =
    (typeof rec.displayName === 'string' && rec.displayName) ||
    (typeof rec.display_name === 'string' && rec.display_name) ||
    undefined;
  const avatarUrl =
    (typeof rec.avatarUrl === 'string' && rec.avatarUrl) ||
    (typeof rec.avatar_url === 'string' && rec.avatar_url) ||
    (typeof rec.pfp === 'string' && rec.pfp) ||
    undefined;
  const email = typeof rec.email === 'string' ? rec.email : undefined;
  const bio =
    (typeof rec.bio === 'string' && rec.bio) ||
    (typeof rec.aboutMe === 'string' && rec.aboutMe) ||
    (typeof rec.about_me === 'string' && rec.about_me) ||
    undefined;
  const bannerImage =
    (typeof rec.bannerImage === 'string' && rec.bannerImage) ||
    (typeof rec.banner_image === 'string' && rec.banner_image) ||
    (typeof rec.bannerUrl === 'string' && rec.bannerUrl) ||
    (typeof rec.banner_url === 'string' && rec.banner_url) ||
    undefined;
  const bannerColor =
    (typeof rec.bannerColor === 'string' && rec.bannerColor) ||
    (typeof rec.banner_color === 'string' && rec.banner_color) ||
    undefined;
  const customStatus =
    (typeof rec.customStatus === 'string' && rec.customStatus) ||
    (typeof rec.custom_status === 'string' && rec.custom_status) ||
    (typeof rec.statusText === 'string' && rec.statusText) ||
    undefined;
  const statusRaw =
    (typeof rec.status === 'string' && rec.status) ||
    (typeof rec.presence === 'string' && rec.presence) ||
    (typeof rec.presenceStatus === 'string' && rec.presenceStatus) ||
    (typeof rec.presence_status === 'string' && rec.presence_status) ||
    '';
  const status = /^(ONLINE|AWAY|DND|OFFLINE)$/i.test(statusRaw)
    ? (statusRaw.toUpperCase() as EchoAuthUser['status'])
    : undefined;
  return {
    id,
    username,
    displayName: displayName || undefined,
    avatarUrl: avatarUrl?.trim() || undefined,
    email,
    bio: bio?.trim() || undefined,
    bannerImage: bannerImage?.trim() || undefined,
    bannerColor: bannerColor?.trim() || undefined,
    customStatus: customStatus?.trim() || undefined,
    status,
  };
}

export async function fetchAuthMe(): Promise<EchoAuthUser | null> {
  try {
    const data = (await authFetch('/me')) as { user?: unknown };
    return normalizeAuthUser(data.user);
  } catch (error) {
    if (error instanceof EchoHttpError && error.status === 401) {
      try {
        await authFetch('/refresh', { method: 'POST', body: '{}' });
        const data = (await authFetch('/me')) as { user?: unknown };
        return normalizeAuthUser(data.user);
      } catch {
        return null;
      }
    }
    return null;
  }
}

export type PatchAuthMeBody = {
  displayName?: string;
  username?: string;
  pfp?: string;
  bio?: string;
  bannerImage?: string;
  bannerColor?: string;
};

export async function patchAuthMe(
  body: PatchAuthMeBody,
): Promise<EchoAuthUser | null> {
  const data = (await authFetch('/me', {
    method: 'PATCH',
    body: JSON.stringify(body),
  })) as { user?: unknown };
  return normalizeAuthUser(data.user);
}
