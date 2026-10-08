/**
 * Fixed process ids from the `production-planning` seed (task group 7 seeds the matching
 * `ProductionPlanningProcess` rows with these exact ids). Ported verbatim from legacy
 * `aurora/backend/src/@app/production-planning/shared/process.ts` — constants without logic,
 * exempt from TDD (design decision D5).
 */

// identify the process for determining the initial weight
export const INITIAL_WEIGHING_PROCESS_ID = '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be';
// identify the process for determining the primary conditioning
export const PRIMARY_CONDITIONING_PROCESS_ID = 'ef8745d8-c9af-4983-8656-6a4ad4e7fb97';
// list of processes that cannot be executed unless a preceding process exists; these are processes that require an initial weight
export const PROCESSES_REQUIRING_PRECEDING_PROCESS = [PRIMARY_CONDITIONING_PROCESS_ID];

export const PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS = [
  INITIAL_WEIGHING_PROCESS_ID, // pesada inicial
  '97833e74-f839-47c4-9875-1e07563ed594', // montaje
  'e564eaaf-8da5-4026-9eb9-d8b6c0b4b772', // limpieza
];

/**
 * Accumulator column fed by a finished event, per process; any other process feeds no weight bucket.
 *
 * @rule BR-PROD-POSITION-001
 */
export const WEIGHT_BUCKET_BY_PROCESS: Record<string, 'totalWeight' | 'totalProcessedWeight'> = {
  [INITIAL_WEIGHING_PROCESS_ID]: 'totalWeight',
  [PRIMARY_CONDITIONING_PROCESS_ID]: 'totalProcessedWeight',
};
