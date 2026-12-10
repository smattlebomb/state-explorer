// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { button, click, render, type Rendered } from '../test/render';
import { HomeScreen } from './HomeScreen';
import { MatchSetupScreen } from './MatchSetupScreen';
import { MatchScreen } from './MatchScreen';
import { REGION_STATES } from '../data/regions';
import App from '../App';
import { emptyData } from '../lib/storage';
import { emptyMatchData, loadMatchData, saveMatchData, withTestResult } from '../lib/matchStorage';

// Most tests below assume blank 1.. = the region's listed order; `shuffleOn` lets the shuffle tests use the real thing.
const flags = vi.hoisted(() => ({ shuffleOn: false }));
vi.mock('../lib/matchNumbers', async (orig) => {
  const m = await orig<typeof import('../lib/matchNumbers')>();
  return { ...m, shuffledNumbering: (...a: Parameters<typeof m.shuffledNumbering>) => (flags.shuffleOn ? m.shuffledNumbering(...a) : [...a[0]]) };
});

vi.mock('../lib/celebrate', () => ({ bigCelebration: vi.fn(), burstAt: vi.fn(), prefersReducedMotion: () => true }));

let view: Rendered | null = null;
beforeEach(() => {
  localStorage.clear();
  flags.shuffleOn = false;
});
afterEach(() => {
  view?.unmount();
  view = null;
});

const rows = (c: Element) => [...c.querySelectorAll('[data-blank]')];
const tileButtons = (c: Element) => [...c.querySelectorAll('section[aria-label="Word bank"] button')];
const tile = (c: Element, name: string) => tileButtons(c).find((b) => b.textContent === name) as HTMLElement;
const sw = (c: Element, label: string) => c.querySelector(`button[role="switch"][aria-label="${label}"]`) as HTMLElement;

describe('Match on Home and the region picker', () => {
  it('shows a Match card that opens the picker', () => {
    const go = vi.fn();
    view = render(<HomeScreen data={emptyData()} go={go} />);
    click(button(view.container, /Match each number/));
    expect(go).toHaveBeenCalledWith({ name: 'match-setup' });
  });

  it('lists the six regions and starts the chosen one (no Quiz/Practice)', () => {
    const onStart = vi.fn();
    view = render(<MatchSetupScreen onHome={() => {}} onStart={onStart} />);
    const c = view.container;
    for (const l of ['All 50', 'Northeast', 'Southeast', 'Midwest', 'Southwest', 'West']) expect(c.textContent).toContain(l);
    expect(c.textContent).not.toMatch(/Quiz/);
    click(button(c, /Northeast/));
    expect(onStart).toHaveBeenCalledWith('northeast', 'practice');
  });

  it('App: Home → Match → Northeast shows 11 numbered blanks and a map with badges', () => {
    view = render(<App />);
    const c = view.container;
    click(button(c, /Match each number/));
    click(button(c, /Northeast/));
    expect(rows(c)).toHaveLength(11);
    expect(tileButtons(c)).toHaveLength(11);
    expect(c.querySelectorAll('svg [data-badge]').length).toBe(11);
  });
});

function game(region: 'northeast' | 'southwest' = 'southwest', mode: 'practice' | 'test' = 'practice') {
  const spies = { home: vi.fn(), restart: vi.fn(), again: vi.fn(), other: vi.fn(), next: vi.fn() };
  view = render(<MatchScreen regionId={region} mode={mode} data={emptyData()} onHome={spies.home} onRestart={spies.restart} onAgain={spies.again} onOtherRegion={spies.other} onNextRegion={spies.next} />);
  return { c: view.container, ...spies };
}

describe('Match mode and toggles', () => {
  it('picker: Practice by default; choosing Test is remembered and passed to onStart', () => {
    const onStart = vi.fn();
    view = render(<MatchSetupScreen onHome={() => {}} onStart={onStart} />);
    const radio = (n: RegExp) => button(view!.container, n)!;
    expect(radio(/Practice/).getAttribute('aria-checked')).toBe('true');
    click(radio(/Test/));
    expect(loadMatchData().mode).toBe('test');
    click(button(view.container, /Midwest/));
    expect(onStart).toHaveBeenCalledWith('midwest', 'test');
    view.unmount();
    view = render(<MatchSetupScreen onHome={() => {}} onStart={onStart} />);
    expect(button(view.container, /Test/)!.getAttribute('aria-checked')).toBe('true');
    expect(localStorage.getItem('state-explorer:v1')).toBeNull();
  });

  it('picker shows saved Test badges per region', () => {
    saveMatchData(withTestResult(emptyMatchData(), 'northeast', 8, 11, true, '2026-12-08T12:00:00.000Z'));
    view = render(<MatchSetupScreen onHome={() => {}} onStart={() => {}} />);
    const ne = button(view.container, /Northeast/)!;
    expect(ne.textContent).toContain('Best 8/11');
    expect(ne.textContent).toContain('73%');
    expect(ne.textContent).toContain('1 try');
    expect(button(view.container, /Southeast/)!.textContent).toContain('not tested yet');
  });

  it('shows the mode in the header; no Instant feedback toggle; Word bank persists', () => {
    const { c } = game('southwest', 'test');
    expect(c.querySelector('h1')!.textContent).toContain('Test');
    expect(sw(c, 'Instant feedback')).toBeNull();
    expect(sw(c, 'Word bank').getAttribute('aria-checked')).toBe('true');
    click(sw(c, 'Word bank'));
    expect(loadMatchData().wordBank).toBe(false);
    view!.unmount();
    expect(game('southwest', 'practice').c.querySelector('h1')!.textContent).toContain('Practice');
  });
});

describe('Match Test mode', () => {
  it('has no instant checking or locking; tiles sit neutral and can be moved back', () => {
    const { c } = game('southwest', 'test');
    click(tile(c, 'Arizona'));
    click(rows(c)[0]); // right tile in the right blank
    expect(rows(c)[0].textContent).toContain('Arizona');
    expect(rows(c)[0].textContent).not.toContain('✓');
    expect(rows(c)[0].className).not.toContain('green');
    click(tile(c, 'Texas'));
    click(rows(c)[1]); // wrong tile stays too
    expect(rows(c)[1].textContent).toContain('Texas');
    click(rows(c)[1]);
    expect(tile(c, 'Texas')).toBeTruthy();
    expect(button(c, /Check answers/)).toBeUndefined();
  });

  it('Grade with every blank filled grades at once: score, percent, revealed names, saved result', () => {
    const { c } = game('southwest', 'test');
    for (const [i, name] of ['Arizona', 'New Mexico', 'Texas', 'Oklahoma'].entries()) {
      click(tile(c, name));
      click(rows(c)[i]);
    }
    click(button(c, /Grade/));
    expect(c.querySelector('[role="alertdialog"]')).toBeNull();
    expect(c.textContent).toContain('2 / 4');
    expect(c.textContent).toContain('50%');
    expect(rows(c)[2].textContent).toContain('Oklahoma'); // revealed
    expect(rows(c)[3].textContent).toContain('Texas');
    expect(button(c, /Retake/)).toBeTruthy();
    expect(button(c, /Next region/)).toBeTruthy();
    const t = loadMatchData().tests.southwest;
    expect(t).toMatchObject({ attempts: 1, best: { correct: 2, total: 4, wordBank: true }, last: { correct: 2, total: 4 } });
    expect(t.last.date).toMatch(/^\d{4}-\d\d-\d\dT/);
    expect(loadMatchData().plays).toEqual({});
  });

  it('Grade with empty blanks asks first; Keep going cancels, Grade grades', () => {
    const { c } = game('southwest', 'test');
    click(tile(c, 'Arizona'));
    click(rows(c)[0]);
    click(button(c, /Grade/));
    expect(c.textContent).toContain('Some blanks are empty. Grade anyway?');
    click(button(c, 'Keep going'));
    expect(c.querySelector('[role="alertdialog"]')).toBeNull();
    expect(loadMatchData().tests.southwest).toBeUndefined();
    click(button(c, /Grade/));
    click(button(c, /^Grade$/));
    expect(c.textContent).toContain('1 / 4');
    expect(loadMatchData().tests.southwest.attempts).toBe(1);
  });

  it('Retake and Next region buttons call back; Practice results do not save a Test', () => {
    const { c, again, next } = game('southwest', 'test');
    click(button(c, /Grade/));
    click(button(c, /^Grade$/));
    click(button(c, /Retake/));
    click(button(c, /Next region/));
    expect([again.mock.calls.length, next.mock.calls.length]).toEqual([1, 1]);
    view!.unmount();
    const p = game('southwest', 'practice');
    for (const [i, name] of ['Arizona', 'New Mexico', 'Oklahoma', 'Texas'].entries()) {
      click(tile(p.c, name));
      click(rows(p.c)[i]);
    }
    expect(p.c.textContent).toContain('Play again');
    expect(loadMatchData().tests.southwest.attempts).toBe(1);
    expect(loadMatchData().plays.southwest).toBe(1);
  });
});

describe('Match play: word bank', () => {
  it('tap tile then tap blank: right locks with a check, wrong shakes and the tile stays in the bank', () => {
    const { c } = game();
    // Southwest order: AZ, NM, OK, TX → blank 1 is Arizona.
    click(tile(c, 'Texas'));
    expect(tile(c, 'Texas').getAttribute('aria-pressed')).toBe('true');
    click(rows(c)[0]);
    expect(rows(c)[0].textContent).not.toContain('✓');
    expect(tile(c, 'Texas')).toBeTruthy();
    click(tile(c, 'Arizona'));
    click(rows(c)[0]);
    expect(rows(c)[0].textContent).toContain('Arizona');
    expect(rows(c)[0].textContent).toContain('✓');
    expect(tile(c, 'Arizona')).toBeUndefined();
  });

  it('tapping the selected tile again deselects it', () => {
    const { c } = game();
    click(tile(c, 'Texas'));
    click(tile(c, 'Texas'));
    expect(tile(c, 'Texas').getAttribute('aria-pressed')).toBe('false');
  });

  it('in Test a wrong tile stays until returned; Grade grades and reveals', () => {
    const { c } = game('southwest', 'test');
    click(tile(c, 'Texas'));
    click(rows(c)[0]); // Texas into blank 1 (wrong)
    expect(rows(c)[0].textContent).toContain('Texas');
    click(rows(c)[0]); // returns it
    expect(tile(c, 'Texas')).toBeTruthy();
    click(tile(c, 'Texas'));
    click(rows(c)[0]);
    click(button(c, /Grade/));
    click(button(c, /^Grade$/));
    expect(c.textContent).toContain('0 / 4');
    expect(rows(c)[0].textContent).toContain('Arizona'); // revealed
    expect(rows(c)[0].textContent).toContain('Texas'); // her wrong answer, struck through
    expect(c.textContent).toContain('Retake');
  });

  it('Practice: finishing every blank shows a perfect result and the result buttons work', () => {
    const { c, again, other, home } = game();
    for (const [i, name] of ['Arizona', 'New Mexico', 'Oklahoma', 'Texas'].entries()) {
      click(tile(c, name));
      click(rows(c)[i]);
    }
    expect(c.textContent).toContain('4 / 4');
    expect(c.textContent).toContain('Perfect');
    expect(rows(c)).toHaveLength(4); // list stays visible
    expect(button(c, /Check answers|Grade/)).toBeUndefined();
    click(button(c, /Play again/));
    click(button(c, /Pick another region/));
    click(button(c, /^🏠 Home$/));
    expect([again, other, home].map((f) => f.mock.calls.length)).toEqual([1, 1, 1]);
    expect(loadMatchData().plays.southwest).toBe(1);
  });
});

describe('Match play: typed answers', () => {
  const typeInto = (input: HTMLInputElement, text: string) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    act(() => {
      set.call(input, text);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };
  const inputs = (c: Element) => [...c.querySelectorAll('input')] as HTMLInputElement[];

  it('inputs turn off autocorrect/spellcheck and allow selection', () => {
    const { c } = game();
    click(sw(c, 'Word bank'));
    const i = inputs(c)[0];
    expect(inputs(c)).toHaveLength(4);
    expect(i.getAttribute('autocomplete')).toBe('off');
    expect(i.getAttribute('autocorrect')).toBe('off');
    expect(i.getAttribute('autocapitalize')).toBe('off');
    expect(i.getAttribute('spellcheck')).toBe('false');
    expect(i.style.userSelect).toBe('text');
  });

  it('instant: Enter on a right answer locks it; a wrong answer clears', () => {
    const { c } = game();
    click(sw(c, 'Word bank'));
    typeInto(inputs(c)[0], 'Texas');
    act(() => {
      inputs(c)[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(inputs(c)[0].value).toBe('');
    typeInto(inputs(c)[0], '  arizona ');
    act(() => {
      inputs(c)[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(rows(c)[0].textContent).toContain('✓');
    expect(inputs(c)).toHaveLength(3);
  });

  it('typed in Test: sloppy spacing and short forms are accepted when graded', () => {
    const { c } = game('southwest', 'test');
    click(sw(c, 'Word bank'));
    typeInto(inputs(c)[0], 'arizona');
    typeInto(inputs(c)[1], 'New   Mexico');
    typeInto(inputs(c)[2], 'Kansas');
    typeInto(inputs(c)[3], 'tex.');
    click(button(c, /Grade/));
    expect(c.textContent).toContain('3 / 4');
    expect(rows(c)[2].textContent).toContain('Oklahoma'); // revealed
  });

  it('switching the word bank mid-game keeps filled blanks sensibly and never crashes', () => {
    const { c } = game('southwest', 'test');
    click(tile(c, 'Texas'));
    click(rows(c)[3]);
    click(sw(c, 'Word bank')); // → typed
    expect(inputs(c)[3].value).toBe('Texas');
    click(sw(c, 'Word bank')); // → bank again
    expect(rows(c)[3].textContent).toContain('Texas');
    expect(tile(c, 'Texas')).toBeUndefined();
  });
});

describe('Match shuffles the numbering every round', () => {
  const blankOrder = (c: Element) => rows(c).map((r) => r.getAttribute('data-blank'));
  it('remounting (Restart / Play again / Retake / Next region) gives a different numbering and remembers it; results are untouched', () => {
    flags.shuffleOn = true;
    saveMatchData(withTestResult(emptyMatchData(), 'northeast', 8, 11, true, '2026-12-08T12:00:00.000Z'));
    let prev: (string | null)[] | null = null;
    for (let i = 0; i < 6; i++) {
      const { c } = game('northeast', i % 2 ? 'test' : 'practice');
      const o = blankOrder(c);
      expect([...o].sort()).toEqual([...REGION_STATES.northeast].sort());
      if (prev) expect(o).not.toEqual(prev);
      expect(loadMatchData().numbering.northeast).toEqual(o);
      prev = o;
      view!.unmount();
      view = null;
    }
    expect(loadMatchData().tests.northeast.best.correct).toBe(8);
    expect(loadMatchData().tests.northeast.attempts).toBe(1);
  });
});
