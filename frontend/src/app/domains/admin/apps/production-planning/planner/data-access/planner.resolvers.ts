import type { ResolveFn } from '@angular/router';
import type { TypedDocumentNode } from '@apollo/client/core';
import { queryGet, type FetchVariables } from '@aurora';
import { forkJoin, map } from 'rxjs';
import { getQuery as getProductionCentersQuery } from '../../production-center/data-access/production-center.graphql';
import { getOperatorAccountsQuery, getPositionsForPlannerQuery } from './planner.graphql';
import type {
  PlannerData,
  PlannerOperatorAccount,
  PlannerPositionRaw,
  PlannerProductionCenter,
} from './planner.types';

/**
 * static-graphql-documents (D3): these 2 documents are hand-written (not codegen-emitted, no
 * fragment), so there is nothing for `queryGet` to infer the row type FROM — same cast-through
 * pattern `use-graphql-get.ts` uses for the generic atom case.
 *
 * `productionCenters` reuses the GENERATED `production-center.graphql`'s `getQuery` — its
 * fragment is the standard list-column projection (narrower than `PlannerProductionCenter`'s
 * declared shape only in that `typescript-operations` marks nullable fields optional); cast
 * through, same rationale as resolvers.ts.eta's option loaders (type-only narrowing, not a
 * runtime change — this dropdown only ever reads the selected subset).
 */
export const plannerResolver: ResolveFn<PlannerData> = () =>
  forkJoin({
    positions: queryGet<Record<string, PlannerPositionRaw[]>>(
      getPositionsForPlannerQuery as TypedDocumentNode<
        Record<string, PlannerPositionRaw[]>,
        FetchVariables
      >,
      'objects',
    ),
    operatorAccounts: queryGet<Record<string, PlannerOperatorAccount[]>>(
      getOperatorAccountsQuery as TypedDocumentNode<
        Record<string, PlannerOperatorAccount[]>,
        FetchVariables
      >,
      'productionPlanningGetOperatorAccountsProductionOrderPosition',
    ),
    productionCenters: queryGet(getProductionCentersQuery, 'objects').pipe(
      map((rows) => rows as PlannerProductionCenter[]),
    ),
  }).pipe(map((data) => data));
