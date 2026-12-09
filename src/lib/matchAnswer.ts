/** Match: typed-answer normalizing, matching and grading (pure). */
import { STATE_BY_ABBR } from '../data/states';

const ABBREV: Record<string, string> = { n: 'north', s: 'south', w: 'west' };

/**
 * Lowercase, periods/commas become spaces, repeated spaces collapse, trim, and a
 * leading "N." / "S." / "W." becomes North / South / West ("N. Dakota", "w virginia").
 */
export function normalizeAnswer(raw: string): string {
  const words = raw
    .toLowerCase()
    .replace(/[.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (words.length > 1 && ABBREV[words[0]]) words[0] = ABBREV[words[0]];
  return words.join(' ');
}

/** Letters only, lowercase: "N.J." → "nj", "W. Va" → "wva". */
const squash = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');

/** Common short forms (besides the postal abbreviation), punctuation-insensitive. */
export const SHORT_FORMS: Readonly<Record<string, readonly string[]>> = {
  AL: ['Ala'],
  AZ: ['Ariz'],
  AR: ['Ark'],
  CA: ['Calif', 'Cal'],
  CO: ['Colo'],
  CT: ['Conn'],
  DE: ['Del'],
  FL: ['Fla'],
  IL: ['Ill'],
  IN: ['Ind'],
  KS: ['Kan', 'Kans'],
  MA: ['Mass'],
  MI: ['Mich'],
  MN: ['Minn'],
  MS: ['Miss'],
  MT: ['Mont'],
  NE: ['Neb', 'Nebr'],
  NV: ['Nev'],
  NC: ['N Car', 'N Carolina', 'North Car'],
  ND: ['N Dak', 'N Dakota', 'North Dak'],
  OK: ['Okla'],
  OR: ['Ore', 'Oreg'],
  PA: ['Penn', 'Penna'],
  SC: ['S Car', 'S Carolina', 'South Car'],
  SD: ['S Dak', 'S Dakota', 'South Dak'],
  TN: ['Tenn'],
  TX: ['Tex'],
  VT: ['Verm'],
  WA: ['Wash'],
  WV: ['W Va', 'W Virginia', 'West Va'],
  WI: ['Wis', 'Wisc'],
  WY: ['Wyo'],
};

/** Does `input` name the state `abbr`? Full name, postal abbreviation or a common short form. */
export function isMatch(input: string, abbr: string): boolean {
  const info = STATE_BY_ABBR.get(abbr);
  if (!info) return false;
  const a = normalizeAnswer(input);
  if (a === '') return false;
  if (a === normalizeAnswer(info.name)) return true;
  const sq = squash(input);
  return [abbr, ...(SHORT_FORMS[abbr] ?? [])].some((f) => squash(f) === sq);
}

export type BlankResult = 'correct' | 'wrong' | 'blank';

export interface Grade {
  results: Record<string, BlankResult>;
  correct: number;
  total: number;
}

/** Grade every blank. `answers[abbr]` is the text (typed, or the placed tile's name). */
export function gradeBlanks(order: readonly string[], answers: Readonly<Record<string, string | undefined>>): Grade {
  const results: Record<string, BlankResult> = {};
  let correct = 0;
  for (const id of order) {
    const a = answers[id];
    const r: BlankResult = !a || normalizeAnswer(a) === '' ? 'blank' : isMatch(a, id) ? 'correct' : 'wrong';
    results[id] = r;
    if (r === 'correct') correct++;
  }
  return { results, correct, total: order.length };
}

/** Fisher–Yates shuffle (returns a copy). `rng` defaults to Math.random. */
export function shuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Shuffle, retrying so a bank of 2+ tiles never comes out in the original order. */
export function shuffledBank<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  if (items.length < 2) return [...items];
  for (let tries = 0; tries < 5; tries++) {
    const s = shuffle(items, rng);
    if (s.some((x, i) => x !== items[i])) return s;
  }
  return [...items.slice(1), items[0]];
}
