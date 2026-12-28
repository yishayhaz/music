import type { Melody, Note } from "@music/components/piano";
import melodies from "@/public/melodies.json";

export const levels = ["Easy", "Medium", "Hard"] as const;
export const hardReplaySeconds = 30;
export type Level = (typeof levels)[number];
export const startingPoints: Record<Level, number> = { Easy: 3_000, Medium: 4_000, Hard: 5_000 };
const minimumScore = 100;
const wrongNoteScale = 10;
const timingErrorScale = 50;
const extraTimeScaleMs = 45_000;
const reactionMs = 500;
const timingToleranceMs = 25;
export type Tune = Melody & { title: string };
export type Press = { note: Note; time: number };
export type Progress = { presses: Press[]; tries: number; wrongNotes: number };

const dayMs = 86_400_000;
const launch = Date.parse("2026-12-26");
const catalog = melodies.filter(({ notes }) => notes.length >= 12).map(
  (tune: (typeof melodies)[number] & { availableFrom?: string }) => ({
    ...tune,
    release: tune.availableFrom ? Date.parse(tune.availableFrom) : launch,
  }),
);

export function dailyTune(date: string): Tune {
  // Freeze the eligible set at each cycle boundary. Dated additions cannot
  // change the order of a cycle that has already started.
  const day = Date.parse(date);
  let start = launch;
  let rotation = catalog.filter((tune) => tune.release <= start);
  if (!rotation.length) throw new Error("Melodle needs a launch tune with at least 12 notes.");
  while (rotation.length < catalog.length && day >= start + rotation.length * dayMs) {
    start += rotation.length * dayMs;
    rotation = catalog.filter((tune) => tune.release <= start);
  }
  const offset = (day - start) / dayMs;
  const index = ((offset % rotation.length) + rotation.length) % rotation.length;
  const { title, notes, bpm } = rotation[index];
  return { title, bpm, notes: notes.slice(0, 24) as Melody["notes"] };
}

export function recordPress(progress: Progress, press: Press, notes: Melody["notes"]): Progress {
  const { presses, tries, wrongNotes } = progress;
  if (presses.length === notes.length) return progress;
  const next = [...presses, press];
  // A wrong note can also complete the opening of the next try.
  const start = next.findIndex((_, i) =>
    next.slice(i).every(({ note }, j) => note === notes[j][0]),
  );
  const startsTry = start > 0 || (start === 0 && presses.length === 0);
  return {
    presses: start === -1 ? [] : next.slice(start),
    tries: startsTry ? tries + 1 : tries,
    wrongNotes: start === 0 ? wrongNotes : wrongNotes + 1,
  };
}

function applyPenalty(points: number, units: number) {
  // Each additional unit costs less. Nine units exhaust the points above the minimum.
  const remaining = Math.max(0, 1 - Math.log10(1 + units));
  return minimumScore + Math.round((points - minimumScore) * remaining);
}

export function grade(level: Level, { notes, bpm }: Melody, { presses, wrongNotes }: Progress, elapsed: number) {
  const start = startingPoints[level];
  const afterTries = applyPenalty(start, wrongNotes / wrongNoteScale);
  const wrongPenalty = start - afterTries;
  if (presses.length !== notes.length) {
    return { score: afterTries, accuracy: null, wrongPenalty, timingPenalty: 0, timePenalty: 0 };
  }

  // Judge the gaps between key presses, not how long the last note is held.
  const gaps = notes.slice(0, -1).map(([, beats]) => beats * 60_000 / bpm);
  const duration = gaps.reduce((sum, gap) => sum + gap, 0);
  const error = gaps.reduce((sum, expected, i) => {
    const actual = presses[i + 1].time - presses[i].time;
    const deviation = Math.max(0, Math.abs(actual - expected) - timingToleranceMs);
    return sum + deviation / Math.max(actual, expected);
  }, 0) / gaps.length;
  const accuracy = 100 - Math.ceil(error * 100);
  const afterTiming = applyPenalty(afterTries, (100 - accuracy) / timingErrorScale);
  const timingPenalty = afterTries - afterTiming;

  // Rushing the phrase cannot cancel a late start.
  const played = presses[presses.length - 1].time - presses[0].time;
  const extraMs = Math.max(0, elapsed - Math.min(played, duration) - reactionMs);
  const score = applyPenalty(afterTiming, extraMs / extraTimeScaleMs);
  const timePenalty = afterTiming - score;
  return { score, accuracy, wrongPenalty, timingPenalty, timePenalty };
}
