import { inject, signal, type Signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { finalize, map, type Observable } from 'rxjs';
import type { WidgetDataSource } from './widget-data-source';

/**
 * Normalized state exposed by the data-source runner to archetypes.
 * Every archetype reads these three signals to render loading / value / error
 * uniformly — no archetype reimplements subscription management (spec requirement:
 * "The runner exposes normalized loading, value, and error states").
 */
export interface WidgetDataSourceState<T> {
  /** True while the source is executing and no value has arrived yet. */
  readonly loading: Signal<boolean>;
  /** The latest mapped value from the source; `null` before first emission. */
  readonly value: Signal<T | null>;
  /** The last error thrown by the source; `null` when healthy. */
  readonly error: Signal<unknown>;
}

/**
 * Executes a `WidgetDataSource<T>` and returns normalized `loading / value /
 * error` signals.
 *
 * Must be called inside an Angular injection context (component constructor,
 * `runInInjectionContext`, etc.) because the `graphql` kind uses `inject(Apollo)`.
 *
 * Design D3: the `graphql` kind is the primary, auditable path; `observable`
 * is the escape hatch. Both paths converge on the same signal normalization so
 * archetypes are unaware of the underlying kind.
 */
export function runWidgetDataSource<T>(source: WidgetDataSource<T>): WidgetDataSourceState<T> {
  const loading = signal(true);
  const value = signal<T | null>(null);
  const error = signal<unknown>(null);

  buildStream(source)
    .pipe(finalize(() => loading.set(false)))
    .subscribe({
      next: (v) => {
        value.set(v);
        loading.set(false);
      },
      error: (err: unknown) => {
        error.set(err);
        loading.set(false);
      },
    });

  return { loading, value, error };
}

// ---------------------------------------------------------------------------
// Private helpers
// ---------------------------------------------------------------------------

/**
 * Builds the typed Observable for the given source kind.
 *
 * The `graphql` kind calls `apollo.query` directly — this is the justified
 * escape-hatch tier from `catalyst-data-layer`: the runner IS the data-layer
 * adapter for the widget port, so no higher-level fetcher or composable fits here.
 *
 * Apollo's `query()` resolves to an `ApolloQueryResult<unknown>`. We extract
 * `.data` and pass it through the BC-supplied `map` function to arrive at `T`.
 */
function buildStream<T>(source: WidgetDataSource<T>): Observable<T> {
  if (source.kind === 'observable') {
    return source.connect();
  }

  // graphql kind — inject Apollo inside the current injection context (the
  // caller already validated this via their `runInInjectionContext` / component).
  const apollo = inject(Apollo);

  return apollo
    .query<unknown>({
      query: source.document,
      variables: source.variables,
      fetchPolicy: source.fetchPolicy ?? 'no-cache',
    })
    .pipe(
      // ApolloQueryResult<unknown> → extract .data → apply the BC mapper → T
      map((result) => source.map(result.data)),
    );
}
