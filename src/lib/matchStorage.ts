/**
 * Match settings and results. Their own key, never mixed with `state-explorer:v1`
 * (stars, streaks, mastery are untouched by Match).
 *
 * Saves from the first Match release may carry `instantFeedback` and `best`;
 * both are ignored (Practice is always instant, and old bests didn't record a mode).
 */
export const MATCH_STORAGE_KEY = 'state-explorer:match:v1';

export type MatchMode = 'practice' | 'test';

/** One graded Test attempt. */
export interface TestAttempt {
  correct: number;
  total: number;
  /** Was the word bank on for this attempt? */
  wordBank: boolean;
  /** ISO date-time of the attempt. */
  date: string;
}

/** Saved Test results for one region. */
export interface TestRecord {
  best: TestAttempt;
  last: TestAttempt;
  attempts: number;
}

export interface MatchData {
  version: 1;
  /** Word bank of name tiles (on) or typed answers (off). Shared by Practice and Test. */
  wordBank: boolean;
  /** Last mode picked on the region picker. */
  mode: MatchMode;
  /** Graded Test results per region id. Practice never writes here. */
  tests: Record<string, TestRecord>;
  /** Finished Practice rounds per region id. */
  plays: Record<string, number>;
  /** The last round's numbering per region id (index 0 = number 1), so a restart never repeats it. */
  numbering: Record<string, string[]>;
}

export function emptyMatchData(): MatchData {
  return { version: 1, wordBank: true, mode: 'practice', tests: {}, plays: {}, numbering: {} };
}

function parseAttempt(v: unknown): TestAttempt | null {
  const a = v as Partial<TestAttempt> | null;
  if (!a || typeof a !== 'object') return null;
  if (typeof a.correct !== 'number' || typeof a.total !== 'number' || !(a.total > 0) || a.correct < 0 || a.correct > a.total) return null;
  return {
    correct: a.correct,
    total: a.total,
    wordBank: a.wordBank !== false,
    date: typeof a.date === 'string' && !Number.isNaN(Date.parse(a.date)) ? a.date : '',
  };
}

export function parseMatchData(raw: string | null): MatchData {
  const base = emptyMatchData();
  if (!raw) return base;
  try {
    const d = JSON.parse(raw) as Record<string, unknown> | null;
    if (!d || typeof d !== 'object' || Array.isArray(d)) return base;
    const tests: Record<string, TestRecord> = {};
    if (d.tests && typeof d.tests === 'object') {
      for (const [k, v] of Object.entries(d.tests as Record<string, unknown>)) {
        const r = v as Partial<TestRecord> | null;
        const best = parseAttempt(r?.best);
        const last = parseAttempt(r?.last) ?? best;
        if (r && best && last) tests[k] = { best, last, attempts: typeof r.attempts === 'number' && r.attempts >= 1 ? Math.floor(r.attempts) : 1 };
      }
    }
    const plays: Record<string, number> = {};
    if (d.plays && typeof d.plays === 'object') {
      for (const [k, v] of Object.entries(d.plays as Record<string, unknown>)) if (typeof v === 'number' && Number.isFinite(v) && v >= 0) plays[k] = Math.floor(v);
    }
    const numbering: Record<string, string[]> = {};
    if (d.numbering && typeof d.numbering === 'object' && !Array.isArray(d.numbering)) {
      for (const [k, v] of Object.entries(d.numbering as Record<string, unknown>)) {
        if (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string') && new Set(v).size === v.length) numbering[k] = v as string[];
      }
    }
    return { version: 1, wordBank: d.wordBank !== false, mode: d.mode === 'test' ? 'test' : 'practice', tests, plays, numbering };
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

/** A finished Practice round: only the play count changes. */
export function withPractice(d: MatchData, region: string): MatchData {
  return { ...d, plays: { ...d.plays, [region]: (d.plays[region] ?? 0) + 1 } };
}

/** A graded Test attempt: updates last, attempts, and best (strictly better ratio wins). */
export function withTestResult(d: MatchData, region: string, correct: number, total: number, wordBank: boolean, date: string): MatchData {
  const attempt: TestAttempt = { correct, total, wordBank, date };
  const prev = d.tests[region];
  const better = !prev || correct / total > prev.best.correct / prev.best.total;
  return { ...d, tests: { ...d.tests, [region]: { best: better ? attempt : prev.best, last: attempt, attempts: (prev?.attempts ?? 0) + 1 } } };
}

/** Remember this round's numbering for a region (read back by the next round). */
export function withNumbering(d: MatchData, region: string, order: readonly string[]): MatchData {
  return { ...d, numbering: { ...d.numbering, [region]: [...order] } };
}
