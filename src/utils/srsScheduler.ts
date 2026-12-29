import { SavedMistake } from '../types';

const SRS_INTERVALS_DAYS = [1, 3, 7, 14];

/**
 * Returns true if an unresolved mistake is due for spaced-repetition review today.
 */
export function isMistakeDue(mistake: SavedMistake, nowMs = Date.now()): boolean {
  if (!mistake || mistake.isResolved) return false;
  if (!mistake.nextReviewAt) return true; // Newly logged mistakes are immediately due
  const dueTs = new Date(mistake.nextReviewAt).getTime();
  return Number.isNaN(dueTs) || dueTs <= nowMs;
}

/**
 * Filters all mistakes currently due for review today.
 */
export function getDueMistakes(mistakes: SavedMistake[], nowMs = Date.now()): SavedMistake[] {
  return (mistakes || []).filter(m => isMistakeDue(m, nowMs));
}

/**
 * Advances a mistake along the Anki-style 1d -> 3d -> 7d -> 14d schedule.
 * Completing the 14d review marks the mistake as resolved; missing resets to 1d.
 */
export function advanceSrsSchedule(mistake: SavedMistake, wasCorrect: boolean): SavedMistake {
  const now = Date.now();
  const currentInterval = mistake.intervalDays || 0;
  const currentIdx = SRS_INTERVALS_DAYS.indexOf(currentInterval);

  if (!wasCorrect) {
    const nextMs = now + SRS_INTERVALS_DAYS[0] * 24 * 60 * 60 * 1000;
    return {
      ...mistake,
      intervalDays: SRS_INTERVALS_DAYS[0],
      nextReviewAt: new Date(nextMs).toISOString(),
      reviewCount: (mistake.reviewCount || 0) + 1,
      isResolved: false
    };
  }

  const nextIdx = currentIdx + 1;
  if (nextIdx >= SRS_INTERVALS_DAYS.length) {
    return {
      ...mistake,
      intervalDays: 14,
      nextReviewAt: new Date(now + 14 * 24 * 60 * 60 * 1000).toISOString(),
      reviewCount: (mistake.reviewCount || 0) + 1,
      isResolved: true
    };
  }

  const nextDays = SRS_INTERVALS_DAYS[nextIdx];
  return {
    ...mistake,
    intervalDays: nextDays,
    nextReviewAt: new Date(now + nextDays * 24 * 60 * 60 * 1000).toISOString(),
    reviewCount: (mistake.reviewCount || 0) + 1,
    isResolved: false
  };
}
