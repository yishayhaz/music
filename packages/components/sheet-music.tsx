"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Accidental, Beam, Dot, Formatter, Renderer, Stave, StaveNote, Tuplet, Voice } from "vexflow/bravura";
import type { Melody } from "./piano";

type SheetProps = {
  notes: Melody["notes"];
  activeIndex: number | null;
  correctCount: number;
};

const durations: Record<number, string> = {
  0.25: "16", 0.5: "8", 0.75: "8d", 1: "q", 1.5: "qd", 2: "h", 3: "hd", 4: "w",
};

function drawLine(stave: Stave, notes: Melody["notes"]) {
  const context = stave.checkContext();
  stave.addClef("treble").draw();

  // Three thirds form a triplet. A lone third uses a dotted beat subdivision.
  const compound = notes.filter(([, beats]) => beats === 1 / 3).length === 1;
  const symbols = notes.map(([pitch, beats]) => {
    const key = pitch.slice(0, -1).toLowerCase().replace("s", "#");
    const duration = compound ? durations[beats * 1.5] : beats === 1 / 3 ? "8" : durations[beats];
    const symbol = new StaveNote({ keys: [`${key}/${pitch.slice(-1)}`], duration, auto_stem: true });
    if (duration.endsWith("d")) Dot.buildAndAttach([symbol]);
    return symbol;
  });

  const tuplets: Tuplet[] = [];
  for (let i = 0; i < notes.length - 2; i++) {
    if (notes[i][1] === 1 / 3 && !compound) {
      tuplets.push(new Tuplet(symbols.slice(i, i + 3)));
      i += 2;
    }
  }

  const voice = new Voice().setStrict(false).addTickables(symbols);
  Accidental.applyAccidentals([voice], "C");
  const beams = Beam.generateBeams(symbols);
  new Formatter().joinVoices([voice]).formatToStave([voice], stave);
  voice.draw(context, stave);
  beams.forEach((beam) => beam.setContext(context).draw());
  tuplets.forEach((tuplet) => tuplet.setContext(context).draw());

  symbols.forEach((symbol, i) => {
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", String(symbol.getNoteHeadBeginX() + 6));
    label.setAttribute("y", String(stave.getYForLine(4) + 40));
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("stroke", "none");
    label.setAttribute("class", "font-sans text-sm font-medium");
    label.textContent = notes[i][0].replace("s", "♯");
    symbol.getSVGElement()?.appendChild(label);
  });
}

export default function SheetMusic({ notes, activeIndex, correctCount }: SheetProps) {
  const container = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < 500));
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const element = container.current!;
    const rows = compact && notes.length > 8 ? 2 : 1;
    const perRow = Math.ceil(notes.length / rows);
    const width = Math.max(compact ? 360 : 608, 64 + 40 * perRow);
    const renderer = new Renderer(element, Renderer.Backends.SVG);
    renderer.resize(width, 136 * rows);
    for (let row = 0; row < rows; row++) {
      const stave = new Stave(6, 136 * row, width - 12).setContext(renderer.getContext());
      drawLine(stave, notes.slice(row * perRow, (row + 1) * perRow));
    }
    return () => element.replaceChildren();
  }, [notes, compact]);

  useLayoutEffect(() => {
    container.current?.querySelectorAll(".vf-stavenote").forEach((group, index) => {
      group.classList.toggle("fill-blue-600", index === activeIndex);
      group.classList.toggle("stroke-blue-600", index === activeIndex);
      group.classList.toggle("fill-emerald-600", index < correctCount);
      group.classList.toggle("stroke-emerald-600", index < correctCount);
    });
  }, [notes, compact, activeIndex, correctCount]);

  return (
    <div
      ref={container}
      role="img"
      aria-label={`Treble clef: ${notes.map(([pitch]) => pitch.replace("s", " sharp ")).join(", ")}`}
      className="w-full [&_svg]:h-auto [&_svg]:w-full"
    />
  );
}
