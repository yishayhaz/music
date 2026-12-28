"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Piano, { type Note, type PianoHandle } from "@music/components/piano";
import { grade, hardReplaySeconds, levels, recordPress, type Level, type Progress, type Tune } from "./game";
import ScoreCurve from "./score-curve";

const SheetMusic = dynamic(() => import("@music/components/sheet-music"), {
  ssr: false,
  loading: () => <div className="aspect-[608/136]" />,
});

type SavedScore = {
  day: string;
  streak: number;
  level: Level;
  points: number;
  tries: number;
  accuracy: number;
  solveTimeMs: number;
};

export function readScore(): SavedScore | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = JSON.parse(localStorage.getItem("score") ?? "null");
    if (!saved || typeof saved.day !== "string" || !levels.includes(saved.level)) return null;
    if (![saved.points, saved.tries, saved.accuracy, saved.solveTimeMs].every(Number.isFinite)) return null;
    return { ...saved, streak: Number.isInteger(saved.streak) && saved.streak > 0 ? saved.streak : 1 };
  } catch {
    return null;
  }
}

function readBest(key: string) {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? null : Number(stored);
  } catch {
    return null;
  }
}

type Props = {
  date: string;
  level: Level;
  tune: Tune;
  savedScore: SavedScore | null;
};

export default function Practice({ date, level, tune, savedScore }: Props) {
  const piano = useRef<PianoHandle>(null);
  const [streak] = useState(() => {
    const previous = savedScore ?? readScore();
    if (!previous) return 1;
    if (previous.day === date) return previous.streak;
    const days = (Date.parse(date) - Date.parse(previous.day)) / 86_400_000;
    return days === 1 ? previous.streak + 1 : 1;
  });
  const notes = useMemo(() => level === "Hard" ? tune.notes : tune.notes.slice(0, 8), [level, tune]);
  const melody = { notes, bpm: tune.bpm };
  const [progress, setProgress] = useState<Progress>({ presses: [], tries: 0, wrongNotes: 0 });
  const [playing, setPlaying] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [replayAt, setReplayAt] = useState(0);
  const [now, setNow] = useState(0);
  const { presses, tries } = progress;
  const solved = presses.length === notes.length;
  const end = solved ? presses[presses.length - 1].time : now;
  const elapsed = startedAt === null ? 0 : end - startedAt;
  const remaining = Math.max(0, (replayAt - now) / 1000);
  const wait = Math.ceil(remaining);
  const listenDisabled = (playing && level === "Hard") || wait > 0;
  const { score, accuracy } = grade(level, melody, progress, elapsed);
  const result = savedScore ?? (solved ? { points: score, tries, accuracy, solveTimeMs: elapsed } : null);
  const bestKey = `melodle:v2:${date}:${level}`;

  useEffect(() => {
    if (startedAt === null || solved) return;
    const timer = window.setInterval(() => setNow(performance.now()), 200);
    return () => window.clearInterval(timer);
  }, [startedAt, solved]);

  useEffect(() => {
    if (!solved) return;
    try {
      localStorage.setItem("score", JSON.stringify({
        day: date,
        streak,
        level,
        points: score,
        tries,
        accuracy,
        solveTimeMs: Math.round(elapsed),
      }));
      if (score > (readBest(bestKey) ?? -1)) localStorage.setItem(bestKey, String(score));
    } catch {
      // The result is still available when the browser blocks storage.
    }
  }, [accuracy, bestKey, date, elapsed, level, score, solved, streak, tries]);

  const recordNote = useCallback((note: Note) => {
    if (playing || startedAt === null || solved) return;
    const press = { note, time: performance.now() };
    setProgress((current) => recordPress(current, press, notes));
  }, [notes, playing, solved, startedAt]);

  function listen() {
    if (listenDisabled || !piano.current) return;
    if (playing) {
      piano.current.stopMelody();
      setPlaying(false);
      setActiveIndex(null);
      return;
    }
    setPlaying(true);
    piano.current.playMelody(melody, () => {
      const time = performance.now();
      setStartedAt((start) => start ?? time);
      setNow(time);
      if (level === "Hard") setReplayAt(time + hardReplaySeconds * 1000);
      setPlaying(false);
      setActiveIndex(null);
    }, setActiveIndex);
  }

  return (
    <section aria-label="Daily melody">
      <div className="instrument">
        <div className="grille" aria-hidden="true"><span /></div>
        {result ? (
          <div className="result" role="status">
            <h2>{tune.title}</h2>
            <strong>{result.points.toLocaleString("en-US")} points</strong>
            <ScoreCurve score={result.points} />
            <dl>
              <div><dt>Tries</dt><dd>{result.tries}</dd></div>
              <div><dt>Timing accuracy</dt><dd>{result.accuracy}%</dd></div>
              <div><dt>Solve time</dt><dd>{(result.solveTimeMs / 1000).toFixed(1)}s</dd></div>
            </dl>
            <p>{streak}-day streak</p>
          </div>
        ) : (
          <>
            <div className="controls">
              <button
                className="listen"
                disabled={listenDisabled}
                style={wait ? { backgroundSize: `${100 * (1 - remaining / hardReplaySeconds)}% 100%` } : undefined}
                onClick={listen}
              >
                {playing && level === "Hard" ? (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                    <path d="M3 10v4m6-10v16m6-13v10m6-7v4" />
                  </svg>
                ) : playing ? (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="4" y="4" width="16" height="16" rx="2" />
                  </svg>
                ) : (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 4.4a2 2 0 0 1 3-1.7l13 7.6a2 2 0 0 1 0 3.4L9 21.3a2 2 0 0 1-3-1.7z" />
                  </svg>
                )}
                {playing ? (level === "Hard" ? "Playing" : "Stop") : wait ? `Replay ${wait}s` : startedAt === null ? "Listen" : "Replay"}
              </button>
            </div>
            <div className="keyboard">
              <Piano ref={piano} showHints={level === "Easy" || !playing} onNotePlayed={recordNote} />
            </div>
            {level === "Easy" && (
              <div className="sheet">
                <SheetMusic notes={notes} activeIndex={activeIndex} correctCount={playing ? 0 : presses.length} />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
