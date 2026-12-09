/** Match: the pure game state (tiles, blanks, typed answers) and its transitions. */
import { REGIONS, type Region } from '../data/regions';
import { stateName } from '../data/states';
import { isMatch, shuffledBank } from './matchAnswer';

export interface MatchState {
  /** Blank order: blank n is `order[n - 1]`; the right answer for a blank is its own state. */
  order: readonly string[];
  /** All name tiles (state abbrs) in their shuffled bank order. */
  bank: readonly string[];
  /** Word bank mode: blank → tile placed there (not yet locked). */
  placed: Readonly<Record<string, string>>;
  /** Typed mode: blank → text. */
  typed: Readonly<Record<string, string>>;
  /** Blanks locked in as correct. */
  locked: readonly string[];
}

export type PlaceResult = 'locked' | 'wrong' | 'placed' | 'ignored';

export function newGame(order: readonly string[], rng?: () => number): MatchState {
  return { order, bank: shuffledBank(order, rng), placed: {}, typed: {}, locked: [] };
}

export const isLocked = (s: MatchState, blank: string) => s.locked.includes(blank);

/** Tiles that are in a blank or locked (so not in the bank). */
export function usedTiles(s: MatchState): Set<string> {
  return new Set([...Object.values(s.placed), ...s.locked]);
}

/** Tiles still sitting in the bank, in bank order. */
export function availableTiles(s: MatchState): string[] {
  const used = usedTiles(s);
  return s.bank.filter((t) => !used.has(t));
}

const without = <T,>(o: Readonly<Record<string, T>>, k: string): Record<string, T> => {
  const { [k]: _gone, ...rest } = o;
  void _gone;
  return rest;
};

/** Put `tile` into `blank`. With `instant`, it's checked right away: right locks, wrong bounces back to the bank. */
export function placeTile(s: MatchState, tile: string, blank: string, instant: boolean): { state: MatchState; result: PlaceResult } {
  if (!s.order.includes(blank) || !s.bank.includes(tile) || isLocked(s, blank) || usedTiles(s).has(tile)) return { state: s, result: 'ignored' };
  if (instant) {
    if (tile === blank) return { state: { ...s, placed: without(s.placed, blank), locked: [...s.locked, blank] }, result: 'locked' };
    return { state: { ...s, placed: without(s.placed, blank) }, result: 'wrong' };
  }
  return { state: { ...s, placed: { ...s.placed, [blank]: tile } }, result: 'placed' };
}

/** Tap a filled, unlocked blank: its tile goes back to the bank. */
export function returnTile(s: MatchState, blank: string): MatchState {
  if (isLocked(s, blank) || !(blank in s.placed)) return s;
  return { ...s, placed: without(s.placed, blank) };
}

export function setTyped(s: MatchState, blank: string, text: string): MatchState {
  if (isLocked(s, blank) || !s.order.includes(blank)) return s;
  return { ...s, typed: { ...s.typed, [blank]: text } };
}

/** Submit a typed answer with instant feedback: right locks, wrong clears the text. */
export function submitTyped(s: MatchState, blank: string): { state: MatchState; result: 'locked' | 'wrong' | 'empty' } {
  const text = s.typed[blank];
  if (isLocked(s, blank) || !text || text.trim() === '') return { state: s, result: 'empty' };
  if (isMatch(text, blank)) return { state: { ...s, typed: without(s.typed, blank), locked: [...s.locked, blank] }, result: 'locked' };
  return { state: { ...s, typed: without(s.typed, blank) }, result: 'wrong' };
}

/** Instant feedback was just switched on: check everything already filled in. Returns how many were wrong. */
export function sweep(s: MatchState): { state: MatchState; wrong: number } {
  let state = s;
  let wrong = 0;
  for (const blank of s.order) {
    if (isLocked(state, blank)) continue;
    const tile = state.placed[blank];
    if (tile) {
      if (tile === blank) state = { ...state, placed: without(state.placed, blank), locked: [...state.locked, blank] };
      else {
        state = { ...state, placed: without(state.placed, blank) };
        wrong++;
      }
    } else if (state.typed[blank]) {
      const r = submitTyped(state, blank);
      state = r.state;
      if (r.result === 'wrong') wrong++;
    }
  }
  return { state, wrong };
}

/** Word bank turned off: placed tiles become typed names (locked blanks stay locked). */
export function toTyped(s: MatchState): MatchState {
  const typed = { ...s.typed };
  for (const [blank, tile] of Object.entries(s.placed)) typed[blank] = stateName(tile);
  return { ...s, placed: {}, typed };
}

/** Word bank turned on: typed text that exactly names a free state becomes a placed tile; anything else is cleared. */
export function toBank(s: MatchState): MatchState {
  const placed = { ...s.placed };
  const used = usedTiles({ ...s, placed });
  for (const [blank, text] of Object.entries(s.typed)) {
    if (isLocked(s, blank) || !text) continue;
    const tile = s.order.find((t) => !used.has(t) && isMatch(text, t));
    if (tile) {
      placed[blank] = tile;
      used.add(tile);
    }
  }
  return { ...s, placed, typed: {} };
}

/** What is written in each blank (locked blanks show their right answer). */
export function answersOf(s: MatchState): Record<string, string> {
  const out: Record<string, string> = {};
  for (const blank of s.order) {
    if (isLocked(s, blank)) out[blank] = stateName(blank);
    else if (s.placed[blank]) out[blank] = stateName(s.placed[blank]);
    else if (s.typed[blank]) out[blank] = s.typed[blank];
  }
  return out;
}

/** The region after `id` in picker order (All 50 → Northeast → … → West → All 50). */
export function nextRegionId(id: Region['id']): Region['id'] {
  const i = REGIONS.findIndex((r) => r.id === id);
  return REGIONS[(i + 1) % REGIONS.length].id;
}

/** How many blanks have something in them (typed text counts only if not blank). */
export function filledCount(s: MatchState): number {
  return s.order.filter((b) => isLocked(s, b) || s.placed[b] || s.typed[b]?.trim()).length;
}

/** Test "Grade" button: grade right away when every blank is filled, otherwise ask first. */
export function gradeAction(filled: number, total: number): 'grade' | 'confirm' {
  return filled >= total ? 'grade' : 'confirm';
}
