#!/usr/bin/env bun
/**
 * Seeds a dev user + Echo server via the running HTTP API (no mock DB).
 * Requires: backend on SEED_API_BASE (default http://127.0.0.1:3000), DATABASE_URL on the server, Echo tables.
 *
 * Usage: `bun run seed:dev` (from repo root) with backend already running.
 *
 * Handles new-IP email OTP gates by trusting digests from recent OTP challenges
 * (local/dev convenience — not for production identity hardening).
 */
import { SQL } from 'bun';

const base = (process.env.SEED_API_BASE ?? 'http://127.0.0.1:3000').replace(
  /\/$/,
  '',
);
const username = process.env.SEED_USERNAME ?? 'devseed';
const password = process.env.SEED_PASSWORD ?? 'devseed123';
const email = process.env.SEED_EMAIL ?? 'devseed@localhost.invalid';
const serverName = process.env.SEED_SERVER_NAME ?? 'Dev seed server';

async function json(res) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { _raw: text };
  }
}

function cookieJar() {
  /** @type {Map<string, string>} */
  const jar = new Map();
  return {
    store(res) {
      const raw = res.headers.getSetCookie?.() ?? [];
      for (const line of raw) {
        const pair = line.split(';')[0];
        if (!pair) continue;
        const eq = pair.indexOf('=');
        if (eq <= 0) continue;
        const name = pair.slice(0, eq).trim();
        const value = pair.slice(eq + 1).trim();
        if (!value) jar.delete(name);
        else jar.set(name, value);
      }
    },
    header() {
      return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
    },
    get(name) {
      return jar.get(name);
    },
  };
}

async function trustLoginDigestsForUser(userId) {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    console.warn(
      'seed:dev: DATABASE_URL missing; cannot auto-trust login IP digests',
    );
    return false;
  }
  const sql = new SQL(databaseUrl);
  try {
    await sql`
      INSERT INTO auth_user_trusted_login_ips (user_id, ip_digest, first_seen_at, last_seen_at)
      SELECT ${userId}, d.ip_digest, NOW(), NOW()
      FROM (
        SELECT DISTINCT ip_digest
        FROM auth_login_email_otp_challenges
        WHERE user_id = ${userId}
          AND ip_digest IS NOT NULL
          AND btrim(ip_digest) <> ''
      ) AS d
      ON CONFLICT (user_id, ip_digest)
      DO UPDATE SET last_seen_at = NOW()
    `;
    await sql`
      UPDATE auth_users
      SET email_verified_at = COALESCE(email_verified_at, NOW())
      WHERE id = ${userId}
    `;
    return true;
  } finally {
    await sql.close?.();
  }
}

/**
 * @param {ReturnType<typeof cookieJar>} cookies
 */
async function loginOnce(cookies) {
  const loginRes = await fetch(`${base}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  cookies.store(loginRes);
  return { res: loginRes, body: await json(loginRes) };
}

async function main() {
  const cookies = cookieJar();

  let { res: loginRes, body } = await loginOnce(cookies);

  if (!loginRes.ok) {
    const regRes = await fetch(`${base}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username,
        password,
        email,
        displayName: 'Dev seed',
      }),
    });
    cookies.store(regRes);
    if (!regRes.ok) {
      const err = await json(regRes);
      console.error('Register failed:', regRes.status, err);
      process.exit(1);
    }
    body = await json(regRes);
    loginRes = regRes;
  }

  if (body?.emailIpVerificationRequired || body?.emailVerificationRequired) {
    const userId = body?.user?.id;
    if (!userId) {
      console.error('Login gate without user id:', body);
      process.exit(1);
    }
    const trusted = await trustLoginDigestsForUser(String(userId));
    if (!trusted) {
      console.error(
        'seed:dev: blocked by email/IP verification; set DATABASE_URL and retry',
      );
      process.exit(1);
    }
    ({ res: loginRes, body } = await loginOnce(cookies));
    if (body?.emailIpVerificationRequired) {
      // Challenge created a digest — trust again and retry once more.
      await trustLoginDigestsForUser(String(userId));
      ({ res: loginRes, body } = await loginOnce(cookies));
    }
  }

  if (!loginRes.ok || body?.emailIpVerificationRequired || body?.mfaRequired) {
    console.error('Login failed after seed trust:', loginRes.status, body);
    process.exit(1);
  }

  const csrf =
    (typeof body.csrfToken === 'string' && body.csrfToken) ||
    cookies.get('echo_csrf') ||
    cookies.get('__Host-echo_csrf') ||
    '';

  const cookieHeader = cookies.header();
  if (!cookieHeader && !body?.auth?.accessToken) {
    console.error('No session cookies from auth', body);
    process.exit(1);
  }

  const headers = {
    'content-type': 'application/json',
    ...(cookieHeader ? { cookie: cookieHeader } : {}),
    ...(csrf ? { 'x-csrf-token': csrf } : {}),
    ...(typeof body?.auth?.accessToken === 'string'
      ? { authorization: `Bearer ${body.auth.accessToken}` }
      : {}),
  };

  const srvRes = await fetch(`${base}/api/v1/echo/servers`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ name: serverName }),
  });
  if (!srvRes.ok) {
    const err = await json(srvRes);
    console.error('Create server failed:', srvRes.status, err);
    process.exit(1);
  }
  const created = await json(srvRes);
  console.log('seed:dev ok');
  console.log('  user:', username);
  console.log('  password:', password);
  console.log('  serverId:', created.serverId);
  console.log('  defaultChannelId:', created.defaultChannelId);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
