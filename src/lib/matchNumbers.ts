/**
 * Match: numbering the states of a region like a school map test.
 *
 * Order is "reading order": latitude bands from north to south, west to east
 * inside a band (projected map centroids). The small northeastern states that
 * are drawn as callout boxes keep the box stacking order (SMALL_STATES order,
 * top to bottom), so their numbers always ascend down the stack: we take the
 * slots those states would occupy geographically and hand them out in box order.
 */
import { SMALL_STATES } from '../data/states';
import type { Pt } from './hittest';
import { shuffle } from './matchAnswer';

export interface Placed {
  id: string;
  centroid: Pt;
}

/** Geographic reading order of `items` (ignores callout-box handling). */
export function readingOrder(items: readonly Placed[]): string[] {
  if (items.length === 0) return [];
  const ys = items.map((i) => i.centroid[1]);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  // Roughly sqrt(n) bands, so a 50-state map reads in ~7 rows and a 4-state region in 2.
  const rows = Math.max(1, Math.round(Math.sqrt(items.length)));
  const bandH = Math.max(1, (maxY - minY) / rows);
  const band = (i: Placed) => Math.min(rows - 1, Math.floor((i.centroid[1] - minY) / bandH));
  return [...items]
    .sort((a, b) => band(a) - band(b) || a.centroid[0] - b.centroid[0] || a.id.localeCompare(b.id))
    .map((i) => i.id);
}

/** Final numbered order (index 0 = number 1), with callout states in box order. */
export function matchOrder(items: readonly Placed[]): string[] {
  const order = readingOrder(items);
  const callouts = SMALL_STATES.filter((id) => order.includes(id));
  const slots = order.map((id, i) => (SMALL_STATES.includes(id) ? i : -1)).filter((i) => i >= 0);
  const out = [...order];
  slots.forEach((slot, k) => {
    out[slot] = callouts[k];
  });
  return out;
}

/** abbr → number (1-based). */
export function numberMap(order: readonly string[]): Map<string, number> {
  return new Map(order.map((id, i) => [id, i + 1]));
}

export interface Badge {
  id: string;
  x: number;
  y: number;
}

/**
 * Nudge badge centers apart until no two circles of radius `r` overlap (a few
 * relaxation passes; pure so it can be tested). Badges in `fixed` don't move.
 */
export function separateBadges(badges: readonly Badge[], r: number, fixed: ReadonlySet<string> = new Set()): Badge[] {
  const out = badges.map((b) => ({ ...b }));
  const min = r * 2 + 1;
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i];
        const b = out[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= min) continue;
        if (d < 0.001) {
          dx = 1;
          dy = 0;
          d = 1;
        }
        const push = (min - d) / 2 + 0.01;
        const ux = dx / d;
        const uy = dy / d;
        const aFixed = fixed.has(a.id);
        const bFixed = fixed.has(b.id);
        if (aFixed && bFixed) continue;
        const fa = aFixed ? 0 : bFixed ? 2 : 1;
        const fb = bFixed ? 0 : aFixed ? 2 : 1;
        a.x -= ux * push * fa;
        a.y -= uy * push * fa;
        b.x += ux * push * fb;
        b.y += uy * push * fb;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return out;
}

/**
 * A fresh random numbering of `ids` (index 0 = number 1). With 2+ states it is
 * never identical to `prev` (the previous round's numbering), so a restart always
 * visibly changes the numbers.
 */
export function shuffledNumbering(ids: readonly string[], prev?: readonly string[] | null, rng: () => number = Math.random): string[] {
  if (ids.length < 2) return [...ids];
  const same = (a: readonly string[]) => !!prev && prev.length === a.length && a.every((x, i) => x === prev[i]);
  for (let tries = 0; tries < 20; tries++) {
    const s = shuffle(ids, rng);
    if (!same(s)) return s;
  }
  // Pathological rng: rotate by one, which always differs for 2+ distinct ids.
  const s = shuffle(ids, rng);
  return same(s) ? [...s.slice(1), s[0]] : s;
}
