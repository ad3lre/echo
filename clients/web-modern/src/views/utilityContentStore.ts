import type { GuideResource, ServerGuideMeta, SoftRule } from './demoContent';

type GuideDraft = {
  about: string;
  tags: string[];
  resources: GuideResource[];
};

type StoreShape = {
  guide: Record<string, GuideDraft>;
  rules: Record<string, SoftRule[]>;
};

const KEY = 'echo.webmodern.utility-content.v1';
const listeners = new Set<() => void>();
let version = 0;

let state: StoreShape = { guide: {}, rules: {} };

function emit() {
  version += 1;
  for (const listener of listeners) listener();
}

function sanitizeRule(rule: SoftRule, i: number): SoftRule {
  return {
    id: rule.id || `rule-${Date.now()}-${i}`,
    title: rule.title.trim() || `Rule ${i + 1}`,
    body: rule.body.trim() || '',
  };
}

function sanitizeGuideDraft(draft: GuideDraft): GuideDraft {
  return {
    about: draft.about.trim(),
    tags: draft.tags
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 12),
    resources: draft.resources
      .map((row, i) => ({
        id: row.id || `res-${Date.now()}-${i}`,
        channel: row.channel.trim() || `channel-${i + 1}`,
        body: row.body.trim(),
        imageSrc: row.imageSrc,
      }))
      .filter((row) => row.channel || row.body),
  };
}

function readStored(): StoreShape {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { guide: {}, rules: {} };
    const parsed = JSON.parse(raw) as Partial<StoreShape>;
    return {
      guide: parsed.guide ?? {},
      rules: parsed.rules ?? {},
    };
  } catch {
    return { guide: {}, rules: {} };
  }
}

function writeStored(next: StoreShape) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

state = readStored();

export function subscribeUtilityContent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getUtilityContentVersion(): number {
  return version;
}

export function resolveGuide(
  serverId: string,
  seed: ServerGuideMeta,
): ServerGuideMeta {
  const draft = state.guide[serverId];
  if (!draft) return seed;
  return {
    ...seed,
    about: draft.about || seed.about,
    tags: draft.tags.length ? draft.tags : seed.tags,
    resources: draft.resources.length ? draft.resources : seed.resources,
  };
}

export function saveGuide(serverId: string, draft: GuideDraft): void {
  state = {
    ...state,
    guide: {
      ...state.guide,
      [serverId]: sanitizeGuideDraft(draft),
    },
  };
  writeStored(state);
  emit();
}

export function resolveRules(serverId: string, seed: SoftRule[]): SoftRule[] {
  const draft = state.rules[serverId];
  return draft?.length ? draft : seed;
}

export function saveRules(serverId: string, rules: SoftRule[]): void {
  const next = rules
    .map((row, i) => sanitizeRule(row, i))
    .filter((row) => row.body);
  state = {
    ...state,
    rules: {
      ...state.rules,
      [serverId]: next,
    },
  };
  writeStored(state);
  emit();
}
