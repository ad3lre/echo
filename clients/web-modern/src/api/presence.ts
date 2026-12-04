import { echoFetch } from './http';
import { getEchoRealtime } from './realtime';

export type PresenceStatusApi =
  | 'ONLINE'
  | 'AWAY'
  | 'DND'
  | 'OFFLINE'
  | 'INVISIBLE';

export async function postPresence(status: PresenceStatusApi): Promise<void> {
  await echoFetch('/presence', {
    method: 'POST',
    body: JSON.stringify({ status, client: 'web' }),
  });
  const socket = getEchoRealtime();
  socket?.emit('presence:set', { status, client: 'web' });
}
