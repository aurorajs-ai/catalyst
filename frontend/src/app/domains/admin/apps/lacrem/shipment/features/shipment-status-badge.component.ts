/**
 * Shipment status badge — shared between the list column cell and the read-only detail.
 * SUCCESS → soft green, FAIL → soft red (hlm destructive variant). Text is translated.
 */
import { Component, input } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';

@Component({
  selector: 'au-shipment-status-badge',
  imports: [TranslocoDirective, HlmBadgeImports],
  providers: [provideTranslocoScope('lacrem')],
  template: `
    <ng-container *transloco="let t; scope: 'lacrem'">
      @if (status(); as value) {
        @if (value === 'FAIL') {
          <span
            hlmBadge
            variant="destructive"
          >
            {{ t('lacrem.shipment.Status.FAIL') }}
          </span>
        } @else {
          <span
            class="border-transparent bg-green-500/10 text-green-600 dark:bg-green-500/20 dark:text-green-400"
            hlmBadge
          >
            {{ t('lacrem.shipment.Status.' + value) }}
          </span>
        }
      } @else {
        —
      }
    </ng-container>
  `,
})
export class ShipmentStatusBadge {
  readonly status = input<string | null | undefined>(null);
}
