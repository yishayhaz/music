"use client";

import { useCallback, useRef, useState } from "react";
import Piano, { type Melody, type Note, type PianoHandle } from "@music/components/piano";

type Press = { note: Note; time: number };
type Progress = { presses: Press[]; tries: number; startedAt: number | null };

const initialProgress: Progress = { presses: [], tries: 1, startedAt: null };

function timingAccuracy({ notes, bpm }: Melody, presses: Press[]) {
  const gaps = notes.slice(0, -1);
  if (!gaps.length) return 0;

  const total = gaps.reduce((sum, [, beats], i) => {
    const expected = beats * 60_000 / bpm;
    const actual = presses[i + 1].time - presses[i].time;
    return sum + Math.min(actual, expected) / Math.max(actual, expected);
  }, 0);
  return Math.round((total / gaps.length) * 100);
}

export default function Practice({ melody }: { melody: Melody & { title: string } }) {
  const piano = useRef<PianoHandle>(null);
  const [playing, setPlaying] = useState(false);
  const [showHints, setShowHints] = useState(true);
  const [{ presses, tries, startedAt }, setProgress] = useState(initialProgress);
  const matched = presses.length === melody.notes.length;

  const recordNote = useCallback((note: Note) => {
    const time = performance.now();
    setProgress((current) => {
      if (current.presses.length === melody.notes.length) return current;
      const next = [...current.presses, { note, time }];
      // A wrong note can also start the next try.
      const start = next.findIndex((_, i) =>
        next.slice(i).every((press, j) => press.note === melody.notes[j][0])
      );
      return {
        presses: start === -1 ? [] : next.slice(start),
        tries: start === 0 ? current.tries : current.tries + 1,
        startedAt: current.startedAt ?? time,
      };
    });
  }, [melody.notes]);

  function togglePlayback() {
    if (playing) {
      piano.current?.stopMelody();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    piano.current?.playMelody(melody, () => setPlaying(false));
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-white p-4 text-neutral-900">
      <Piano ref={piano} showHints={showHints} onNotePlayed={recordNote} />
      <section aria-label="Melody" className="flex w-full max-w-[38rem] items-center gap-2">
        <button
          type="button"
          aria-pressed={playing}
          data-matched={matched}
          className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-lg border border-neutral-200 px-4 py-2.5 text-left text-sm hover:bg-neutral-100 aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white data-[matched=true]:ring-2 data-[matched=true]:ring-emerald-500"
          onClick={togglePlayback}
        >
          <span aria-hidden="true" className="w-3 text-xs">{playing ? "■" : "▶"}</span>
          <span className="sr-only">{playing ? "Stop" : "Play"}</span>
          {melody.title}
          {matched && <span className="ml-auto font-bold text-emerald-600">✓</span>}
        </button>
        <button
          type="button"
          aria-label="Piano hints"
          aria-pressed={showHints}
          title={showHints ? "Hide piano hints" : "Show piano hints"}
          className="grid size-11 cursor-pointer place-items-center rounded-lg border border-neutral-200 hover:bg-neutral-100"
          onClick={() => setShowHints((visible) => !visible)}
        >
          <svg
            aria-hidden="true"
            className="size-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {!showHints && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </section>
      {matched && startedAt !== null && (
        <section className="flex w-full max-w-[38rem] flex-col items-center gap-4 text-center">
          <div role="status" className="w-full">
            <h2 className="mb-4 text-2xl font-semibold">Melody solved!</h2>
            <dl className="grid grid-cols-3 divide-x divide-neutral-200 rounded-xl bg-neutral-50 py-5 [&>div]:flex [&>div]:flex-col [&>div]:justify-end [&>div]:px-2">
              <div>
                <dt className="text-sm text-neutral-600">Time to solve</dt>
                <dd className="mt-1 text-3xl font-bold tabular-nums">
                  {((presses[presses.length - 1].time - startedAt) / 1000).toFixed(1)}s
                </dd>
              </div>
              <div>
                <dt className="text-sm text-neutral-600">Timing accuracy</dt>
                <dd className="mt-1 text-3xl font-bold tabular-nums">{timingAccuracy(melody, presses)}%</dd>
              </div>
              <div>
                <dt className="text-sm text-neutral-600">Tries</dt>
                <dd className="mt-1 text-3xl font-bold tabular-nums">{tries}</dd>
              </div>
            </dl>
          </div>
          <button
            type="button"
            className="cursor-pointer rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-700"
            onClick={() => setProgress(initialProgress)}
          >
            Play again
          </button>
        </section>
      )}
    </main>
  );
}
