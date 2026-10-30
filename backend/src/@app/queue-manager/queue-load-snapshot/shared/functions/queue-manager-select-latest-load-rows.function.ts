/** The `count` rows with the latest `bucketEnd`, newest first, whatever the input order. */
export const queueManagerSelectLatestLoadRows = <T extends { bucketEnd: string }>(
  rows: readonly T[],
  count: number,
): T[] =>
  [...rows].sort((a, b) => Date.parse(b.bucketEnd) - Date.parse(a.bucketEnd)).slice(0, count);
