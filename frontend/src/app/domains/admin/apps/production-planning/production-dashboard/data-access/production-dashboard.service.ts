import { inject, Injector, runInInjectionContext, Service } from '@angular/core';
import { mutateCreate, mutateDeleteById, queryGet } from '@aurora';
import type { ProductionPlanningCreateProductionOrderPositionEventInput } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import { getProcessesProductionOrderPositionQuery } from '../../production-order-position';
import {
  createMutation,
  deleteByIdMutation,
  getQuery as getEventsQuery,
} from '../../production-order-position-event';
import { buildDashboardEventsConstraint } from './production-dashboard.derive';
import type { DashboardPositionEvent, DashboardProcess } from './production-dashboard.types';

/**
 * HTTP side of the operator dashboard (positions arrive via WebSocket, see
 * `ProductionDashboardSocketService`): events of the operator's live batches
 * (BR-PROD-EVENT-002), available processes (BR-PROD-POSITION-006,
 * server-side), event creation and deletion. Wraps the `@aurora` fetchers in
 * `runInInjectionContext` so they can be called from template events.
 */
@Service()
export class ProductionDashboardService {
  private readonly injector = inject(Injector);
  private readonly apollo = inject(Apollo);

  /**
   * Live events + events terminated in the last 72h, across the given
   * production order positions. Precondition: `productionOrderPositionIds`
   * is non-empty — the caller skips the call when the operator has no live
   * positions.
   */
  getEventsForPositions(
    productionOrderPositionIds: readonly string[],
  ): Observable<DashboardPositionEvent[]> {
    return runInInjectionContext(this.injector, () =>
      queryGet(getEventsQuery, 'objects', {
        constraint: buildDashboardEventsConstraint(productionOrderPositionIds),
      }).pipe(map((rows) => rows as DashboardPositionEvent[])),
    );
  }

  /** Processes available for a new event on this batch (computed server-side from its event history + equipment snapshot). */
  getProcessesForPosition(productionOrderPositionId: string): Observable<DashboardProcess[]> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query<{ productionPlanningGetProcessesProductionOrderPosition: DashboardProcess[] }>({
          query: getProcessesProductionOrderPositionQuery,
          variables: { productionOrderPositionId },
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((result) => result.data?.productionPlanningGetProcessesProductionOrderPosition ?? []),
        ),
    );
  }

  createEvent(
    payload: ProductionPlanningCreateProductionOrderPositionEventInput,
  ): Observable<unknown> {
    return runInInjectionContext(this.injector, () => mutateCreate(createMutation, payload));
  }

  deleteEventById(id: string): Observable<unknown> {
    return runInInjectionContext(this.injector, () => mutateDeleteById(deleteByIdMutation, id));
  }
}
