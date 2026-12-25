import type { Melody, Note } from "@music/components/piano";

export function matchingPrefix(notes: Melody["notes"], recent: Note[]) {
  // Keep the longest ending that could be the start of a new attempt.
  for (let start = 0; start < recent.length; start++) {
    if (recent.slice(start).every((pitch, i) => pitch === notes[i][0])) {
      return recent.length - start;
    }
  }
  return 0;
}
