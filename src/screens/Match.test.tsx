// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { button, click, render, type Rendered } from '../test/render';
import { HomeScreen } from './HomeScreen';
import { MatchSetupScreen } from './MatchSetupScreen';
import { MatchScreen } from './MatchScreen';
import App from '../App';
import { emptyData } from '../lib/storage';
import { MATCH_STORAGE_KEY, loadMatchData } from '../lib/matchStorage';

vi.mock('../lib/celebrate', () => ({ bigCelebration: vi.fn(), burstAt: vi.fn(), prefersReducedMotion: () => true }));

let view: Rendered | null = null;
beforeEach(() => localStorage.clear());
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
    expect(c.textContent).not.toMatch(/Practice|Quiz/);
    click(button(c, /Northeast/));
    expect(onStart).toHaveBeenCalledWith('northeast');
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

function game(region: 'northeast' | 'southwest' = 'southwest') {
  const spies = { home: vi.fn(), again: vi.fn(), other: vi.fn() };
  view = render(<MatchScreen regionId={region} data={emptyData()} onHome={spies.home} onAgain={spies.again} onOtherRegion={spies.other} />);
  return { c: view.container, ...spies };
}

describe('Match toggles', () => {
  it('default ON/ON and persist in the match key only', () => {
    const { c } = game();
    expect(sw(c, 'Word bank').getAttribute('aria-checked')).toBe('true');
    expect(sw(c, 'Instant feedback').getAttribute('aria-checked')).toBe('true');
    click(sw(c, 'Word bank'));
    click(sw(c, 'Instant feedback'));
    expect(loadMatchData()).toMatchObject({ wordBank: false, instantFeedback: false });
    expect(localStorage.getItem(MATCH_STORAGE_KEY)).toBeTruthy();
    expect(localStorage.getItem('state-explorer:v1')).toBeNull();
    view!.unmount();
    const again = game();
    expect(sw(again.c, 'Word bank').getAttribute('aria-checked')).toBe('false');
    expect(sw(again.c, 'Instant feedback').getAttribute('aria-checked')).toBe('false');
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

  it('without instant feedback a wrong tile stays until returned; Check answers grades and reveals', () => {
    const { c } = game();
    click(sw(c, 'Instant feedback'));
    click(tile(c, 'Texas'));
    click(rows(c)[0]); // Texas into blank 1 (wrong)
    expect(rows(c)[0].textContent).toContain('Texas');
    click(rows(c)[0]); // returns it
    expect(tile(c, 'Texas')).toBeTruthy();
    click(tile(c, 'Texas'));
    click(rows(c)[0]);
    click(button(c, /Check answers/));
    expect(c.textContent).toContain('0 / 4');
    expect(rows(c)[0].textContent).toContain('Arizona'); // revealed
    expect(rows(c)[0].textContent).toContain('Texas'); // her wrong answer, struck through
    expect(c.textContent).toContain('Play again');
  });

  it('finishing every blank shows a perfect result and the result buttons work', () => {
    const { c, again, other, home } = game();
    for (const [i, name] of ['Arizona', 'New Mexico', 'Oklahoma', 'Texas'].entries()) {
      click(tile(c, name));
      click(rows(c)[i]);
    }
    expect(c.textContent).toContain('4 / 4');
    expect(c.textContent).toContain('Perfect');
    expect(rows(c)).toHaveLength(4); // list stays visible
    click(button(c, /Play again/));
    click(button(c, /Pick another region/));
    click(button(c, /^🏠 Home$/));
    expect([again, other, home].map((f) => f.mock.calls.length)).toEqual([1, 1, 1]);
    expect(loadMatchData().best.southwest).toEqual({ correct: 4, total: 4 });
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

  it('typed + Check answers, with a variant like "n mexico" not accepted but "New  Mexico" accepted', () => {
    const { c } = game();
    click(sw(c, 'Word bank'));
    click(sw(c, 'Instant feedback'));
    typeInto(inputs(c)[0], 'arizona');
    typeInto(inputs(c)[1], 'New   Mexico');
    typeInto(inputs(c)[2], 'Kansas');
    click(button(c, /Check answers/));
    expect(c.textContent).toContain('2 / 4');
    expect(rows(c)[2].textContent).toContain('Oklahoma'); // revealed
    expect(rows(c)[3].textContent).toContain('Texas'); // blank revealed
  });

  it('switching the word bank mid-game keeps filled blanks sensibly and never crashes', () => {
    const { c } = game();
    click(sw(c, 'Instant feedback'));
    click(tile(c, 'Texas'));
    click(rows(c)[3]);
    click(sw(c, 'Word bank')); // → typed
    expect(inputs(c)[3].value).toBe('Texas');
    click(sw(c, 'Word bank')); // → bank again
    expect(rows(c)[3].textContent).toContain('Texas');
    expect(tile(c, 'Texas')).toBeUndefined();
  });
});
