/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 *
 * MANUALLY MAINTAINED — acción "Ver" (read-only); Shipment es log write-once.
 */
import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideMoreHorizontal } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { type LacremShipment } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

@Component({
  selector: 'au-shipment-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports, HlmIconImports],
  providers: [provideIcons({ lucideMoreHorizontal, lucideEye })],
  template: `
    <ng-container *transloco="let t; scope: 'lacrem'">
      <div class="flex">
        <button
          class="h-6 w-6 p-0.5"
          [hlmDropdownMenuTrigger]="menu"
          align="start"
          hlmBtn
          variant="ghost"
        >
          <ng-icon
            name="lucideMoreHorizontal"
            hlm
            size="sm"
          />
          <span class="sr-only">{{ t('OpenMenu') }}</span>
        </button>
        <ng-template #menu>
          <hlm-dropdown-menu class="w-40">
            <button
              hlmDropdownMenuItem
              (click)="onView()"
            >
              <ng-icon
                name="lucideEye"
                class="mr-2"
                hlm
                size="sm"
              />
              {{ t('lacrem.shipment.ActionView') }}
            </button>
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class ShipmentListActionsCell {
  // injections
  private readonly context = injectFlexRenderContext<CellContext<LacremShipment, unknown>>();

  // inputs
  readonly onRequestView = input.required<(shipment: LacremShipment) => void>();

  onView() {
    this.onRequestView()(this.context.row.original);
  }
}
