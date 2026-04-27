import { computed, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import {
  useGraphqlDetail,
  useGraphqlList,
} from '../modules/graphql/composables';

/**
 * Options for {@link useAggregateShell}. The two configs have the same shape
 * that `useGraphqlList` / `useGraphqlDetail` expect — we derive the types from
 * their signatures to avoid re-declaring them here.
 */
export interface UseAggregateShellConfig<T> {
  readonly listConfig: Parameters<typeof useGraphqlList<T>>[0];
  readonly detailConfig: Parameters<typeof useGraphqlDetail<T>>[0];
}

/**
 * Aggregate shell composable — the single seam shared by the routed detail
 * shell (view mode) and the list-with-dialog shell (dialog mode) in generated
 * modules. Responsibilities:
 *
 * - `fetchForEdit(id)` — standardized fetch that returns the full aggregate
 *   (with relational includes declared in `detailConfig.fields`), used when
 *   opening a dialog for edit. The list query typically projects a shallow
 *   shape, so reusing the list row directly would silently drop relations.
 * - `save(value, mode)` — dispatches `create` when `mode === 'new'` and
 *   `update` when `mode === 'edit'`. Both return a Promise, so shells can
 *   `await` them and run UI side-effects afterwards (toast, navigate, close).
 * - `initial` — signal mirroring the aggregate currently hydrated into the
 *   form. Shells can set it directly via `setInitial` (e.g. from a route
 *   resolver) or via `fetchForEdit` (which hydrates it as a side-effect).
 * - `loading` — composite signal that is `true` while any mutation or fetch
 *   is in flight.
 * - `error` — last error observed; cleared on the next successful operation.
 * - `list` — the underlying `useGraphqlList` instance, re-exposed so consumers
 *   (e.g. the dialog-mode list shell) can call `paginate` / `deleteById`
 *   without instantiating a second `useGraphqlList` (which would duplicate
 *   loading state and Apollo subscriptions).
 * - `detail` — the underlying `useGraphqlDetail` instance, re-exposed for
 *   symmetry with `list`. Useful when a shell needs raw `findById` / `create`
 *   / `update` semantics without the `fetchForEdit` / `save` wrappers.
 *
 * The composable is hand-authored (not emitted by the CLI) so it can evolve
 * without touching the generator.
 */
export function useAggregateShell<T>(config: UseAggregateShellConfig<T>) {
  const detail = useGraphqlDetail<T>(config.detailConfig);
  const list = useGraphqlList<T>(config.listConfig);

  const initialSignal = signal<T | null>(null);
  const errorSignal = signal<Error | null>(null);

  const loading = computed(() => detail.loading() || list.loading());

  async function fetchForEdit(id: string): Promise<T> {
    try {
      const result = await firstValueFrom(detail.findById(id));
      if (result == null) {
        throw new Error(`useAggregateShell.fetchForEdit: aggregate not found for id "${id}"`);
      }
      initialSignal.set(result);
      errorSignal.set(null);
      return result;
    } catch (err) {
      errorSignal.set(err as Error);
      throw err;
    }
  }

  async function save(value: T, mode: 'edit' | 'new'): Promise<void> {
    try {
      const payload = value as unknown as Record<string, unknown>;
      const op = mode === 'new' ? detail.create(payload) : detail.update(payload);
      await firstValueFrom(op);
      errorSignal.set(null);
    } catch (err) {
      errorSignal.set(err as Error);
      throw err;
    }
  }

  function setInitial(value: T | null): void {
    initialSignal.set(value);
  }

  return {
    list,
    detail,
    fetchForEdit,
    save,
    setInitial,
    initial: initialSignal.asReadonly(),
    loading,
    error: errorSignal.asReadonly(),
  };
}

export type AggregateShell<T> = ReturnType<typeof useAggregateShell<T>>;
