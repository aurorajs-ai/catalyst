import { queryGet } from '@aurora';
import type { ResolveFn } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { getQuery as getProductionCentersQuery } from '../../production-center/data-access/production-center.graphql';
import { getOperatorAccountsQuery, getPositionsForPlannerQuery } from './planner.graphql';
import type {
  PlannerData,
  PlannerOperatorAccount,
  PlannerPositionRaw,
  PlannerProductionCenter,
} from './planner.types';

/** Pre-loads the 3 datasets the planner board needs in a single route resolve. */
export const plannerResolver: ResolveFn<PlannerData> = () =>
  forkJoin({
    positions: queryGet<PlannerPositionRaw>(getPositionsForPlannerQuery, 'objects'),
    operatorAccounts: queryGet<PlannerOperatorAccount>(
      getOperatorAccountsQuery,
      'productionPlanningGetOperatorAccountsProductionOrderPosition',
    ),
    productionCenters: queryGet<PlannerProductionCenter>(getProductionCentersQuery, 'objects'),
  }).pipe(map((data) => data));
