"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { dailyTune, hardReplaySeconds, levels, type Level } from "./game";
import Practice, { readScore } from "./practice";

function localDate() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0, 10);
}

function subscribeToDate(update: () => void) {
  let timer: number;
  function schedule() {
    window.clearTimeout(timer);
    const midnight = new Date().setHours(24, 0, 0, 0);
    timer = window.setTimeout(schedule, midnight - Date.now());
    update();
  }
  schedule();
  window.addEventListener("focus", schedule);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("focus", schedule);
  };
}

function Instructions() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className="help" aria-label="How to play" onClick={() => dialog.current?.showModal()}>
        ?
      </button>
      <dialog ref={dialog} aria-labelledby="instructions">
        <h2 id="instructions">How to play</h2>
        <p>Choose a level and press Listen. Play the notes in order on the piano or use the letter keys.</p>
        <p>A try starts when you play the first correct note. A wrong note ends the try. Match the rhythm for a higher score.</p>
        <p>Easy shows sheet music below the piano. On Hard, wait {hardReplaySeconds} seconds between listens.</p>
        <form method="dialog"><button className="primary">Got it</button></form>
      </dialog>
    </>
  );
}

export default function Melodle() {
  const date = useSyncExternalStore(subscribeToDate, localDate, () => null);
  const [savedScore] = useState(readScore);
  const today = savedScore?.day === date ? savedScore : null;
  const [selectedLevel, setLevel] = useState<Level | null>(null);
  const level = selectedLevel ?? today?.level ?? "Medium";

  return (
    <main className="game">
      <header className="masthead">
        <h1>
          <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40">
            <path d="M4 17v8m8-16v22m8-26v20m8-12v21m8-18v8" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
          </svg>
          Melodle
        </h1>
        {date && (
          <time dateTime={date}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <rect x="3" y="5" width="18" height="16" rx="3" />
              <path d="M7 3v4m10-4v4M3 11h18" />
            </svg>
            {new Date(date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}
          </time>
        )}
        <div className="difficulty">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
            {levels.map((option, i) => (
              <rect key={option} x={1 + 5 * i} y={10 - 4 * i} width="3.5" height={5 + 4 * i}
                rx="1" fill={i <= levels.indexOf(level) ? "#ee5727" : "var(--divider)"} />
            ))}
          </svg>
          <select
            aria-label="Difficulty"
            value={level}
            onChange={(event) => setLevel(event.currentTarget.value as Level)}
          >
            {levels.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
        <Instructions />
      </header>
      {date ? (
        <Practice
          key={`${date}:${level}`}
          date={date}
          tune={dailyTune(date)}
          level={level}
          savedScore={today?.level === level ? today : null}
        />
      ) : <p role="status">Loading today’s melody…</p>}
    </main>
  );
}
