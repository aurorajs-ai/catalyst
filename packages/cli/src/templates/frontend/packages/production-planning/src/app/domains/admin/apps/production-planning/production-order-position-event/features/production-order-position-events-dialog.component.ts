import { Component } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import ProductionOrderPositionEventListComponent from './production-order-position-event-list.component';

/** Context handed to `HlmDialogService.open(ProductionOrderPositionEventsDialog, { context })`. */
export interface ProductionOrderPositionEventsDialogContext {
  positionId: string;
  positionCode: string;
  /** Read-only view: the finish action is not offered (see `positionActionsDisabled` of the lots list). */
  finishDisabled: boolean;
  /** Called every time an event of the lot is finished from inside the dialog. */
  onEventFinished: () => void;
}

/**
 * Events of ONE lot (ordered by start date), opened from the embedded lots list. Hosts the event
 * list in embed mode; finishing an event is reported to the opener through `onEventFinished` so it
 * can refresh the lots list and the campaign header behind the dialog.
 */
@Component({
  selector: 'au-production-order-position-events-dialog',
  imports: [TranslocoDirective, HlmDialogImports, ProductionOrderPositionEventListComponent],
  providers: [provideTranslocoScope('production-planning')],
  // grid items default to `min-width: auto`, so without `min-w-0` (host, a grid item of
  // hlm-dialog-content) and a `minmax(0, 1fr)` track (`grid-cols-1`) the table widens the dialog
  // instead of scrolling inside its own overflow container
  host: { class: 'block min-w-0' },
  // the single wrapper hides header and list from hlm-dialog-content's own grid gap, so it re-applies it
  template: `
    <div
      *transloco="let t; scope: 'production-planning'"
      class="grid grid-cols-1 gap-6"
    >
      <div hlmDialogHeader>
        <h3 hlmDialogTitle>
          {{
            t('production-planning.production-order-position-event.EventsDialogTitle', {
              code: context.positionCode,
            })
          }}
        </h3>
      </div>
      <au-production-order-position-event-list
        [parentFilter]="parentFilter"
        [finishDisabled]="context.finishDisabled"
        mode="embed"
        (eventFinished)="context.onEventFinished()"
      />
    </div>
  `,
})
export class ProductionOrderPositionEventsDialog {
  protected readonly context = injectBrnDialogContext<ProductionOrderPositionEventsDialogContext>();

  protected readonly parentFilter = {
    field: 'productionOrderPositionId',
    value: this.context.positionId,
  };
}
