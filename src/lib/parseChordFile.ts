import { isChordLine, extractChordPositions } from "./chordUtils";
import { ChordFileElement, SectionMarker, SongMetadata } from "./types";

const SECTION_REGEX =
  /^\[(Verse|Chorus|Bridge|Intro|Outro|Solo|Interlude|Fade[- ]?Out)\s*(\d*)\]$/i;

const STANDARD_SECTIONS = new Set(["verse", "chorus", "bridge"]);

function parseSectionMarker(line: string): SectionMarker | null {
  const match = line.trim().match(SECTION_REGEX);
  if (!match) return null;
  const type = match[1].toLowerCase().replace(/[- ]/g, "");
  const num = match[2];
  const label = num ? `${match[1]} ${num}` : match[1];
  return { type, label };
}

function parseMetadata(line: string): SongMetadata {
  const meta: SongMetadata = {};
  const keyMatch = line.match(/Key:\s*([A-G][#b]?(?:m)?)/i);
  if (keyMatch) meta.key = keyMatch[1];
  const capoMatch = line.match(/Capo:\s*([^\s]+(?:\s+[^\s]+)?)/i);
  if (capoMatch) meta.capo = capoMatch[1].replace(/No\s*capo/i, "0");
  const tuningMatch = line.match(/Tuning:\s*([A-G](?:\s+[A-G])*)/i);
  if (tuningMatch) meta.tuning = tuningMatch[1];
  return meta;
}

function isMetadataLine(line: string): boolean {
  const trimmed = line.trim();
  return /(?:Key|Capo|Tuning)\s*:/i.test(trimmed);
}

export function parseChordFile(input: string): {
  metadata: SongMetadata;
  elements: ChordFileElement[];
} {
  const lines = input.split("\n");
  const metadata: SongMetadata = {};
  const elements: ChordFileElement[] = [];
  let i = 0;

  // Extract metadata from top lines
  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }
    if (isMetadataLine(trimmed)) {
      Object.assign(metadata, parseMetadata(trimmed));
      i++;
    } else {
      break;
    }
  }

  // Parse remaining lines
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      elements.push({ kind: "emptyLine" });
      i++;
      continue;
    }

    const section = parseSectionMarker(trimmed);
    if (section) {
      elements.push({ kind: "section", marker: section });
      i++;
      continue;
    }

    if (isChordLine(trimmed)) {
      const chords = extractChordPositions(line);
      const nextIdx = i + 1;
      if (nextIdx < lines.length) {
        const nextTrimmed = lines[nextIdx].trim();
        if (
          nextTrimmed &&
          !isChordLine(nextTrimmed) &&
          !parseSectionMarker(nextTrimmed)
        ) {
          elements.push({
            kind: "chordLyricPair",
            pair: {
              chords,
              lyricText: nextTrimmed,
              lyricRaw: lines[nextIdx],
            },
          });
          i += 2;
          continue;
        }
      }
      elements.push({ kind: "chordOnlyLine", chords });
      i++;
      continue;
    }

    // Standalone lyric line (no chords above)
    elements.push({
      kind: "chordLyricPair",
      pair: { chords: [], lyricText: trimmed, lyricRaw: line },
    });
    i++;
  }

  return { metadata, elements };
}

export function sectionToDirective(
  marker: SectionMarker,
  start: boolean
): string {
  if (STANDARD_SECTIONS.has(marker.type)) {
    const tag = start ? `start_of_${marker.type}` : `end_of_${marker.type}`;
    if (start && marker.label) {
      return `{${tag}: label="${marker.label}"}`;
    }
    return `{${tag}}`;
  }
  // Non-standard sections use {comment:}
  if (start) {
    return `{comment: ${marker.label}}`;
  }
  return ""; // no end directive for comment-style sections
}
