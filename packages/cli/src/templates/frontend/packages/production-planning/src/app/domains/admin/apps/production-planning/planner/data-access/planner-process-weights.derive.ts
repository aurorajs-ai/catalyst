/** Event row as returned by `getPositionEventWeightsQuery`. */
export interface PositionEventWeightRow {
  processId: string;
  totalWeight: number | null;
  // null when the process was deleted: the YAML declares `processId` with `avoidConstraint`, so
  // the database does not stop a process in use from being deleted
  process: { name: string } | null;
}

export interface ProcessWeight {
  /** null on the single row that groups the events of deleted processes. */
  processId: string | null;
  /** null on the single row that groups the events of deleted processes. */
  name: string | null;
  /** Summed weight of the position's events for this process, in grams. */
  weightGrams: number;
}

/**
 * Groups the events of ONE position by process and sums their weight (grams). Processes whose
 * sum is not above zero are dropped. Rows are ordered by process name: the process schema has no
 * order field, and the name is the only stable, user-meaningful key. The events of deleted
 * processes share one row with no id and no name, placed last.
 */
export function aggregateWeightByProcess(rows: readonly PositionEventWeightRow[]): ProcessWeight[] {
  const byProcess = new Map<string | null, ProcessWeight>();

  for (const row of rows) {
    const processId = row.process ? row.processId : null;
    const current = byProcess.get(processId);
    if (current) {
      current.weightGrams += row.totalWeight ?? 0;
    } else {
      byProcess.set(processId, {
        processId,
        name: row.process?.name ?? null,
        weightGrams: row.totalWeight ?? 0,
      });
    }
  }

  return [...byProcess.values()]
    .filter((entry) => entry.weightGrams > 0)
    .sort((a, b) => {
      if (a.name === null) return 1;
      if (b.name === null) return -1;
      return a.name.localeCompare(b.name);
    });
}
