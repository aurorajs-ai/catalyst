/**
 * Pure logic for `task-model-selector` (design D6, add-gap-finder-ai-costs-view, FR-27). No
 * Angular, no Apollo — `applyTaskModelChange` is parameterized by the mutation/refetch functions
 * so it stays testable without a browser; the page supplies the REAL `updateAiTaskConfig`/`load`
 * from `ai-costs.graphql.ts`.
 */
import { catchError, map, Observable, of, switchMap } from 'rxjs';
import type { AiCostsModelOption } from '../../data-access/ai-costs.graphql';

function optionKey(option: AiCostsModelOption): string {
  return `${option.provider}::${option.model}`;
}

/**
 * The `<select>`'s options (design D6): the `ai_price`-derived catalogue when non-empty, or ONLY
 * the task's current model when `ai_price` is empty — never a fabricated alternative. When the
 * catalogue IS non-empty but does not include the task's current `(provider, model)` (F2 fix — the
 * task can be pinned to a model since retired/dropped from `ai_price`), the current option is
 * UNIONED in, appended after the catalogue: the pricing catalogue's own order stays primary, and
 * the task's current value — which the bound `<select>` must always have a matching option for —
 * is never lost. Deduped by `(provider, model)`, never a dead-end select.
 */
export function deriveAvailableModelOptions(
  current: AiCostsModelOption,
  availableModels: readonly AiCostsModelOption[],
): AiCostsModelOption[] {
  if (availableModels.length === 0) return [current];

  const currentKey = optionKey(current);
  const hasCurrent = availableModels.some((option) => optionKey(option) === currentKey);
  return hasCurrent ? [...availableModels] : [...availableModels, current];
}

export interface TaskModelChange {
  id: string;
  provider: string;
  model: string;
}

export type TaskModelChangeResult = { ok: true } | { ok: false };

/**
 * The selector's edit flow (design D6): mutate, THEN refetch — NEVER optimistic. A config that
 * fails to persist must never render as applied, and a mutation that succeeds but whose refetch
 * fails must ALSO surface as an error (the view would otherwise show the old cost with the new
 * model, an inconsistent state worse than a visible error).
 */
export function applyTaskModelChange(
  change: TaskModelChange,
  updateFn: (id: string, provider: string, model: string) => Observable<unknown>,
  refetchFn: () => Observable<unknown>,
): Observable<TaskModelChangeResult> {
  return updateFn(change.id, change.provider, change.model).pipe(
    switchMap(() =>
      refetchFn().pipe(
        map(() => ({ ok: true }) as const),
        catchError(() => of({ ok: false }) as Observable<TaskModelChangeResult>),
      ),
    ),
    catchError(() => of({ ok: false }) as Observable<TaskModelChangeResult>),
  );
}
