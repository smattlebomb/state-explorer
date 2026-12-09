// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { MATCH_STORAGE_KEY, emptyMatchData, loadMatchData, parseMatchData, saveMatchData, withMatchResult } from './matchStorage';

describe('match settings storage', () => {
  beforeEach(() => localStorage.clear());
  it('defaults to word bank ON and instant feedback ON', () => {
    expect(loadMatchData()).toEqual(emptyMatchData());
    expect(emptyMatchData()).toMatchObject({ wordBank: true, instantFeedback: true });
  });
  it('uses its own key and round-trips', () => {
    saveMatchData({ ...emptyMatchData(), wordBank: false, instantFeedback: false });
    expect(localStorage.getItem(MATCH_STORAGE_KEY)).toContain('"wordBank":false');
    expect(loadMatchData()).toMatchObject({ wordBank: false, instantFeedback: false });
    expect(localStorage.getItem('state-explorer:v1')).toBeNull();
  });
  it('survives corrupt or partial data', () => {
    expect(parseMatchData('{nope')).toEqual(emptyMatchData());
    expect(parseMatchData('[]')).toEqual(emptyMatchData());
    expect(parseMatchData('{"wordBank":false}')).toMatchObject({ wordBank: false, instantFeedback: true });
    expect(parseMatchData('{"best":{"west":{"correct":9,"total":3},"all":{"correct":2,"total":4}}}').best).toEqual({ all: { correct: 2, total: 4 } });
  });
  it('records results and keeps the best', () => {
    let d = withMatchResult(emptyMatchData(), 'west', 5, 11);
    d = withMatchResult(d, 'west', 3, 11);
    expect(d.best.west).toEqual({ correct: 5, total: 11 });
    expect(d.plays.west).toBe(2);
    d = withMatchResult(d, 'west', 11, 11);
    expect(d.best.west).toEqual({ correct: 11, total: 11 });
  });
});

