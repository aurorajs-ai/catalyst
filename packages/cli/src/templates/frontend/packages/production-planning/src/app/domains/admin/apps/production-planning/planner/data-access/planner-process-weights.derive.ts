/** Event row as returned by `getPositionEventWeightsQuery`. */
export interface PositionEventWeightRow {
  processId: string;
  totalWeight: number | null;
  process: { name: string };
}

export interface ProcessWeight {
  processId: string;
  name: string;
  /** Summed weight of the position's events for this process, in grams. */
  weightGrams: number;
}

/**
 * Groups the events of ONE position by process and sums their weight (grams). Processes whose
 * sum is not above zero are dropped. Rows are ordered by process name: the process schema has no
 * order field, and the name is the only stable, user-meaningful key.
 */
export function aggregateWeightByProcess(rows: readonly PositionEventWeightRow[]): ProcessWeight[] {
  const byProcess = new Map<string, ProcessWeight>();

  for (const row of rows) {
    const current = byProcess.get(row.processId);
    if (current) {
      current.weightGrams += row.totalWeight ?? 0;
    } else {
      byProcess.set(row.processId, {
        processId: row.processId,
        name: row.process.name,
        weightGrams: row.totalWeight ?? 0,
      });
    }
  }

  return [...byProcess.values()]
    .filter((entry) => entry.weightGrams > 0)
    .sort((a, b) => a.name.localeCompare(b.name));
}
