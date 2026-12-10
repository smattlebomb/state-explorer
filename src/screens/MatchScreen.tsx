import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { getRegion, type Region } from '../data/regions';
import { stateName } from '../data/states';
import { USMap, baseFill, type MapApi } from '../components/USMap';
import { BigButton } from '../components/ui';
import { getMapGeometry } from '../lib/geo';
import { numberMap, shuffledNumbering } from '../lib/matchNumbers';
import { gradeBlanks, type Grade } from '../lib/matchAnswer';
import {
  answersOf,
  availableTiles,
  isLocked,
  newGame,
  placeTile,
  returnTile,
  setTyped,
  submitTyped,
  sweep,
  toBank,
  toTyped,
  filledCount,
  gradeAction,
  type MatchState,
} from '../lib/matchGame';
import { loadMatchData, saveMatchData, withNumbering, withPractice, withTestResult, type MatchData, type MatchMode } from '../lib/matchStorage';
import { RestartButton } from '../components/Restart';
import { bigCelebration } from '../lib/celebrate';
import { soundCorrect, soundFanfare, soundWrong } from '../lib/sound';
import { speak } from '../lib/speech';
import type { SavedData } from '../lib/storage';

interface Props {
  regionId: Region['id'];
  mode: MatchMode;
  data: SavedData;
  onHome: () => void;
  onRestart: () => void;
  onAgain: () => void;
  onOtherRegion: () => void;
  onNextRegion: () => void;
}

/** Pixels a finger must travel before a press on a tile becomes a drag (below that it's a tap). */
const DRAG_START_PX = 8;

type Target = { kind: 'blank' | 'map'; id: string } | null;

function useLandscape(): boolean {
  const get = () => typeof window !== 'undefined' && window.innerWidth > window.innerHeight;
  const [land, setLand] = useState(get);
  useEffect(() => {
    const on = () => setLand(get());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return land;
}

/** Small labeled switch; the button itself is ≥44px tall so the hit area is generous. */
function MiniSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 items-center gap-1.5 rounded-full px-1.5 text-sm font-extrabold text-slate-700 active:opacity-70"
    >
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? 'bg-green-500' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? 'left-[1.1rem]' : 'left-0.5'}`} />
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}

function NumBadge({ n, tone }: { n: number; tone?: 'ok' | 'bad' }) {
  const cls = tone === 'ok' ? 'bg-green-600 text-white' : tone === 'bad' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-white';
  return <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-base font-black tabular-nums ${cls}`}>{n}</span>;
}

export function MatchScreen({ regionId, mode, data, onHome, onRestart, onAgain, onOtherRegion, onNextRegion }: Props) {
  const isTest = mode === 'test';
  // Practice checks each blank as it is filled; Test only grades when she taps Grade.
  const instantFeedback = !isTest;
  const region = getRegion(regionId);
  const { regionColors } = data.settings;
  const geo = getMapGeometry();
  const landscape = useLandscape();

  // A fresh random number-to-state assignment every round (this screen remounts per round),
  // never identical to the previous round's numbering for this region (kept in the match save).
  const order = useMemo(() => {
    const prev = loadMatchData().numbering[region.id];
    const valid = prev && prev.length === region.states.length && prev.every((id) => region.states.includes(id));
    return shuffledNumbering(region.states, valid ? prev : null);
  }, [region]);
  const numbers = useMemo(() => numberMap(order), [order]);
  const regionSet = useMemo(() => new Set(region.states), [region]);
  const dim = useMemo(() => new Set(geo.shapes.filter((s) => !regionSet.has(s.id)).map((s) => s.id)), [geo, regionSet]);
  const focus = region.id === 'all' ? undefined : region.states;

  const [settings, setSettings] = useState<MatchData>(loadMatchData);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const { wordBank } = settings;
  const updateSettings = useCallback((fn: (d: MatchData) => MatchData) => {
    const next = fn(settingsRef.current);
    settingsRef.current = next;
    setSettings(next);
    saveMatchData(next);
  }, []);

  useEffect(() => updateSettings((d) => withNumbering(d, region.id, order)), [updateSettings, region.id, order]);

  const [game, setGame] = useState<MatchState>(() => newGame(order));
  const gameRef = useRef(game);
  gameRef.current = game;
  const apply = useCallback((s: MatchState) => {
    gameRef.current = s;
    setGame(s);
  }, []);

  const [grade, setGrade] = useState<Grade | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [ghost, setGhost] = useState<{ tile: string; x: number; y: number } | null>(null);
  const [target, setTarget] = useState<Target>(null);
  const graded = grade !== null;
  const [confirming, setConfirming] = useState(false);

  const mapApi = useRef<MapApi>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(shakeTimer.current), []);

  const shake = (id: string) => {
    setShakeId(id);
    clearTimeout(shakeTimer.current);
    shakeTimer.current = setTimeout(() => setShakeId(null), 1100);
    soundWrong();
  };

  const finish = useCallback(() => {
    const g = gradeBlanks(order, answersOf(gameRef.current));
    setGrade(g);
    setSelected(null);
    updateSettings((d) => (isTest ? withTestResult(d, regionId, g.correct, g.total, d.wordBank, new Date().toISOString()) : withPractice(d, regionId)));
    setConfirming(false);
    if (g.correct === g.total) {
      bigCelebration();
      soundFanfare();
      speak('Perfect! You matched them all!');
    }
  }, [order, regionId, isTest, updateSettings]);

  // Instant feedback: the round is over as soon as every blank is locked in.
  useEffect(() => {
    if (!isTest && !grade && game.locked.length === order.length) finish();
  }, [game.locked.length, grade, order.length, finish, isTest]);

  const lockedOk = (id: string) => {
    soundCorrect();
    speak(stateName(id));
  };

  const place = (tile: string, blank: string) => {
    if (graded) return;
    const { state, result } = placeTile(gameRef.current, tile, blank, instantFeedback);
    if (result === 'ignored') return;
    apply(state);
    setSelected(null);
    if (result === 'locked') lockedOk(blank);
    else if (result === 'wrong') shake(blank);
  };

  const onBlankTap = (blank: string) => {
    if (graded || isLocked(game, blank)) return;
    if (selected) place(selected, blank);
    else if (game.placed[blank]) apply(returnTile(game, blank));
  };

  const submit = (blank: string) => {
    if (graded || !instantFeedback) return;
    const { state, result } = submitTyped(gameRef.current, blank);
    if (result === 'empty') return;
    apply(state);
    if (result === 'locked') lockedOk(blank);
    else shake(blank);
  };

  const setWordBank = (on: boolean) => {
    if (graded || on === wordBank) return;
    updateSettings((d) => ({ ...d, wordBank: on }));
    setSelected(null);
    let s = on ? toBank(gameRef.current) : toTyped(gameRef.current);
    if (instantFeedback) s = sweep(s).state;
    apply(s);
  };

  const onGrade = () => {
    if (graded) return;
    if (gradeAction(filledCount(gameRef.current), order.length) === 'grade') finish();
    else setConfirming(true);
  };

  // ----- dragging a tile (pointer events + pointer capture) -----
  const drag = useRef<{ id: number; tile: string; sx: number; sy: number; active: boolean } | null>(null);

  const targetAt = (x: number, y: number): Target => {
    const els = typeof document.elementsFromPoint === 'function' ? document.elementsFromPoint(x, y) : [];
    for (const el of els) {
      const row = (el as HTMLElement).closest?.('[data-blank]') as HTMLElement | null;
      if (row) return { kind: 'blank', id: row.dataset.blank! };
    }
    const hit = mapApi.current?.hitAt(x, y);
    return hit && regionSet.has(hit) ? { kind: 'map', id: hit } : null;
  };

  const endDrag = () => {
    drag.current = null;
    setGhost(null);
    setTarget(null);
  };

  const onTileDown = (e: PointerEvent<HTMLButtonElement>, tile: string) => {
    if (graded || drag.current) return; // a second finger never starts or steals a drag
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { id: e.pointerId, tile, sx: e.clientX, sy: e.clientY, active: false };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // pointer already gone
    }
  };

  const onTileMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.active && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < DRAG_START_PX) return;
    d.active = true;
    setGhost({ tile: d.tile, x: e.clientX, y: e.clientY });
    setTarget(targetAt(e.clientX, e.clientY));
    const panel = panelRef.current?.getBoundingClientRect();
    if (panel && panelRef.current && e.clientX >= panel.left && e.clientX <= panel.right) {
      if (e.clientY < panel.top + 36) panelRef.current.scrollTop -= 14;
      else if (e.clientY > panel.bottom - 36) panelRef.current.scrollTop += 14;
    }
  };

  const onTileUp = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // already released
    }
    if (d.active) {
      const t = targetAt(e.clientX, e.clientY);
      endDrag();
      if (t) place(d.tile, t.id);
      suppressClick.current = true;
      setTimeout(() => (suppressClick.current = false), 60);
    } else {
      endDrag();
    }
  };

  // A tap (or keyboard press) selects / deselects; the click that follows a real drag is ignored.
  const suppressClick = useRef(false);
  const onTileClick = (tile: string) => {
    if (suppressClick.current || graded) return;
    setSelected((cur) => (cur === tile ? null : tile));
  };

  const onTileCancel = (e: PointerEvent<HTMLButtonElement>) => {
    if (drag.current?.id === e.pointerId) endDrag();
  };

  // ----- display -----
  const bankTiles = availableTiles(game);
  const filled = filledCount(game);

  const tone = (id: string): 'ok' | 'bad' | undefined =>
    grade ? (grade.results[id] === 'correct' ? 'ok' : 'bad') : isLocked(game, id) ? 'ok' : undefined;
  const numberTone = useMemo(() => {
    const m = new Map<string, 'ok' | 'bad'>();
    for (const id of order) {
      const t = grade ? (grade.results[id] === 'correct' ? 'ok' : 'bad') : game.locked.includes(id) ? 'ok' : undefined;
      if (t) m.set(id, t);
    }
    return m;
  }, [order, grade, game.locked]);
  const missedLabels = useMemo(() => (grade ? order.filter((id) => grade.results[id] !== 'correct') : []), [grade, order]);

  const fillFor = (id: string) => {
    const t = numberTone.get(id);
    return t === 'ok' ? '#86efac' : t === 'bad' ? '#fda4af' : baseFill(id, regionColors);
  };
  const hoverMap = target?.kind === 'map' ? target.id : null;

  const cols = landscape ? (order.length > 12 ? 2 : 1) : order.length > 24 ? 3 : order.length > 5 ? 2 : 1;
  const rows = Math.ceil(order.length / cols);

  const blankRow = (id: string) => {
    const n = numbers.get(id)!;
    const locked = isLocked(game, id);
    const res = grade?.results[id];
    const tile = game.placed[id];
    const typed = game.typed[id] ?? '';
    const over = target?.kind === 'blank' && target.id === id;
    let box = 'bg-white ring-1 ring-slate-300';
    if (locked || res === 'correct') box = 'bg-green-100 ring-2 ring-green-500';
    else if (res === 'wrong' || res === 'blank') box = 'bg-rose-50 ring-2 ring-rose-400';
    else if (over) box = 'bg-orange-100 ring-4 ring-orange-400';
    else if (selected) box += ' ring-sky-400 ring-2';
    const shaking = shakeId === id ? 'shake' : '';
    const answer = grade ? stateName(id) : '';

    const slot = (() => {
      if (locked || res === 'correct')
        return (
          <span className="flex-1 truncate text-lg font-extrabold text-green-800">
            {stateName(id)} <span aria-label="correct">✓</span>
          </span>
        );
      if (graded) {
        const mine = tile ? stateName(tile) : typed;
        return (
          <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 leading-tight">
            {mine && <span className="text-sm font-bold text-rose-500 line-through">{mine}</span>}
            <span className="text-lg font-extrabold text-rose-800">{answer}</span>
          </span>
        );
      }
      if (wordBank)
        return tile ? (
          <span className="flex-1 truncate text-lg font-extrabold text-slate-800">{stateName(tile)}</span>
        ) : (
          <span className="flex-1 text-sm font-bold text-slate-400">{shakeId === id ? 'Try again!' : over ? 'Drop here' : selected ? 'Tap to place' : ''}</span>
        );
      return (
        <input
          type="text"
          value={typed}
          aria-label={`Name of state ${n}`}
          placeholder={shakeId === id ? 'Try again!' : ''}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
          onChange={(e) => apply(setTyped(gameRef.current, id, e.target.value))}
          onBlur={() => submit(id)}
          onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
            if (e.key !== 'Enter') return;
            submit(id);
            const next = order[order.indexOf(id) + 1];
            const el = next ? document.querySelector<HTMLInputElement>(`[data-blank="${next}"] input`) : null;
            if (el) el.focus();
            else e.currentTarget.blur();
          }}
          style={{ userSelect: 'text', WebkitUserSelect: 'text' }}
          className="min-w-0 flex-1 border-0 border-b-2 border-slate-300 bg-transparent py-1 text-lg font-extrabold text-slate-800 outline-none placeholder:text-rose-400 focus:border-sky-500"
        />
      );
    })();

    const body = (
      <>
        <NumBadge n={n} tone={tone(id)} />
        {slot}
      </>
    );
    const common = `flex min-h-11 w-full items-center gap-2 rounded-xl px-2 py-1 text-left ${box} ${shaking}`;
    // Word bank rows are buttons (tap to place / return); typed rows hold an input.
    return wordBank || locked || graded ? (
      <div key={id} data-blank={id} role="button" tabIndex={0} aria-label={`Blank ${n}`} onClick={() => onBlankTap(id)} onKeyDown={(e) => e.key === 'Enter' && onBlankTap(id)} className={common}>
        {body}
      </div>
    ) : (
      <label key={id} data-blank={id} className={common}>
        {body}
      </label>
    );
  };

  const perfect = grade && grade.correct === grade.total;

  return (
    <main className="flex h-full flex-col">
      <header className="flex flex-wrap items-center gap-x-2 px-2 pt-1.5">
        <button type="button" aria-label="Home" title="Home" onClick={onHome} className="flex h-11 w-11 shrink-0 items-center justify-center active:opacity-70">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg shadow-[0_2px_0_#94a3b8]">🏠</span>
        </button>
        <RestartButton
          hasProgress={filled > 0 || graded || selected !== null || Object.values(game.typed).some((t) => t.length > 0)}
          onRestart={onRestart}
        />
        <h1 className="min-w-0 flex-1 truncate text-xl font-black text-slate-800 sm:text-2xl">
          🧩 <span className="max-[900px]:hidden">Match · </span>
          {region.label}
          <span className="ml-2 rounded-full bg-white/80 px-2 py-0.5 text-sm font-extrabold text-slate-600">{isTest ? '📝 Test' : '🎈 Practice'}</span>
          <span className="ml-2 text-base font-extrabold text-slate-500">
            {graded ? `${grade.correct} / ${grade.total}` : `${filled} / ${order.length}`}
          </span>
        </h1>
        <MiniSwitch label="Word bank" checked={wordBank} onChange={setWordBank} />
        {isTest && !graded && (
          <button
            type="button"
            onClick={onGrade}
            className={`my-0.5 min-h-11 rounded-full px-4 text-base font-extrabold text-white active:translate-y-0.5 active:shadow-none ${
              filled >= order.length ? 'bg-green-500 shadow-[0_3px_0_#15803d]' : 'bg-slate-400 shadow-[0_3px_0_#64748b]'
            }`}
          >
            ✔ Grade
          </button>
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col landscape:flex-row">
        <div className={`relative min-h-0 shrink-0 px-1 landscape:h-auto landscape:flex-1 ${order.length <= 12 ? 'h-[54%]' : 'h-[40%]'}`}>
          <USMap
            apiRef={mapApi}
            fillFor={fillFor}
            whiteBorders={regionColors}
            tappable={regionSet}
            dim={dim}
            focus={focus}
            labels={missedLabels}
            numbers={numbers}
            numberTone={numberTone}
            hover={hoverMap}
            onTap={(id) => {
              if (selected) place(selected, id);
            }}
          />
        </div>

        <div ref={panelRef} className="min-h-0 flex-1 overflow-y-auto px-2 pt-1 pb-3 landscape:w-[46%] landscape:max-w-[34rem] landscape:flex-none">
          {grade ? (
            <section className="mb-2 rounded-2xl bg-white p-2.5 shadow-[0_3px_0_#94a3b8]" aria-live="polite">
              <p className="text-center text-3xl font-black text-slate-800">
                {perfect ? '🎉 ' : ''}
                {grade.correct} / {grade.total}
                {isTest && <span className="ml-2 text-2xl text-slate-500">{Math.round((grade.correct / grade.total) * 100)}%</span>}
              </p>
              <p className="text-center text-base font-bold text-slate-600">
                {perfect
                  ? 'Perfect! You matched every state!'
                  : isTest
                    ? 'Green states are right. Red ones show the correct name in the list.'
                    : 'Nice work! The right names are in the list.'}
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {isTest ? (
                  <>
                    <BigButton variant="success" className="min-h-12! px-5! text-lg!" onClick={onAgain}>
                      🔁 Retake
                    </BigButton>
                    <BigButton variant="primary" className="min-h-12! px-5! text-lg!" onClick={onNextRegion}>
                      ➡️ Next region
                    </BigButton>
                  </>
                ) : (
                  <>
                    <BigButton variant="success" className="min-h-12! px-5! text-lg!" onClick={onAgain}>
                      🔁 Play again
                    </BigButton>
                    <BigButton variant="secondary" className="min-h-12! px-5! text-lg!" onClick={onOtherRegion}>
                      🗺️ Pick another region
                    </BigButton>
                  </>
                )}
                <BigButton variant="secondary" className="min-h-12! px-5! text-lg!" onClick={onHome}>
                  🏠 Home
                </BigButton>
              </div>
            </section>
          ) : (
            <>
              {confirming && (
                <section role="alertdialog" aria-label="Grade anyway?" className="mb-2 flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-amber-100 p-2 ring-2 ring-amber-400">
                  <p className="text-base font-extrabold text-amber-900">Some blanks are empty. Grade anyway?</p>
                  <button type="button" onClick={finish} className="min-h-11 rounded-full bg-green-500 px-4 text-base font-extrabold text-white shadow-[0_3px_0_#15803d]">
                    Grade
                  </button>
                  <button type="button" onClick={() => setConfirming(false)} className="min-h-11 rounded-full bg-white px-4 text-base font-extrabold text-slate-700 shadow-[0_3px_0_#94a3b8]">
                    Keep going
                  </button>
                </section>
              )}
              {wordBank && (
              <section aria-label="Word bank" className="mb-2 rounded-2xl bg-white/70 p-2">
                <p className="mb-1 text-xs font-extrabold tracking-wide text-slate-500 uppercase">
                  Word bank · {bankTiles.length} left
                  <span className="ml-2 font-bold normal-case">{selected ? `Now tap a blank or a state for ${stateName(selected)}` : 'Drag a name to its number, or tap a name then a blank'}</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {bankTiles.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={selected === t}
                      onPointerDown={(e) => onTileDown(e, t)}
                      onPointerMove={onTileMove}
                      onPointerUp={onTileUp}
                      onPointerCancel={onTileCancel}
                      onClick={() => onTileClick(t)}
                      style={{ touchAction: 'none' }}
                      className={`min-h-11 touch-none rounded-xl px-3 text-base font-extrabold transition ${
                        selected === t ? 'bg-sky-500 text-white shadow-[0_3px_0_#0369a1] ring-4 ring-yellow-300' : 'bg-white text-slate-800 shadow-[0_3px_0_#94a3b8]'
                      } ${ghost?.tile === t ? 'opacity-30' : ''}`}
                    >
                      {stateName(t)}
                    </button>
                  ))}
                  {bankTiles.length === 0 && <span className="py-2 text-sm font-bold text-slate-500">All names placed{isTest ? ' — tap Grade!' : ''}</span>}
                </div>
              </section>
              )}
            </>
          )}

          <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, auto)`, gridAutoFlow: 'column' }}>
            {order.map((id) => (
              <li key={id} className="contents">
                {blankRow(id)}
              </li>
            ))}
          </ol>
        </div>
      </div>

      {ghost && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[130%] rounded-xl bg-sky-500 px-3 py-2 text-base font-extrabold text-white shadow-[0_6px_14px_rgba(0,0,0,0.35)] ring-4 ring-yellow-300"
          style={{ left: ghost.x, top: ghost.y }}
        >
          {stateName(ghost.tile)}
        </div>
      )}
    </main>
  );
}
