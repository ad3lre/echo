import {
  fetchDmThreads,
  fetchFriendRequests,
  fetchFriends,
  fetchMentionInbox,
  type LiveDmThread,
  type LiveFriend,
  type MentionInboxRow,
} from '../api';

type Listener = () => void;

type LiveDmState = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  threads: LiveDmThread[];
  friends: LiveFriend[];
  incomingRequests: { id: string; fromUserId: string }[];
  mentions: MentionInboxRow[];
  error: string | null;
};

const listeners = new Set<Listener>();
let state: LiveDmState = {
  status: 'idle',
  threads: [],
  friends: [],
  incomingRequests: [],
  mentions: [],
  error: null,
};
let bootPromise: Promise<void> | null = null;

function emit() {
  for (const listener of listeners) listener();
}

function setState(patch: Partial<LiveDmState>) {
  state = { ...state, ...patch };
  emit();
}

export function getLiveDmState(): LiveDmState {
  return state;
}

export function subscribeLiveDm(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function refreshLiveDm(): Promise<void> {
  setState({ status: 'loading', error: null });
  try {
    const [threads, friends, requests, mentions] = await Promise.all([
      fetchDmThreads(),
      fetchFriends(),
      fetchFriendRequests(),
      fetchMentionInbox(40),
    ]);
    setState({
      status: 'ready',
      threads,
      friends,
      incomingRequests: requests.incoming,
      mentions,
      error: null,
    });
  } catch (error) {
    setState({
      status: 'error',
      error: error instanceof Error ? error.message : 'Failed to load DMs',
    });
  }
}

export function bootLiveDm(): Promise<void> {
  if (bootPromise) return bootPromise;
  bootPromise = refreshLiveDm().finally(() => {
    /* keep promise for coalescing */
  });
  return bootPromise;
}

export function resetLiveDm(): void {
  bootPromise = null;
  setState({
    status: 'idle',
    threads: [],
    friends: [],
    incomingRequests: [],
    mentions: [],
    error: null,
  });
}
