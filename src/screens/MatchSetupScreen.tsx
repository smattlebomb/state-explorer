import { useEffect, useState } from 'react';
import { REGIONS, type Region } from '../data/regions';
import { loadMatchData } from '../lib/matchStorage';
import { TopBar } from '../components/ui';
import { speak } from '../lib/speech';

interface Props {
  onHome: () => void;
  onStart: (region: Region['id']) => void;
}

/** Match: pick the states to match. Tapping a region starts the game (no Quiz/Practice choice). */
export function MatchSetupScreen({ onHome, onStart }: Props) {
  useEffect(() => speak('Which states do you want to match?'), []);
  const [best] = useState(() => loadMatchData().best);

  return (
    <main className="flex h-full flex-col overflow-y-auto">
      <TopBar onHome={onHome}>
        <h1 className="text-3xl font-black text-slate-800 sm:text-4xl">🧩 Match</h1>
      </TopBar>
      <h2 className="px-4 pt-1 text-center text-2xl font-black text-slate-800 sm:text-3xl">Which states? Tap to start!</h2>
      <p className="px-4 text-center text-lg font-bold text-slate-500">Match each number on the map to its state name.</p>

      <div className="grid flex-1 auto-rows-fr grid-cols-2 gap-4 p-4 landscape:grid-cols-3">
        {REGIONS.map((r) => {
          const b = best[r.id];
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onStart(r.id)}
              className={`flex min-h-32 flex-col items-center justify-center gap-1 rounded-[2rem] p-4 text-white shadow-[0_8px_0_rgba(0,0,0,0.25)] transition active:translate-y-1.5 active:shadow-none ${r.color}`}
            >
              <span className="text-6xl">{r.emoji}</span>
              <span className="text-4xl font-black">{r.label}</span>
              <span className="text-xl font-bold opacity-95">
                {r.states.length} states{b ? ` · best ${b.correct}/${b.total}` : ''}
              </span>
            </button>
          );
        })}
      </div>
    </main>
  );
}
