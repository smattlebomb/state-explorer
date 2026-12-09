import { useEffect, useState } from 'react';
import { REGIONS, type Region } from '../data/regions';
import { loadMatchData, saveMatchData, type MatchMode, type TestAttempt } from '../lib/matchStorage';
import { TopBar } from '../components/ui';
import { speak } from '../lib/speech';

interface Props {
  onHome: () => void;
  onStart: (region: Region['id'], mode: MatchMode) => void;
}

const MODES: { id: MatchMode; label: string }[] = [
  { id: 'practice', label: '🎈 Practice' },
  { id: 'test', label: '📝 Test' },
];

const pct = (a: TestAttempt) => Math.round((a.correct / a.total) * 100);
const shortDate = (iso: string) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '');
const bankIcon = (a: TestAttempt) => (a.wordBank ? '🔤' : '⌨️');

/** Match: pick Practice or Test, then the states. Tapping a region starts the game in that mode. */
export function MatchSetupScreen({ onHome, onStart }: Props) {
  useEffect(() => speak('Which states do you want to match?'), []);
  const [saved, setSaved] = useState(loadMatchData);
  const mode = saved.mode;

  const setMode = (m: MatchMode) => {
    // Re-read so we never clobber results saved elsewhere.
    const next = { ...loadMatchData(), mode: m };
    saveMatchData(next);
    setSaved(next);
  };

  return (
    <main className="flex h-full flex-col overflow-y-auto">
      <TopBar onHome={onHome}>
        <h1 className="text-3xl font-black text-slate-800 sm:text-4xl">🧩 Match</h1>
      </TopBar>

      <div className="flex flex-wrap items-center justify-center gap-x-4 px-4">
        <div role="radiogroup" aria-label="Mode" className="flex rounded-full bg-white/80 p-0.5 shadow-[0_2px_0_#94a3b8]">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`min-h-11 rounded-full px-4 text-base font-extrabold transition ${mode === m.id ? 'bg-sky-500 text-white shadow-[0_2px_0_#0369a1]' : 'text-slate-600'}`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="text-base font-bold text-slate-600">
          {mode === 'practice' ? 'Instant feedback · tries are free' : 'No hints · fill every blank, then Grade'}
        </p>
      </div>
      <h2 className="px-4 pt-1 text-center text-xl font-black text-slate-800 sm:text-2xl">Which states? Tap to start!</h2>

      <div className="grid flex-1 auto-rows-fr grid-cols-2 gap-3 p-4 pt-2 landscape:grid-cols-3">
        {REGIONS.map((r) => {
          const t = saved.tests[r.id];
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onStart(r.id, mode)}
              className={`flex min-h-28 flex-col items-center justify-center gap-0.5 rounded-[2rem] p-3 text-white shadow-[0_8px_0_rgba(0,0,0,0.25)] transition active:translate-y-1.5 active:shadow-none ${r.color}`}
            >
              <span className="text-5xl">{r.emoji}</span>
              <span className="text-3xl font-black">{r.label}</span>
              <span className="text-lg font-bold opacity-95">{r.states.length} states</span>
              {t ? (
                <span className="mt-0.5 flex flex-col items-center rounded-xl bg-black/20 px-2.5 py-0.5 leading-tight" aria-label={`Test best ${t.best.correct} of ${t.best.total}`}>
                  <span className="text-base font-extrabold">
                    📝 Best {t.best.correct}/{t.best.total} · {pct(t.best)}% <span title={t.best.wordBank ? 'word bank' : 'typed'}>{bankIcon(t.best)}</span>
                  </span>
                  <span className="text-xs font-bold opacity-90">
                    Last {t.last.correct}/{t.last.total} <span title={t.last.wordBank ? 'word bank' : 'typed'}>{bankIcon(t.last)}</span> · {t.attempts} {t.attempts === 1 ? 'try' : 'tries'}
                    {t.last.date ? ` · ${shortDate(t.last.date)}` : ''}
                  </span>
                </span>
              ) : (
                <span className="mt-0.5 text-sm font-bold opacity-80">📝 not tested yet</span>
              )}
            </button>
          );
        })}
      </div>
    </main>
  );
}
