// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { button, click, render, type Rendered } from '../test/render';
import App from '../App';
import { STORAGE_KEY } from '../lib/storage';
import { MATH_STORAGE_KEY } from '../lib/mathStorage';
import { loadMatchData } from '../lib/matchStorage';

vi.mock('../lib/celebrate', () => ({ bigCelebration: vi.fn(), burstAt: vi.fn(), prefersReducedMotion: () => true }));

let view: Rendered | null = null;
beforeEach(() => localStorage.clear());
afterEach(() => {
  view?.unmount();
  view = null;
  vi.useRealTimers();
  localStorage.clear();
});

const restartBtn = (c: Element) => c.querySelector<HTMLElement>('button[aria-label="Restart"]')!;
const dialog = (c: Element) => c.querySelector('[role="dialog"][aria-label="Start this round over?"]');
const rows = (c: Element) => [...c.querySelectorAll('[data-blank]')];
const bank = (c: Element) => [...c.querySelectorAll('section[aria-label="Word bank"] button')];
const bankTile = (c: Element, name: string) => bank(c).find((b) => b.textContent === name) as HTMLElement;

describe('Restart: Match Test', () => {
  it('asks first once a tile is placed; Restart puts every tile back and records no attempt', () => {
    view = render(<App />);
    const c = view.container;
    click(button(c, /Match each number/));
    click(button(c, /Test/)); // Practice / Test switch
    click(button(c, /Southwest/));
    expect(restartBtn(c)).toBeTruthy();
    expect(bank(c)).toHaveLength(4);

    // Nothing placed yet: restarts immediately, no dialog.
    click(restartBtn(c));
    expect(dialog(c)).toBeNull();

    click(bankTile(c, 'Arizona'));
    click(rows(c)[0]);
    expect(bank(c)).toHaveLength(3);
    click(restartBtn(c));
    expect(dialog(c)).not.toBeNull();
    expect(c.textContent).toContain('Start this round over?');

    // Keep going leaves the round alone.
    click(button(dialog(c)!, 'Keep going'));
    expect(dialog(c)).toBeNull();
    expect(bank(c)).toHaveLength(3);

    click(restartBtn(c));
    click(button(dialog(c)!, 'Restart'));
    expect(dialog(c)).toBeNull();
    expect(bank(c)).toHaveLength(4);
    expect(rows(c).every((r) => !r.textContent?.includes('Arizona'))).toBe(true);
    expect(c.querySelector('h1')!.textContent).toContain('Test'); // same mode
    expect(loadMatchData().tests).toEqual({}); // nothing recorded for the abandoned attempt
  });

  it('after grading, Restart starts a fresh blank round; the saved attempt stays at one', () => {
    view = render(<App />);
    const c = view.container;
    click(button(c, /Match each number/));
    click(button(c, /Test/));
    click(button(c, /Southwest/));
    for (const [i, name] of ['Arizona', 'New Mexico', 'Texas', 'Oklahoma'].entries()) {
      click(bankTile(c, name));
      click(rows(c)[i]);
    }
    click(button(c, /Grade/));
    expect(loadMatchData().tests.southwest.attempts).toBe(1);
    click(restartBtn(c));
    click(button(dialog(c)!, 'Restart'));
    expect(bank(c)).toHaveLength(4);
    expect(button(c, /Grade/)).toBeTruthy();
    expect(loadMatchData().tests.southwest.attempts).toBe(1);
  });
});

describe('Restart: 50-state Name It Test', () => {
  it('goes back to question 1 and records no test score', async () => {
    vi.useFakeTimers();
    view = render(<App />);
    const c = view.container;
    click(button(c, /All 50 states, one try each/));
    click(button(c, /Name It Test/));
    expect(c.textContent).toContain('1 / 50');
    expect(restartBtn(c)).toBeTruthy();
    const options = () => [...c.querySelectorAll<HTMLButtonElement>('main button')].filter((b) => /^[A-Z][a-z]/.test(b.textContent ?? '') && !b.disabled && b.className.includes('min-h-20'));
    click(options()[0]);
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(c.textContent).toContain('2 / 50');
    click(restartBtn(c));
    expect(dialog(c)).not.toBeNull();
    click(button(dialog(c)!, 'Restart'));
    expect(c.textContent).toContain('1 / 50');
    expect(c.textContent).not.toContain('2 / 50');
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.bestTests).toEqual({ find: null, name: null });
    expect(saved.roundsPlayed).toBe(0);
  });
});

describe('Restart: Math practice', () => {
  it('restarts the cards at 1 with the same settings and leaves saved facts alone', async () => {
    view = render(<App />);
    const c = view.container;
    const wait = async (cond: () => unknown) => {
      for (let i = 0; i < 100 && !cond(); i++) await act(() => new Promise((r) => setTimeout(r, 20)));
    };
    click(button(c, 'Math'));
    click(button(c, /Multiplication Flashcards/));
    await wait(() => button(c, '2 times table'));
    click(button(c, '2 times table'));
    click(button(c, /^Start/));
    await wait(() => c.querySelector('[data-testid="math-fact"]'));
    const before = localStorage.getItem(MATH_STORAGE_KEY);
    expect(restartBtn(c)).toBeTruthy();
    click(restartBtn(c));
    expect(dialog(c)).toBeNull(); // nothing answered yet
    await wait(() => c.querySelector('[data-testid="math-fact"]'));
    expect(c.querySelector('[data-testid="math-fact"]')).toBeTruthy();
    expect(localStorage.getItem(MATH_STORAGE_KEY)).toBe(before);
  });
});
