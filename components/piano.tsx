"use client";

import { type Ref, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

const keys = [
  { note: "C4", letter: "A", column: "col-start-1" },
  { note: "Cs4", letter: "W", column: "col-start-1" },
  { note: "D4", letter: "S", column: "col-start-2" },
  { note: "Ds4", letter: "E", column: "col-start-2" },
  { note: "E4", letter: "D", column: "col-start-3" },
  { note: "F4", letter: "F", column: "col-start-4" },
  { note: "Fs4", letter: "T", column: "col-start-4" },
  { note: "G4", letter: "G", column: "col-start-5" },
  { note: "Gs4", letter: "Y", column: "col-start-5" },
  { note: "A4", letter: "H", column: "col-start-6" },
  { note: "As4", letter: "U", column: "col-start-6" },
  { note: "B4", letter: "J", column: "col-start-7" },
  { note: "C5", letter: "K", column: "col-start-8" },
] as const;

export type Note = (typeof keys)[number]["note"];
type InputSource = "keyboard" | "piano";

export type Melody = {
  bpm: number;
  notes: [note: Note, beats: number][];
};

export type PianoHandle = {
  playMelody(melody: Melody, onEnd?: () => void, onStep?: (index: number) => void): void;
  stopMelody(): void;
};

function createSampler() {
  const context = new AudioContext();
  const samples = new Map(
    keys.map(({ note }) => {
      const sample = fetch(`/audio/piano/${note}.mp3`)
        .then((response) => response.arrayBuffer())
        .then((data) => context.decodeAudioData(data))
        .catch((error) => {
          if (context.state !== "closed") console.error(`Cannot load ${note}`, error);
        });
      return [note, sample];
    }),
  );

  function schedule(buffer: AudioBuffer, start: number, duration: number) {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.connect(gain).connect(context.destination);
    gain.gain.setValueAtTime(1, start + duration * 2 / 3);
    gain.gain.linearRampToValueAtTime(0, start + duration);
    source.start(start);
    source.stop(start + duration);
    return source;
  }

  function play(note: Note) {
    void context.resume();
    void samples.get(note)?.then((buffer) => {
      if (!buffer || context.state === "closed") return;
      schedule(buffer, context.currentTime, 1.5);
    });
  }

  let cancelPlayback: (() => void) | undefined;

  async function playMelody(
    { bpm, notes }: Melody,
    highlight: (note: Note | null) => void,
    onEnd?: () => void,
    onStep?: (index: number) => void,
  ) {
    cancelPlayback?.();
    highlight(null);
    const sources: AudioBufferSourceNode[] = [];
    const timers: number[] = [];
    const cancel = () => {
      sources.forEach((source) => source.stop());
      timers.forEach((timer) => window.clearTimeout(timer));
    };
    cancelPlayback = cancel;

    const [, buffers] = await Promise.all([
      context.resume(),
      Promise.all(notes.map(([note]) => samples.get(note))),
    ]);
    if (cancelPlayback !== cancel || context.state === "closed") return;

    // Schedule audio on the audio clock so UI timers cannot change the rhythm.
    const start = context.currentTime;
    let offset = 0;
    notes.forEach(([note, beats], index) => {
      const duration = (beats * 60) / bpm;
      const buffer = buffers[index];
      if (buffer) sources.push(schedule(buffer, start + offset, duration));
      timers.push(window.setTimeout(() => {
        highlight(note);
        onStep?.(index);
      }, offset * 1000));
      timers.push(window.setTimeout(() => highlight(null), (offset + duration * 0.8) * 1000));
      offset += duration;
    });
    timers.push(window.setTimeout(() => {
      cancelPlayback = undefined;
      onEnd?.();
    }, offset * 1000));
  }

  function stopMelody() {
    cancelPlayback?.();
    cancelPlayback = undefined;
  }

  function close() {
    stopMelody();
    return context.close();
  }

  return { play, playMelody, stopMelody, close };
}

type PianoProps = {
  ref?: Ref<PianoHandle>;
  showHints?: boolean;
  onNotePlayed?(note: Note, source: InputSource): void;
};

export default function Piano({ ref, showHints = true, onNotePlayed }: PianoProps) {
  const sampler = useRef<ReturnType<typeof createSampler> | null>(null);
  const heldKeys = useRef(new Map<string | number, string>());
  const [pressed, setPressed] = useState<string[]>([]);
  const [melodyNote, setMelodyNote] = useState<Note | null>(null);

  useImperativeHandle(ref, () => ({
    playMelody(melody, onEnd, onStep) {
      void sampler.current?.playMelody(melody, setMelodyNote, onEnd, onStep);
    },
    stopMelody() {
      sampler.current?.stopMelody();
      setMelodyNote(null);
    },
  }), []);

  const press = useCallback((input: string | number, note: Note, source: InputSource = "piano") => {
    if (!sampler.current || heldKeys.current.has(input)) return;
    sampler.current.play(note);
    heldKeys.current.set(input, note);
    setPressed(Array.from(heldKeys.current.values()));
    onNotePlayed?.(note, source);
  }, [onNotePlayed]);

  const release = useCallback((input: string | number) => {
    if (!heldKeys.current.delete(input)) return;
    setPressed(Array.from(heldKeys.current.values()));
  }, []);

  useEffect(() => {
    const audio = createSampler();
    sampler.current = audio;
    return () => {
      sampler.current = null;
      void audio.close();
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.matches("input, textarea, select"))) return;

      const key = keys.find(({ letter }) => event.code === `Key${letter}`);
      if (key) press(event.code, key.note, "keyboard");
    }

    function onKeyUp(event: KeyboardEvent) {
      release(event.code);
    }

    function releaseAll() {
      heldKeys.current.clear();
      setPressed([]);
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", releaseAll);
    };
  }, [press, release]);

  return (
    <div
      className="grid aspect-[1.8] max-h-[80dvh] w-full max-w-[38rem] touch-none grid-cols-8 grid-rows-1 select-none [-webkit-tap-highlight-color:transparent]"
      role="group"
      aria-label="Piano, C4 to C5"
    >
      {keys.map(({ note, letter, column }) => (
        <button
          key={note}
          type="button"
          className={[
            column,
            "group row-start-1 flex cursor-pointer items-end justify-center rounded-b-[7px] pb-[clamp(10px,2.5vw,20px)]",
            "shadow-[0_7px_1px_#0003] transition-[translate,box-shadow] duration-[60ms] ease-[ease]",
            "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#5282e5]",
            "data-[pressed=true]:translate-y-[5px] data-[pressed=true]:shadow-[0_2px_1px_#0003]",
            note.includes("s")
              ? "z-10 h-[58%] w-[76%] translate-x-1/2 self-start justify-self-end bg-[#111] text-[#bcbcbc]"
              : "border border-[#c7c7c7] bg-white text-[#737373]",
          ].join(" ")}
          aria-label={note.replace("s", " sharp ")}
          aria-keyshortcuts={letter}
          data-pressed={showHints && (melodyNote === note || pressed.includes(note))}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            press(event.pointerId, note);
          }}
          onLostPointerCapture={(event) => release(event.pointerId)}
          onClick={(event) => {
            if (event.detail !== 0) return;
            press(note, note);
            release(note);
          }}
        >
          <span className="grid aspect-square w-[clamp(22px,5vw,32px)] place-items-center rounded-full text-[length:clamp(11px,2vw,14px)] leading-[normal] font-medium [font-family:system-ui,sans-serif] group-data-[pressed=true]:bg-[#aaa] group-data-[pressed=true]:text-[#111]">
            {showHints && letter}
          </span>
        </button>
      ))}
    </div>
  );
}
