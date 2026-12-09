import { describe, expect, it } from 'vitest';
import { REGIONS, REGION_STATES } from '../data/regions';
import { SMALL_STATES } from '../data/states';
import { getMapGeometry } from './geo';
import { matchOrder, numberMap, separateBadges } from './matchNumbers';
import { gradeBlanks, isMatch, normalizeAnswer, shuffle, shuffledBank } from './matchAnswer';
import { answersOf, availableTiles, newGame, placeTile, returnTile, setTyped, submitTyped, sweep, toBank, toTyped } from './matchGame';

const geo = getMapGeometry();
const orderOf = (ids: readonly string[]) => matchOrder(ids.map((id) => ({ id, centroid: geo.byId.get(id)!.centroid })));

describe('match numbering', () => {
  it('numbers every state of every region exactly once', () => {
    for (const r of REGIONS) {
      const o = orderOf(r.states);
      expect([...o].sort()).toEqual([...r.states].sort());
    }
  });

  it('is deterministic', () => {
    expect(orderOf(REGION_STATES.west)).toEqual(orderOf([...REGION_STATES.west].reverse()));
  });

  it('reads north to south, west to east (Southwest: AZ NM top, then OK, then TX)', () => {
    const o = orderOf(REGION_STATES.southwest);
    expect(o.indexOf('AZ')).toBeLessThan(o.indexOf('TX'));
    expect(o.indexOf('OK')).toBeLessThan(o.indexOf('TX'));
    expect(o.indexOf('AZ')).toBeLessThan(o.indexOf('NM'));
  });

  it('puts Maine/New York early and Delaware/Maryland late in the Northeast', () => {
    const o = orderOf(REGION_STATES.northeast);
    expect(o.indexOf('ME')).toBeLessThan(5);
    expect(o.indexOf('NY')).toBeLessThan(o.indexOf('PA'));
  });

  it('numbers the Northeast callout states in box order, top to bottom', () => {
    const o = orderOf(REGION_STATES.northeast);
    const calloutNums = SMALL_STATES.filter((s) => o.includes(s)).map((s) => o.indexOf(s));
    expect(calloutNums).toHaveLength(8);
    expect([...calloutNums].sort((a, b) => a - b)).toEqual(calloutNums);
    expect(numberMap(o).get(o[0])).toBe(1);
  });

  it('keeps callout order in All 50 too', () => {
    const o = orderOf(REGIONS[0].states);
    const idx = SMALL_STATES.map((s) => o.indexOf(s));
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(o).toHaveLength(50);
  });

  it('separateBadges leaves no overlaps', () => {
    const o = orderOf(REGIONS[0].states).filter((id) => !SMALL_STATES.includes(id));
    const r = 20;
    const out = separateBadges(o.map((id) => ({ id, x: geo.byId.get(id)!.centroid[0], y: geo.byId.get(id)!.centroid[1] })), r);
    for (let i = 0; i < out.length; i++)
      for (let j = i + 1; j < out.length; j++) expect(Math.hypot(out[i].x - out[j].x, out[i].y - out[j].y)).toBeGreaterThanOrEqual(r * 2 - 0.5);
  });

  it('separateBadges moves two stacked badges apart and respects fixed ones', () => {
    const out = separateBadges([{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 0, y: 0 }], 10, new Set(['a']));
    expect(out[0]).toMatchObject({ x: 0, y: 0 });
    expect(Math.hypot(out[1].x, out[1].y)).toBeGreaterThanOrEqual(20);
  });
});

describe('answer normalizing and matching', () => {
  it('ignores case, outer whitespace, repeated spaces and periods', () => {
    expect(normalizeAnswer('  New   YORK ')).toBe('new york');
    expect(isMatch('  new   hampshire ', 'NH')).toBe(true);
    expect(isMatch('Texas.', 'TX')).toBe(true);
  });
  it('accepts N. / S. / W. for North / South / West', () => {
    expect(isMatch('N. Dakota', 'ND')).toBe(true);
    expect(isMatch('n dakota', 'ND')).toBe(true);
    expect(isMatch('S. Carolina', 'SC')).toBe(true);
    expect(isMatch('W. Virginia', 'WV')).toBe(true);
    expect(isMatch('N.Carolina', 'NC')).toBe(true);
    expect(isMatch('W. Virginia', 'VA')).toBe(false);
    expect(isMatch('N. Dakota', 'SD')).toBe(false);
  });
  it('rejects wrong, partial and empty answers', () => {
    expect(isMatch('Virginia', 'WV')).toBe(false);
    expect(isMatch('Dakota', 'ND')).toBe(false);
    expect(isMatch('', 'TX')).toBe(false);
    expect(isMatch('   ', 'TX')).toBe(false);
  });
});

describe('grading', () => {
  const order = ['ME', 'NY', 'PA'];
  it('marks correct, wrong and blank', () => {
    const g = gradeBlanks(order, { ME: 'maine', NY: 'Pennsylvania', PA: '  ' });
    expect(g.results).toEqual({ ME: 'correct', NY: 'wrong', PA: 'blank' });
    expect([g.correct, g.total]).toEqual([1, 3]);
  });
  it('a missing answer is blank', () => {
    expect(gradeBlanks(order, {}).correct).toBe(0);
  });
});

describe('shuffle', () => {
  const seq = (vals: number[]) => {
    let i = 0;
    return () => vals[i++ % vals.length];
  };
  it('keeps the same items', () => {
    expect([...shuffle(['a', 'b', 'c', 'd'])].sort()).toEqual(['a', 'b', 'c', 'd']);
  });
  it('is driven by rng and does not mutate its input', () => {
    const src = ['a', 'b', 'c', 'd'];
    expect(shuffle(src, seq([0, 0, 0]))).toEqual(['b', 'c', 'd', 'a']);
    expect(src).toEqual(['a', 'b', 'c', 'd']);
  });
  it('shuffledBank never returns the identity order for 2+ items', () => {
    const src = ['a', 'b', 'c'];
    for (let i = 0; i < 30; i++) expect(shuffledBank(src)).not.toEqual(src);
    expect(shuffledBank(src, () => 0.999)).not.toEqual(src);
    expect(shuffledBank(['a'])).toEqual(['a']);
  });
});

describe('match game state', () => {
  const order = ['ME', 'NY', 'PA', 'WV'];
  it('starts with a shuffled bank of every state and nothing placed', () => {
    const g = newGame(order);
    expect([...g.bank].sort()).toEqual([...order].sort());
    expect(availableTiles(g)).toHaveLength(4);
  });
  it('instant: the right tile locks, a wrong one bounces back to the bank', () => {
    let g = newGame(order);
    let r = placeTile(g, 'NY', 'ME', true);
    expect(r.result).toBe('wrong');
    expect(availableTiles(r.state)).toHaveLength(4);
    r = placeTile(r.state, 'ME', 'ME', true);
    expect(r.result).toBe('locked');
    g = r.state;
    expect(g.locked).toEqual(['ME']);
    expect(availableTiles(g)).not.toContain('ME');
    expect(placeTile(g, 'NY', 'ME', true).result).toBe('ignored'); // locked blank
  });
  it('not instant: tiles stay in their blank until returned; replacing returns the old tile', () => {
    let g = placeTile(newGame(order), 'NY', 'ME', false).state;
    expect(g.placed).toEqual({ ME: 'NY' });
    expect(availableTiles(g)).not.toContain('NY');
    g = placeTile(g, 'PA', 'ME', false).state;
    expect(g.placed).toEqual({ ME: 'PA' });
    expect(availableTiles(g)).toContain('NY');
    g = returnTile(g, 'ME');
    expect(availableTiles(g)).toHaveLength(4);
  });
  it('a tile in a blank cannot be placed twice', () => {
    const g = placeTile(newGame(order), 'NY', 'ME', false).state;
    expect(placeTile(g, 'NY', 'PA', false).result).toBe('ignored');
  });
  it('typed + instant: right locks, wrong clears', () => {
    let g = setTyped(newGame(order), 'WV', 'w. virginia');
    let r = submitTyped(g, 'WV');
    expect(r.result).toBe('locked');
    g = setTyped(r.state, 'ME', 'Texas');
    r = submitTyped(g, 'ME');
    expect(r.result).toBe('wrong');
    expect(r.state.typed.ME).toBeUndefined();
    expect(submitTyped(r.state, 'ME').result).toBe('empty');
  });
  it('sweep (instant switched on) checks what is already filled', () => {
    let g = placeTile(newGame(order), 'ME', 'ME', false).state;
    g = placeTile(g, 'NY', 'PA', false).state;
    g = setTyped(g, 'WV', 'wrong');
    const s = sweep(g);
    expect(s.state.locked).toEqual(['ME']);
    expect(s.wrong).toBe(2);
    expect(s.state.placed).toEqual({});
  });
  it('switching word bank off turns tiles into typed names; on turns exact names into tiles', () => {
    let g = placeTile(newGame(order), 'NY', 'PA', false).state;
    g = toTyped(g);
    expect(g.typed).toEqual({ PA: 'New York' });
    expect(g.placed).toEqual({});
    g = setTyped(g, 'ME', 'maine');
    g = setTyped(g, 'WV', 'gibberish');
    const b = toBank(g);
    expect(b.placed).toEqual({ PA: 'NY', ME: 'ME' });
    expect(b.typed).toEqual({});
    expect(availableTiles(b).sort()).toEqual(['PA', 'WV']);
  });
  it('answersOf reports locked, placed and typed text', () => {
    let g = placeTile(newGame(order), 'ME', 'ME', true).state;
    g = placeTile(g, 'PA', 'NY', false).state;
    g = setTyped(g, 'WV', 'virginia');
    expect(answersOf(g)).toEqual({ ME: 'Maine', NY: 'Pennsylvania', WV: 'virginia' });
  });
});
