import { TimestampedLine } from "./types";

const TIMESTAMP_REGEX = /^\[(\d{2}:\d{2}\.\d{2})\](.*)/;

export interface ParsedLyricsLine {
  kind: "lyric";
  line: TimestampedLine;
}

export interface BlankLine {
  kind: "blank";
}

export type LyricsFileLine = ParsedLyricsLine | BlankLine;

export function parseTimestampedLyrics(input: string): LyricsFileLine[] {
  const lines = input.split("\n");
  const result: LyricsFileLine[] = [];

  for (const line of lines) {
    if (!line.trim()) {
      result.push({ kind: "blank" });
      continue;
    }
    const match = line.match(TIMESTAMP_REGEX);
    if (match) {
      result.push({
        kind: "lyric",
        line: { timestamp: `[${match[1]}]`, text: match[2].trim() },
      });
    } else {
      result.push({
        kind: "lyric",
        line: { timestamp: null, text: line.trim() },
      });
    }
  }

  return result;
}

/** Extract just the lyric lines (no blanks) for matching purposes */
export function getLyricLines(parsed: LyricsFileLine[]): TimestampedLine[] {
  return parsed
    .filter((l): l is ParsedLyricsLine => l.kind === "lyric")
    .map((l) => l.line);
}
