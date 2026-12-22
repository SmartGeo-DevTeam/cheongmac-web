/** Align equal JSON lines using LCS; bound memory for unusually large snapshots. */
export type DiffLine = { text: string; number: number; changed: boolean };
export type DiffRow = { before?: DiffLine; after?: DiffLine };
export function alignLines(before: string[], after: string[]): DiffRow[] {
  const n = before.length, m = after.length;
  const rows: DiffRow[] = [];
  const line = (text: string, index: number, changed: boolean) => ({ text, number: index + 1, changed });
  if ((n + 1) * (m + 1) > 1_000_000) {
    // Avoid an unbounded quadratic allocation; retain all content.
    for (let i = 0; i < Math.max(n, m); i++) rows.push({ before: i < n ? line(before[i], i, true) : undefined, after: i < m ? line(after[i], i, true) : undefined });
    return rows;
  }
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = before[i] === after[j] ? 1 + dp[i+1][j+1] : Math.max(dp[i+1][j], dp[i][j+1]);
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && before[i] === after[j]) { rows.push({ before: line(before[i], i, false), after: line(after[j], j, false) }); i++; j++; continue; }
    const removed: DiffLine[] = [], added: DiffLine[] = [];
    while (i < n || j < m) {
      if (i < n && j < m && before[i] === after[j]) break;
      if (i < n && (j === m || dp[i+1][j] >= dp[i][j+1])) { removed.push(line(before[i], i, true)); i++; }
      else { added.push(line(after[j], j, true)); j++; }
    }
    for (let k = 0; k < Math.max(removed.length, added.length); k++) rows.push({ before: removed[k], after: added[k] });
  }
  return rows;
}
