"use client";

import { useState, useMemo } from "react";
import TextAreaPanel from "./TextAreaPanel";
import OutputPanel from "./OutputPanel";
import { mergeChordPro, UnmatchedChordLine } from "../lib/mergeChordPro";

export default function ConverterPage() {
  const [timestampedInput, setTimestampedInput] = useState("");
  const [chordFileInput, setChordFileInput] = useState("");

  const result = useMemo<{
    output: string;
    unmatched: UnmatchedChordLine[];
    error?: string;
  }>(() => {
    if (!timestampedInput.trim() || !chordFileInput.trim())
      return { output: "", unmatched: [] };
    try {
      return mergeChordPro(timestampedInput, chordFileInput);
    } catch (e) {
      return {
        output: "",
        unmatched: [],
        error: e instanceof Error ? e.message : "Unknown error",
      };
    }
  }, [timestampedInput, chordFileInput]);

  return (
    <div className="h-screen flex flex-col bg-gray-950 text-gray-100">
      <header className="px-6 py-4 border-b border-gray-800">
        <h1 className="text-xl font-bold">ChordPro Converter</h1>
        <p className="text-sm text-gray-400">
          Paste timestamped lyrics + chord/lyrics file to generate ChordPro
          format
        </p>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4 p-4">
        {/* Left column: two input textareas stacked */}
        <div className="flex flex-col gap-4 min-h-0">
          <TextAreaPanel
            label="Timestamped Lyrics"
            placeholder={`[00:20.00]If you wake up and don't wanna smile\n[00:24.08]If it takes just a little while\n...`}
            value={timestampedInput}
            onChange={setTimestampedInput}
          />
          <TextAreaPanel
            label="Chord / Lyrics File"
            placeholder={`E       D           Asus2\n If you wake up and don't want to smile\n      D            Asus2\nIf it takes just a little while\n...`}
            value={chordFileInput}
            onChange={setChordFileInput}
          />
        </div>

        {/* Right column: output + warnings */}
        <div className="flex flex-col min-h-0 gap-3">
          {result.error && (
            <div className="px-3 py-2 bg-red-900/50 border border-red-700 rounded-lg text-sm text-red-300">
              Error: {result.error}
            </div>
          )}

          {result.unmatched.length > 0 && (
            <div className="px-3 py-2 bg-amber-900/40 border border-amber-700 rounded-lg text-sm shrink-0 max-h-48 overflow-y-auto">
              <p className="font-semibold text-amber-300 mb-1">
                {result.unmatched.length} chord line{result.unmatched.length > 1 ? "s" : ""} could not be matched to timestamped lyrics:
              </p>
              <ul className="space-y-1 text-amber-200/80 font-mono text-xs">
                {result.unmatched.map((u, i) => (
                  <li key={i} className="pl-2 border-l-2 border-amber-600">
                    <span className="text-amber-400">[{u.chords.join("] [")}]</span>{" "}
                    &mdash; &ldquo;{u.lyricText}&rdquo;
                  </li>
                ))}
              </ul>
            </div>
          )}

          <OutputPanel label="ChordPro Output" value={result.output} />
        </div>
      </div>
    </div>
  );
}
