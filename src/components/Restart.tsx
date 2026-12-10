import { useState } from 'react';
import { BigButton } from './ui';

/**
 * Small "↺ Restart" control that sits right of the 🏠 Home button on every play screen.
 * The visible circle is ~32px; the button itself is 44×44 so it is easy to tap.
 * No progress → restarts at once. Otherwise asks "Start this round over?" first.
 */
export function RestartButton({ hasProgress, onRestart, className = '' }: { hasProgress: boolean; onRestart: () => void; className?: string }) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Restart"
        title="Restart"
        data-testid="restart-button"
        onClick={() => (hasProgress ? setAsking(true) : onRestart())}
        className={`group -ml-1 flex h-11 w-11 shrink-0 items-center justify-center self-center active:opacity-70 ${className}`}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg font-black leading-none text-slate-600 shadow-[0_2px_0_#94a3b8] transition group-active:translate-y-0.5 group-active:shadow-none">
          <span aria-hidden="true">↺</span>
        </span>
      </button>
      {asking && (
        <RestartConfirm
          onKeep={() => setAsking(false)}
          onRestart={() => {
            setAsking(false);
            onRestart();
          }}
        />
      )}
    </>
  );
}

export function RestartConfirm({ onRestart, onKeep }: { onRestart: () => void; onKeep: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Start this round over?" className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-6">
      <div className="pop-in max-w-md rounded-[2rem] bg-white p-7 text-center shadow-2xl">
        <div className="text-5xl">↺</div>
        <h2 className="mt-2 text-3xl font-black text-slate-800">Start this round over?</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <BigButton variant="success" onClick={onKeep}>
            Keep going
          </BigButton>
          <BigButton variant="secondary" onClick={onRestart}>
            Restart
          </BigButton>
        </div>
      </div>
    </div>
  );
}
