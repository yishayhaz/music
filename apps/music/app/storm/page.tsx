"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import Piano, { type Melody, type Note } from "@music/components/piano";
import { matchingPrefix } from "../matching-prefix";

const SheetMusic = dynamic(() => import("@music/components/sheet-music"), {
  ssr: false,
  loading: () => <div className="h-[136px]" />,
});

const duration = 180;
type Sheet = Melody & { title: string; rank: number; level: number };

function shuffleSheets(rankedSheets: Sheet[]) {
  const sheets = [...rankedSheets];
  let levelStart = 0;
  for (let i = 1; i < sheets.length; i++) {
    if (sheets[i].level !== sheets[i - 1].level) levelStart = i;
    const j = levelStart + Math.floor(Math.random() * (i - levelStart + 1));
    [sheets[i], sheets[j]] = [sheets[j], sheets[i]];
  }
  return sheets;
}

function timingAccuracy({ notes, bpm }: Melody, times: number[]) {
  // The last note has no following press to measure its duration.
  const gaps = notes.slice(0, -1);
  if (!gaps.length) return 0;

  const msPerBeat = 60_000 / bpm;
  const total = gaps.reduce((sum, [, beats], i) => {
    const expected = beats * msPerBeat;
    const actual = times[i + 1] - times[i];
    return sum + Math.min(actual, expected) / Math.max(actual, expected);
  }, 0);
  return (total / gaps.length) * 100;
}

type Progress = {
  scores: { timing: number; tries: number }[];
  times: number[];
  tries: number;
};

const initialProgress: Progress = { scores: [], times: [], tries: 1 };

export default function Storm() {
  const [rankedSheets, setRankedSheets] = useState<Sheet[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadSheets() {
      try {
        const response = await fetch("/melodies.json", { signal: controller.signal });
        if (!response.ok) throw new Error(response.statusText);
        const sheets: Sheet[] = await response.json();
        setRankedSheets(sheets.sort((a, b) => a.rank - b.rank));
      } catch {
        if (!controller.signal.aborted) setRankedSheets([]);
      }
    }
    void loadSheets();
    return () => controller.abort();
  }, []);

  if (!rankedSheets) return <main role="status">Loading melodies…</main>;
  if (!rankedSheets.length) return <main role="alert">Cannot load melodies. Reload the page to try again.</main>;
  return <StormGame rankedSheets={rankedSheets} />;
}

function StormGame({ rankedSheets }: { rankedSheets: Sheet[] }) {
  const [sheets, setSheets] = useState(rankedSheets);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(duration);
  const [{ scores, times }, setProgress] = useState(initialProgress);
  const solved = scores.length;
  const avgTiming = solved ? scores.reduce((sum, score) => sum + score.timing, 0) / solved : null;
  const avgTries = solved ? scores.reduce((sum, score) => sum + score.tries, 0) / solved : null;
  const allSolved = solved === sheets.length;
  const sheet = sheets[allSolved ? solved - 1 : solved];
  const finished = seconds === 0 || allSolved;
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  function start() {
    setSheets(shuffleSheets(rankedSheets));
    setProgress(initialProgress);
    setSeconds(duration);
    setDeadline(Date.now() + duration * 1000);
  }

  useEffect(() => {
    if (deadline === null || finished) return;
    const timer = window.setInterval(() => {
      setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 200);
    return () => window.clearInterval(timer);
  }, [deadline, finished]);

  const recordNote = useCallback((note: Note) => {
    if (deadline === null || Date.now() >= deadline) return;
    const pressedAt = performance.now();

    setProgress((current) => {
      const target = sheets[current.scores.length];
      if (!target) return current;
      const played = target.notes.slice(0, current.times.length).map(([pitch]) => pitch);
      const count = matchingPrefix(target.notes, [...played, note]);
      const presses = [...current.times, pressedAt];
      if (count < target.notes.length) {
        // A wrong note can also start the next try.
        return {
          ...current,
          times: presses.slice(presses.length - count),
          tries: count < presses.length ? current.tries + 1 : current.tries,
        };
      }
      const score = { timing: timingAccuracy(target, presses), tries: current.tries };
      return { ...initialProgress, scores: [...current.scores, score] };
    });
  }, [deadline, sheets]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-white px-4 py-6 text-neutral-900">
      <header className="w-full max-w-[38rem]">
        <div className="flex min-h-10 items-center gap-3">
          <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 fill-current">
              <path d="M14 1 3 14h7l-1 9L21 9h-8z" />
            </svg>
            Storm
          </h1>
          {(deadline === null || finished) && (
            <button
              type="button"
              onClick={start}
              aria-label={finished ? "Play again" : "Start Storm"}
              title={finished ? "Play again" : "Start Storm"}
              className="grid size-10 cursor-pointer place-items-center rounded-full bg-neutral-900 text-white hover:bg-neutral-700"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
                <path d="M7 4v16l13-8z" />
              </svg>
            </button>
          )}
          <div className="ml-auto flex items-center gap-3 tabular-nums">
            {deadline !== null && !finished && (
              <span aria-live="polite" className="text-sm text-neutral-600">
                {solved} solved
              </span>
            )}
            <span
              role="timer"
              aria-label="Time remaining"
              className={`text-3xl font-semibold ${seconds <= 30 ? "text-red-600" : ""}`}
            >
              {clock}
            </span>
          </div>
        </div>
      </header>

      {finished ? (
        <section className="flex aspect-[1.8] max-h-[80dvh] min-h-0 w-full max-w-[38rem] flex-col items-center justify-center gap-2 text-center sm:gap-6" role="status">
          <h2 className="text-2xl font-semibold">{allSolved ? "All sheets solved!" : "Time’s up!"}</h2>
          <dl className="grid w-full grid-cols-3 divide-x divide-neutral-200 rounded-xl bg-neutral-50 py-5 [&>div]:flex [&>div]:flex-col [&>div]:justify-end [&>div]:px-2">
            <div>
              <dt className="text-sm text-neutral-600">Melodies solved</dt>
              <dd className="mt-1 text-3xl font-bold tabular-nums">{solved}</dd>
            </div>
            <div>
              <dt className="text-sm text-neutral-600">Timing accuracy</dt>
              <dd className="mt-1 text-3xl font-bold tabular-nums">
                {avgTiming === null ? "—" : `${Math.round(avgTiming)}%`}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-neutral-600">Avg. tries per solve</dt>
              <dd className="mt-1 text-3xl font-bold tabular-nums">
                {avgTries === null ? "—" : avgTries.toFixed(1)}
              </dd>
            </div>
          </dl>
        </section>
      ) : (
        <Piano onNotePlayed={recordNote} />
      )}
      <section aria-label="Current sheet" className="w-full max-w-[38rem]">
        <SheetMusic notes={sheet.notes} activeIndex={null} correctCount={allSolved ? sheet.notes.length : times.length} />
        <i className="mt-2 text-center block">{sheet.title}</i>
      </section>
    </main>
  );
}
