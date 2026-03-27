export interface TimestampedLine {
  timestamp: string | null;
  text: string;
}

export interface PositionedChord {
  chord: string;
  column: number;
}

export interface ChordLyricPair {
  chords: PositionedChord[];
  lyricText: string;
  lyricRaw: string;
}

export interface SectionMarker {
  type: string;
  label: string;
}

export interface SongMetadata {
  key?: string;
  capo?: string;
  tuning?: string;
}

export type ChordFileElement =
  | { kind: "section"; marker: SectionMarker }
  | { kind: "chordLyricPair"; pair: ChordLyricPair }
  | { kind: "chordOnlyLine"; chords: PositionedChord[] }
  | { kind: "emptyLine" };
