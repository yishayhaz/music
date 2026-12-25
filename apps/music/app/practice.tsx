"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import Piano, { type Melody, type Note, type PianoHandle } from "@music/components/piano";
import { matchingPrefix } from "./matching-prefix";

const SheetMusic = dynamic(() => import("@music/components/sheet-music"), {
  ssr: false,
  loading: () => <div className="h-[136px]" />,
});

export default function Practice({ melody }: { melody: Melody & { title: string } }) {
  const piano = useRef<PianoHandle>(null);
  const [playing, setPlaying] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [showHints, setShowHints] = useState(true);
  const [recentNotes, setRecentNotes] = useState<Note[]>([]);
  const correctCount = matchingPrefix(melody.notes, recentNotes);
  const matched = correctCount === melody.notes.length;

  const recordNote = useCallback((note: Note) => {
    setRecentNotes((previous) => [...previous, note].slice(-melody.notes.length));
  }, [melody.notes.length]);

  function finishPlayback() {
    setPlaying(false);
    setActiveIndex(null);
  }

  function togglePlayback() {
    if (playing) {
      piano.current?.stopMelody();
      finishPlayback();
      return;
    }
    setPlaying(true);
    piano.current?.playMelody(melody, finishPlayback, setActiveIndex);
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-white p-4 text-neutral-900">
      <Piano ref={piano} showHints={showHints} onNotePlayed={recordNote} />
      <section aria-label="Melody" className="w-full max-w-[38rem]">
        <div className="mb-3 flex min-h-[136px] items-center">
          {showHints ? (
            <SheetMusic
              notes={melody.notes}
              activeIndex={activeIndex}
              correctCount={playing ? 0 : correctCount}
            />
          ) : (
            <p className="w-full text-center text-sm text-neutral-500">Sheet music hidden</p>
          )}
        </div>
        <div className="flex items-center gap-2">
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
            aria-label="Piano hints and sheet music"
            aria-pressed={showHints}
            title={showHints ? "Hide hints and sheet music" : "Show hints and sheet music"}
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
        </div>
      </section>
      <Link href="/storm" className="text-sm font-semibold hover:underline">
        Play Storm · 3 minutes →
      </Link>
    </main>
  );
}
