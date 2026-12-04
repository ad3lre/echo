import type { PollData, PollOption } from './types';

export function createPollDraft(
  question: string,
  optionTexts: string[],
  opts?: { endsAt?: string; anonymous?: boolean },
): PollData {
  const options: PollOption[] = optionTexts
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text, index) => ({
      id: `opt_${Date.now()}_${index}`,
      text,
      votes: 0,
      voterIds: [],
    }));
  return {
    question: question.trim(),
    options,
    ...(opts?.endsAt ? { endsAt: opts.endsAt } : {}),
    ...(opts?.anonymous ? { anonymous: true } : {}),
  };
}

export function isPollEnded(endsAt?: string, now = Date.now()): boolean {
  if (!endsAt) return false;
  const end = Date.parse(endsAt);
  return Number.isFinite(end) && end <= now;
}

export function togglePollVote(
  poll: PollData,
  optionId: string,
  userId: string,
): PollData {
  if (isPollEnded(poll.endsAt)) return poll;

  const alreadyOn = poll.options.some(
    (opt) => opt.id === optionId && opt.voterIds.includes(userId),
  );

  const options = poll.options.map((opt) => {
    const without = opt.voterIds.filter((id) => id !== userId);
    if (opt.id === optionId && !alreadyOn) {
      const voterIds = [...without, userId];
      return { ...opt, voterIds, votes: voterIds.length };
    }
    return { ...opt, voterIds: without, votes: without.length };
  });

  return { ...poll, options };
}

export function seedDemoPoll(): PollData {
  return {
    question: 'Which soft surface should we ship first?',
    options: [
      {
        id: 'poll_seed_a',
        text: 'Pins & polls',
        votes: 3,
        voterIds: ['mia', 'jonas', 'noah'],
      },
      {
        id: 'poll_seed_b',
        text: 'Forward + slash',
        votes: 2,
        voterIds: ['lea', 'sam'],
      },
      {
        id: 'poll_seed_c',
        text: 'GIF polish',
        votes: 1,
        voterIds: ['rio'],
      },
    ],
  };
}
