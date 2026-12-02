/** Readiness = total confidence ÷ (5 × items). Unrated items count as 0. Safe to use on server and client. */
export function readinessPct(values: (number | null)[]): number {
  if (!values.length) return 0;
  return Math.round((values.reduce<number>((s, v) => s + (v ?? 0), 0) / (5 * values.length)) * 100);
}
