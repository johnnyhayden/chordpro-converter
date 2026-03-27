import {
  parseTimestampedLyrics,
  getLyricLines,
  LyricsFileLine,
} from "./parseTimestampedLyrics";
import { parseChordFile } from "./parseChordFile";
import { matchLines } from "./fuzzyMatch";
import { PositionedChord, ChordFileElement } from "./types";

interface WordPos {
  word: string;
  startCol: number;
}

function splitPreservingPositions(text: string): WordPos[] {
  const result: WordPos[] = [];
  let i = 0;
  while (i < text.length) {
    if (/\s/.test(text[i])) {
      i++;
      continue;
    }
    const start = i;
    while (i < text.length && !/\s/.test(text[i])) i++;
    result.push({ word: text.substring(start, i), startCol: start });
  }
  return result;
}

function findWordIndexAtColumn(words: WordPos[], column: number): number {
  // Find the word whose startCol is closest to (and <= ) column
  for (let i = words.length - 1; i >= 0; i--) {
    if (words[i].startCol <= column) return i;
  }
  return 0;
}

export function insertChordsIntoLyric(
  targetText: string,
  chords: PositionedChord[],
  sourceRaw: string
): string {
  if (chords.length === 0) return targetText;

  const sourceWords = splitPreservingPositions(sourceRaw);
  const targetWords = splitPreservingPositions(targetText);

  if (targetWords.length === 0) {
    // No lyric words, just output chords
    return chords.map((c) => `[${c.chord}]`).join(" ");
  }

  // Build insertion list: { charIndex in targetText, chordString }
  const insertions: { charIdx: number; chordStr: string }[] = [];

  const sortedChords = [...chords].sort((a, b) => a.column - b.column);

  for (const { chord, column } of sortedChords) {
    let targetCharIdx: number;

    if (sourceWords.length === 0) {
      // No source words to map from; place at start
      targetCharIdx = 0;
    } else {
      const sourceWordIdx = findWordIndexAtColumn(sourceWords, column);
      const cappedIdx = Math.min(sourceWordIdx, targetWords.length - 1);
      targetCharIdx = targetWords[cappedIdx].startCol;
    }

    insertions.push({ charIdx: targetCharIdx, chordStr: `[${chord}]` });
  }

  // Insert right-to-left to preserve indices
  let result = targetText;
  for (let i = insertions.length - 1; i >= 0; i--) {
    const { charIdx, chordStr } = insertions[i];
    result = result.slice(0, charIdx) + chordStr + result.slice(charIdx);
  }

  return result;
}

export interface UnmatchedChordLine {
  chords: string[];
  lyricText: string;
}

export interface MergeResult {
  output: string;
  unmatched: UnmatchedChordLine[];
}

export function mergeChordPro(
  timestampedInput: string,
  chordFileInput: string
): MergeResult {
  const parsedLines = parseTimestampedLyrics(timestampedInput);
  const lyricLines = getLyricLines(parsedLines);
  const { elements } = parseChordFile(chordFileInput);

  // Collect chord-lyric pairs and chord-only lines from chord file
  const chordPairs = elements
    .filter(
      (el): el is Extract<ChordFileElement, { kind: "chordLyricPair" }> =>
        el.kind === "chordLyricPair"
    )
    .map((el) => el.pair);

  const chordOnlyLines = elements
    .filter(
      (el): el is Extract<ChordFileElement, { kind: "chordOnlyLine" }> =>
        el.kind === "chordOnlyLine"
    );

  // Match chord-file lyric lines to timestamped lyric lines
  const matchMap = matchLines(lyricLines, chordPairs);

  // Build reverse map: timestampedIndex -> chordPairIndex
  const reverseMap = new Map<number, number>();
  for (const [cIdx, tIdx] of matchMap.entries()) {
    reverseMap.set(tIdx, cIdx);
  }

  // Track which chord pairs were matched
  const matchedPairs = new Set(matchMap.keys());
  const unmatched: UnmatchedChordLine[] = [];
  for (let i = 0; i < chordPairs.length; i++) {
    if (!matchedPairs.has(i) && chordPairs[i].chords.length > 0) {
      unmatched.push({
        chords: chordPairs[i].chords.map((c) => c.chord),
        lyricText: chordPairs[i].lyricText,
      });
    }
  }

  // Walk the timestamped lyrics file structure and augment with chords.
  // Insert instrumental chord-only lines before the first lyric line.
  const output: string[] = [];
  let lyricIdx = 0;
  let instrumentalInserted = false;

  // Insert chord-only lines (instrumental) at the top
  if (chordOnlyLines.length > 0 && !instrumentalInserted) {
    // Determine where chord-only lines appear relative to first matched lyric.
    // For now, group them and insert before the first lyric line.
    // We'll refine positioning by walking chord file elements.
  }

  // Better approach: walk chord file elements to figure out where
  // instrumental lines sit relative to matched lyrics, then interleave.

  // Build a sequence of "output events" from the chord file:
  // each matched pair gets a position marker, chord-only lines get inserted between.
  interface InstrumentalBlock {
    lines: string[];
    beforeLyricIdx: number; // insert before this timestamped lyric index
  }

  const instrumentalBlocks: InstrumentalBlock[] = [];
  let currentBlock: string[] = [];
  let nextLyricIdx = 0; // the next timestamped lyric index we expect
  let pairCounter = 0;

  for (const element of elements) {
    if (element.kind === "chordOnlyLine") {
      currentBlock.push(
        element.chords.map((c) => `[${c.chord}]`).join(" ")
      );
    } else if (element.kind === "chordLyricPair") {
      const matchedTIdx = matchMap.get(pairCounter);
      if (matchedTIdx !== undefined && currentBlock.length > 0) {
        instrumentalBlocks.push({
          lines: [...currentBlock],
          beforeLyricIdx: matchedTIdx,
        });
        currentBlock = [];
      } else if (matchedTIdx === undefined) {
        // Unmatched pair — don't reset the block
      }
      if (matchedTIdx !== undefined) {
        nextLyricIdx = matchedTIdx + 1;
        currentBlock = [];
      }
      pairCounter++;
    } else if (element.kind === "emptyLine" || element.kind === "section") {
      // skip — structure comes from timestamped file
    }
  }
  // Trailing instrumental block goes after the last lyric
  if (currentBlock.length > 0) {
    instrumentalBlocks.push({
      lines: [...currentBlock],
      beforeLyricIdx: lyricLines.length, // after all lyrics
    });
  }

  // Now walk the timestamped file, inserting instrumental blocks and chords.
  // The first blank line after a chord-only line was last output gets a
  // backtick instead of being empty, so the app renders it.
  lyricIdx = 0;
  let lastOutputWasChordOnly = false;

  for (const fileLine of parsedLines) {
    if (fileLine.kind === "lyric") {
      // Check if any instrumental blocks should be inserted before this lyric
      for (const block of instrumentalBlocks) {
        if (block.beforeLyricIdx === lyricIdx) {
          for (const instrLine of block.lines) {
            output.push(instrLine);
          }
          lastOutputWasChordOnly = true;
        }
      }

      const tLine = fileLine.line;
      const cIdx = reverseMap.get(lyricIdx);
      if (cIdx !== undefined) {
        const pair = chordPairs[cIdx];
        const merged = insertChordsIntoLyric(
          tLine.text,
          pair.chords,
          pair.lyricRaw
        );
        const prefix = tLine.timestamp ?? "";
        output.push(prefix + merged);
      } else {
        const prefix = tLine.timestamp ?? "";
        output.push(prefix + tLine.text);
      }
      lyricIdx++;
    } else {
      // blank line — preserve it, then add a backtick line after it
      // if this is the first blank since a chord-only block
      output.push("");
      if (lastOutputWasChordOnly) {
        output.push("`");
        lastOutputWasChordOnly = false;
      }
    }
  }

  // Any trailing instrumental blocks after all lyrics
  for (const block of instrumentalBlocks) {
    if (block.beforeLyricIdx === lyricLines.length) {
      for (const instrLine of block.lines) {
        output.push(instrLine);
      }
    }
  }

  return { output: output.join("\n"), unmatched };
}
