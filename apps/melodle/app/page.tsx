import { io } from "next/cache";
import { Suspense } from "react";
import type { Melody } from "@music/components/piano";
import melodies from "@/public/melodies.json";
import Practice from "./practice";

async function RandomMelody() {
  await io();
  const index = Math.floor(Math.random() * melodies.length);
  const { title, bpm, notes } = melodies[index];
  return <Practice key={title} melody={{ title, bpm, notes: notes as Melody["notes"] }} />;
}

export default function Melodle() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-white" />}>
      <RandomMelody />
    </Suspense>
  );
}
