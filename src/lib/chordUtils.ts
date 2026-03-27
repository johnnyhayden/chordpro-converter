import { PositionedChord } from "./types";

const CHORD_REGEX =
  /^[A-G][#b]?(m(aj|in)?|dim|aug|sus[24]?|add)?[2-79]?M?(\/[A-G][#b]?)?$/;

export function isChordToken(token: string): boolean {
  return CHORD_REGEX.test(token);
}

export function isChordLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  const tokens = trimmed.split(/\s+/);
  return tokens.every(isChordToken);
}

export function extractChordPositions(line: string): PositionedChord[] {
  const result: PositionedChord[] = [];
  let i = 0;
  while (i < line.length) {
    if (/\s/.test(line[i])) {
      i++;
      continue;
    }
    const start = i;
    while (i < line.length && !/\s/.test(line[i])) i++;
    result.push({ chord: line.substring(start, i), column: start });
  }
  return result;
}
