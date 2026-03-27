import { TimestampedLine, ChordLyricPair } from "./types";

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  return dp[m][n];
}

export function similarity(a: string, b: string): number {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na && !nb) return 1.0;
  if (!na || !nb) return 0.0;
  const dist = levenshteinDistance(na, nb);
  const maxLen = Math.max(na.length, nb.length);
  return 1.0 - dist / maxLen;
}

const SIMILARITY_THRESHOLD = 0.45;
const LOOKAHEAD = 5;

export function matchLines(
  timestamped: TimestampedLine[],
  pairs: ChordLyricPair[]
): Map<number, number> {
  const result = new Map<number, number>();
  let tIdx = 0;

  for (let cIdx = 0; cIdx < pairs.length; cIdx++) {
    let bestScore = 0;
    let bestTIdx = -1;

    const searchEnd = Math.min(tIdx + LOOKAHEAD, timestamped.length);
    for (let look = tIdx; look < searchEnd; look++) {
      const score = similarity(pairs[cIdx].lyricText, timestamped[look].text);
      if (score > bestScore) {
        bestScore = score;
        bestTIdx = look;
      }
    }

    if (bestScore >= SIMILARITY_THRESHOLD && bestTIdx >= 0) {
      result.set(cIdx, bestTIdx);
      tIdx = bestTIdx + 1;
    }
  }

  return result;
}
