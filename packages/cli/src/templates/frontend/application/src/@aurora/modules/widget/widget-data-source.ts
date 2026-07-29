import type { DocumentNode } from 'graphql';
import type { Observable } from 'rxjs';
import type { FetchVariables } from '../graphql/fetchers/types';

/**
 * A declarative GraphQL data source (design D3 — primary path).
 *
 * The BC supplies the document, optional variables, and a mapper that extracts
 * the value from the raw Apollo response. The operation and its cost are visible
 * at the definition site — auditable without reading the archetype.
 *
 * `fetchPolicy` defaults to `'no-cache'` (Apollo project default). Pass
 * `'network-only'` to force a fresh server round-trip on every execution.
 */
export interface GraphqlWidgetDataSource<T> {
  readonly kind: 'graphql';
  /** The compiled GraphQL operation to execute. */
  readonly document: DocumentNode;
  /** Optional query / constraint variables forwarded to Apollo verbatim. */
  readonly variables?: FetchVariables;
  /**
   * Maps the raw Apollo response data to the value the archetype renders.
   * The raw type is `unknown` at the runner level because the registry is
   * heterogeneous (design D2); the BC supplies the concrete mapping.
   */
  readonly map: (raw: unknown) => T;
  /** Apollo fetch policy. Defaults to the project-wide `'no-cache'`. */
  readonly fetchPolicy?: 'no-cache' | 'network-only';
}

/**
 * A raw Observable escape hatch (design D3 — secondary path).
 *
 * For sources that are not a single GraphQL operation — composed streams,
 * WebSocket subjects, time-based sources, etc.
 * `connect` is called once when the runner starts and must return an
 * Observable that emits the mapped value directly.
 */
export interface ObservableWidgetDataSource<T> {
  readonly kind: 'observable';
  /** Factory called once by the runner; returns the stream to subscribe to. */
  readonly connect: () => Observable<T>;
}

/**
 * Discriminated union that a bounded context supplies in a widget definition
 * (design D3). The archetype runner executes this to obtain normalized
 * `loading / value / error` signals without importing BC code.
 *
 * @example Declarative GraphQL
 * ```typescript
 * const source: WidgetDataSource<number> = {
 *   kind: 'graphql',
 *   document: IamAccountsPaginateDocument,
 *   variables: { query: { offset: 0, limit: 0 } },
 *   map: (raw) => (raw as { total: number }).total,
 * };
 * ```
 *
 * @example Observable escape hatch
 * ```typescript
 * const source: WidgetDataSource<MyData> = {
 *   kind: 'observable',
 *   connect: () => myService.stream$,
 * };
 * ```
 */
export type WidgetDataSource<T> = GraphqlWidgetDataSource<T> | ObservableWidgetDataSource<T>;
