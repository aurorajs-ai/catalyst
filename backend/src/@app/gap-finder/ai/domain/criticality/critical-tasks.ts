/**
 * In-code criticality catalog (design D4 — decided open question of PRD §4.6). Every task NOT
 * listed here is non-critical by default and subject to the hard cap. Changing criticality is a
 * code change reviewed through a PR — NOT a runtime data flag on `ai_task_config` — because
 * criticality decides whether the hard cap can be bypassed; a mis-flagged "critical" row editable
 * from an admin UI would silently defeat budget control. v1 ships with the catalog EMPTY: the sole
 * task (`peer-curation`) is non-critical — a study proceeding with uncurated peers is a
 * degradation, not a failure.
 */
export const CRITICAL_TASKS = new Set<string>([]);

export function isCriticalTask(task: string): boolean {
  return CRITICAL_TASKS.has(task);
}
