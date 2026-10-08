import { inject } from '@angular/core';
import type { ResolveFn } from '@angular/router';
import { mutateCreate, mutateDeleteById, queryGet } from '@aurora';
import {
  type AutomationGetOptionsRulesEngineEntityInput,
  type AutomationGetRulesEngineEntitiesQuery,
  type AutomationReorderRulesEngineDefinitionInput,
  type AutomationReorderRulesEngineDefinitionRowInput,
  type AutomationRulesEngineOption,
  type AutomationSaveRulesEngineDefinitionInput,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { forkJoin, map, type Observable } from 'rxjs';
import { getQuery as getActionTypesQuery } from '../../rules-engine-action-type/data-access';
import { getQuery as getEntitiesQuery } from '../../rules-engine-entity/data-access';
import { getQuery as getFieldsQuery } from '../../rules-engine-field/data-access';
import { getQuery as getOperatorsQuery } from '../../rules-engine-operator/data-access';
import type {
  RulesEngineCatalog,
  RulesEngineDefinitionSource,
} from './rules-engine-definition-panel.derive';
import {
  deleteDefinitionMutation,
  getDefinitionsQuery,
  getOptionsQuery,
  reorderDefinitionRowsMutation,
  reorderDefinitionsMutation,
  saveDefinitionMutation,
} from './rules-engine-definition-panel.graphql';

export type RulesEngineEntityRow = NonNullable<
  AutomationGetRulesEngineEntitiesQuery['objects'][number]
>;

/** Drops the `null` slots GraphQL list types allow; the server never sends one for these reads. */
function compact<T>(rows: readonly (T | null | undefined)[]): T[] {
  return rows.filter((row): row is T => row !== null && row !== undefined);
}

// Every function below uses `inject`: call it in an injection context, like the fetchers it wraps.

export const rulesEngineDefinitionPanelResolver: ResolveFn<RulesEngineEntityRow[]> = () =>
  queryGet(getEntitiesQuery, 'objects').pipe(map(compact));

/** The vocabulary of one entity; operators are global. Labels are the client-edited ones. */
export function queryRulesEngineCatalog(entityId: string): Observable<RulesEngineCatalog> {
  const query = { where: { entityId: { eq: entityId } } };

  return forkJoin({
    fields: queryGet(getFieldsQuery, 'objects', { query }).pipe(map(compact)),
    operators: queryGet(getOperatorsQuery, 'objects').pipe(map(compact)),
    actionTypes: queryGet(getActionTypesQuery, 'objects', { query }).pipe(map(compact)),
  });
}

/**
 * The server eager-loads only the relations named in `constraint`, and returns nested rows and
 * columns unordered: the draft derivation sorts them by `sort`.
 */
export function queryRulesEngineDefinitions(
  entityId: string,
): Observable<RulesEngineDefinitionSource[]> {
  return queryGet(getDefinitionsQuery, 'objects', {
    query: { where: { entityId: { eq: entityId } }, order: [{ field: 'sort', dir: 'asc' }] },
    constraint: { relations: { columns: true, rows: { relations: { cells: true } } } },
  }).pipe(map(compact));
}

/** One definition with its columns, rows and cells, or `null` when the id matches none. */
export function queryRulesEngineDefinition(
  id: string,
): Observable<RulesEngineDefinitionSource | null> {
  return queryGet(getDefinitionsQuery, 'objects', {
    query: { where: { id: { eq: id } }, limit: 1 },
    constraint: { relations: { columns: true, rows: { relations: { cells: true } } } },
  }).pipe(map((definitions) => compact(definitions)[0] ?? null));
}

export function mutateSaveRulesEngineDefinition(
  payload: AutomationSaveRulesEngineDefinitionInput,
): Observable<RulesEngineDefinitionSource | null> {
  return mutateCreate(saveDefinitionMutation, payload).pipe(
    map((result) => result.data?.automationSaveRulesEngineDefinition ?? null),
  );
}

export function mutateDeleteRulesEngineDefinition(id: string): Observable<unknown> {
  return mutateDeleteById(deleteDefinitionMutation, id);
}

export function mutateReorderRulesEngineDefinitions(
  payload: AutomationReorderRulesEngineDefinitionInput,
): Observable<unknown> {
  return mutateCreate(reorderDefinitionsMutation, payload);
}

export function mutateReorderRulesEngineDefinitionRows(
  payload: AutomationReorderRulesEngineDefinitionRowInput,
): Observable<unknown> {
  return mutateCreate(reorderDefinitionRowsMutation, payload);
}

/** At most 50 `{ code, label }` options: by `search` for a picker, by `codes` for stored labels. */
export function queryRulesEngineOptions(
  payload: AutomationGetOptionsRulesEngineEntityInput,
): Observable<AutomationRulesEngineOption[]> {
  return inject(Apollo)
    .query({ query: getOptionsQuery, variables: { payload } })
    .pipe(map((result) => result.data?.automationGetOptionsRulesEngineEntity ?? []));
}
