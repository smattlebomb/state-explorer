// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { MATCH_STORAGE_KEY, emptyMatchData, loadMatchData, parseMatchData, saveMatchData, withNumbering, withPractice, withTestResult } from './matchStorage';

describe('match settings storage', () => {
  beforeEach(() => localStorage.clear());

  it('defaults: word bank ON, Practice mode, nothing saved', () => {
    expect(loadMatchData()).toEqual(emptyMatchData());
    expect(emptyMatchData()).toMatchObject({ wordBank: true, mode: 'practice', tests: {}, plays: {}, numbering: {} });
  });

  it('remembers the last mode and word bank in its own key', () => {
    saveMatchData({ ...emptyMatchData(), wordBank: false, mode: 'test' });
    expect(localStorage.getItem(MATCH_STORAGE_KEY)).toContain('"mode":"test"');
    expect(loadMatchData()).toMatchObject({ wordBank: false, mode: 'test' });
    expect(localStorage.getItem('state-explorer:v1')).toBeNull();
  });

  it('survives corrupt, partial and old (c27ed6d) saves', () => {
    expect(parseMatchData('{nope')).toEqual(emptyMatchData());
    expect(parseMatchData('[]')).toEqual(emptyMatchData());
    expect(parseMatchData('{"wordBank":false}')).toMatchObject({ wordBank: false, mode: 'practice' });
    const old = parseMatchData('{"version":1,"wordBank":false,"instantFeedback":false,"best":{"west":{"correct":9,"total":11}},"plays":{"west":2}}');
    expect(old).toEqual({ version: 1, wordBank: false, mode: 'practice', tests: {}, plays: { west: 2 }, numbering: {} });
    expect(old).not.toHaveProperty('instantFeedback');
    expect(old).not.toHaveProperty('best');
  });

  it('drops malformed test records but keeps good ones', () => {
    const d = parseMatchData(
      JSON.stringify({
        tests: {
          west: { best: { correct: 9, total: 3, wordBank: true, date: 'x' }, last: { correct: 1, total: 3 }, attempts: 2 },
          all: { best: { correct: 2, total: 4, wordBank: false, date: '2026-12-08T10:00:00.000Z' }, attempts: 3 },
        },
      }),
    );
    expect(d.tests.west).toBeUndefined();
    expect(d.tests.all).toEqual({
      best: { correct: 2, total: 4, wordBank: false, date: '2026-12-08T10:00:00.000Z' },
      last: { correct: 2, total: 4, wordBank: false, date: '2026-12-08T10:00:00.000Z' },
      attempts: 3,
    });
  });
});

describe('Test results per region', () => {
  const d1 = '2026-12-08T10:00:00.000Z';
  const d2 = '2026-12-09T10:00:00.000Z';
  const d3 = '2026-12-10T10:00:00.000Z';

  it('first attempt sets best = last, attempts 1, date and word bank', () => {
    const d = withTestResult(emptyMatchData(), 'northeast', 8, 11, true, d1);
    expect(d.tests.northeast).toEqual({ best: { correct: 8, total: 11, wordBank: true, date: d1 }, last: { correct: 8, total: 11, wordBank: true, date: d1 }, attempts: 1 });
  });

  it('keeps the best (strictly better wins) but always updates last, attempts, date and word bank', () => {
    let d = withTestResult(emptyMatchData(), 'northeast', 8, 11, true, d1);
    d = withTestResult(d, 'northeast', 5, 11, false, d2);
    expect(d.tests.northeast.best).toMatchObject({ correct: 8, wordBank: true, date: d1 });
    expect(d.tests.northeast.last).toEqual({ correct: 5, total: 11, wordBank: false, date: d2 });
    expect(d.tests.northeast.attempts).toBe(2);
    d = withTestResult(d, 'northeast', 11, 11, false, d3);
    expect(d.tests.northeast.best).toEqual({ correct: 11, total: 11, wordBank: false, date: d3 });
    expect(d.tests.northeast.attempts).toBe(3);
  });

  it('regions are independent, and round-trips through storage', () => {
    localStorage.clear();
    const d = withTestResult(withTestResult(emptyMatchData(), 'west', 3, 11, true, d1), 'all', 20, 50, false, d2);
    saveMatchData(d);
    expect(loadMatchData().tests).toEqual(d.tests);
    expect(Object.keys(d.tests).sort()).toEqual(['all', 'west']);
  });

  it('Practice rounds never touch Test results', () => {
    const t = withTestResult(emptyMatchData(), 'west', 3, 11, true, d1);
    const p = withPractice(withPractice(withPractice(t, 'west'), 'west'), 'all');
    expect(p.tests).toEqual(t.tests);
    expect(p.plays).toEqual({ west: 2, all: 1 });
  });
});

describe('numbering memory', () => {
  beforeEach(() => localStorage.clear());
  it('round-trips, keeps test results, and ignores junk', async () => {
    const { withNumbering } = await import('./matchStorage');
    const d = withNumbering(withTestResult(emptyMatchData(), 'west', 3, 4, true, '2026-12-08T10:00:00.000Z'), 'west', ['CA', 'OR']);
    saveMatchData(d);
    const back = loadMatchData();
    expect(back.numbering.west).toEqual(['CA', 'OR']);
    expect(back.tests.west.best.correct).toBe(3);
    expect(parseMatchData('{"numbering":{"a":[1,2],"b":["X","X"],"c":"no","d":["TX"]}}').numbering).toEqual({ d: ['TX'] });
  });
});

describe('numbering memory', () => {
  beforeEach(() => localStorage.clear());
  it('round-trips, keeps test results, and ignores junk', () => {
    const d = withNumbering(withTestResult(emptyMatchData(), 'west', 3, 4, true, '2026-12-08T10:00:00.000Z'), 'west', ['CA', 'OR']);
    saveMatchData(d);
    const back = loadMatchData();
    expect(back.numbering.west).toEqual(['CA', 'OR']);
    expect(back.tests.west.best.correct).toBe(3);
    expect(parseMatchData('{"numbering":{"a":[1,2],"b":["X","X"],"c":"no","d":["TX"]}}').numbering).toEqual({ d: ['TX'] });
  });
});
