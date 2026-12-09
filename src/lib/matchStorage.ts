/**
 * Match settings and results. Their own key, never mixed with `state-explorer:v1`
 * (stars, streaks, mastery are untouched by Match).
 */
export const MATCH_STORAGE_KEY = 'state-explorer:match:v1';

export interface MatchBest {
  correct: number;
  total: number;
}

export interface MatchData {
  version: 1;
  /** Word bank of name tiles (on) or typed answers (off). */
  wordBank: boolean;
  /** Check each blank as soon as it is filled. */
  instantFeedback: boolean;
  /** Best graded score per region id. */
  best: Record<string, MatchBest>;
  /** Number of finished rounds per region id. */
  plays: Record<string, number>;
}

export function emptyMatchData(): MatchData {
  return { version: 1, wordBank: true, instantFeedback: true, best: {}, plays: {} };
}

export function parseMatchData(raw: string | null): MatchData {
  const base = emptyMatchData();
  if (!raw) return base;
  try {
    const d = JSON.parse(raw) as Record<string, unknown> | null;
    if (!d || typeof d !== 'object' || Array.isArray(d)) return base;
    const best: Record<string, MatchBest> = {};
    if (d.best && typeof d.best === 'object') {
      for (const [k, v] of Object.entries(d.best as Record<string, unknown>)) {
        const b = v as Partial<MatchBest> | null;
        if (b && typeof b.correct === 'number' && typeof b.total === 'number' && b.total > 0 && b.correct >= 0 && b.correct <= b.total) best[k] = { correct: b.correct, total: b.total };
      }
    }
    const plays: Record<string, number> = {};
    if (d.plays && typeof d.plays === 'object') {
      for (const [k, v] of Object.entries(d.plays as Record<string, unknown>)) if (typeof v === 'number' && Number.isFinite(v) && v >= 0) plays[k] = Math.floor(v);
    }
    return {
      version: 1,
      wordBank: d.wordBank !== false,
      instantFeedback: d.instantFeedback !== false,
      best,
      plays,
    };
  } catch {
    return base;
  }
}

export function loadMatchData(): MatchData {
  try {
    return parseMatchData(localStorage.getItem(MATCH_STORAGE_KEY));
  } catch {
    return emptyMatchData();
  }
}

export function saveMatchData(d: MatchData): void {
  try {
    localStorage.setItem(MATCH_STORAGE_KEY, JSON.stringify(d));
  } catch {
    // storage full or blocked: Match still works for this session
  }
}

/** Record a finished round (best score by ratio, play count). */
export function withMatchResult(d: MatchData, region: string, correct: number, total: number): MatchData {
  const prev = d.best[region];
  const better = total > 0 && (!prev || correct / total > prev.correct / prev.total);
  return {
    ...d,
    best: better ? { ...d.best, [region]: { correct, total } } : d.best,
    plays: { ...d.plays, [region]: (d.plays[region] ?? 0) + 1 },
  };
}
