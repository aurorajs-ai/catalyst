import { inject, Injector, runInInjectionContext, Service } from '@angular/core';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { Apollo } from 'apollo-angular';
import { filter, first, map, Observable, of, switchMap } from 'rxjs';
// data-access sub-barrel, not the module barrel: the module barrel re-exports the event list,
// which consumes this service — importing it here would close a barrel cycle (HR-BARRELS-001)
import { finishProductionProductionOrderPositionEventMutation } from '../../production-order-position-event/data-access';
import { FinishEventDialog } from './finish-event-dialog.component';
import type { FinishEventDialogResult } from './finish-event-dialog.derive';
import { buildFinishProductionPayload, requiresWeightDialog } from './finish-event-flow.derive';
import { WeightInputDialog } from './weight-input-dialog.component';

export interface FinishableEvent {
  id: string;
  process?: { isWeightRequired: boolean } | null;
}

/**
 * Orchestrates the finalize flow shared by its two consumers — the operator
 * dashboard (`production-dashboard.component.ts`) and the
 * `production-order-position-event` list (`production-order-position-event-list.component.ts`),
 * in its standalone global list and in its embedded mode inside the lot events dialog opened
 * from the campaign edit: weight (only if
 * `process.isWeightRequired`) -> reason (always) -> `finish-production`
 * mutation. Cancelling at any step completes the observable silently
 * (no `next`, no error) — callers should `subscribe()` without an error
 * handler expecting a thrown cancellation.
 */
// explicit width: the overlay pane shrinks to content, so a max-width alone never widens it
const FINISH_DIALOG_CLASS = 'w-[min(92vw,32rem)] sm:max-w-none';

@Service()
export class FinishEventFlowService {
  private readonly dialog = inject(HlmDialogService);
  private readonly apollo = inject(Apollo);
  private readonly injector = inject(Injector);

  start(event: FinishableEvent): Observable<true> {
    const weight$: Observable<number | undefined> = requiresWeightDialog(event)
      ? (
          this.dialog.open(WeightInputDialog, { contentClass: FINISH_DIALOG_CLASS })
            .closed$ as Observable<number | undefined>
        ).pipe(
          first(),
          filter((value): value is number => value != null && value > 0),
        )
      : of(undefined);

    return weight$.pipe(
      switchMap((weight) =>
        (
          this.dialog.open(FinishEventDialog, { contentClass: FINISH_DIALOG_CLASS })
            .closed$ as Observable<FinishEventDialogResult | undefined>
        ).pipe(
          first(),
          map((reason) => buildFinishProductionPayload(event.id, weight, reason)),
          filter((payload) => payload !== null),
          switchMap((payload) =>
            runInInjectionContext(this.injector, () =>
              this.apollo.mutate<{
                productionPlanningFinishProductionProductionOrderPositionEvent: boolean;
              }>({
                mutation: finishProductionProductionOrderPositionEventMutation,
                variables: {
                  payload: {
                    id: payload.id,
                    totalWeight: payload.weight,
                    typeStop: payload.typeStop,
                    issueTypeId: payload.issueTypeId,
                    observations: payload.observations,
                  },
                },
              }),
            ),
          ),
          map(() => true as const),
        ),
      ),
    );
  }
}
