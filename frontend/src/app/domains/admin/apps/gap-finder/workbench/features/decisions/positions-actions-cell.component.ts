/**
 * Row actions for the V5 open-positions table — calqued structurally from
 * `report-selector-actions-cell.component.ts` (accessible dropdown trigger, keyboard-operable;
 * never a mouse-only rowClick). Single action: «Cerrar posición», which asks the PAGE to open
 * the inline close panel (ExitReasonPicker) for this row.
 */
import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleX, lucideMoreHorizontal } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';
import type { PositionRowVm } from './positions.columns';

@Component({
  selector: 'au-positions-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideMoreHorizontal, lucideCircleX })],
  template: `
    <ng-container *transloco="let t">
      <div class="flex">
        <button
          class="h-6 w-6 p-0.5"
          [hlmDropdownMenuTrigger]="menu"
          align="start"
          hlmBtn
          variant="ghost"
        >
          <ng-icon name="lucideMoreHorizontal" />
          <span class="sr-only">{{ t('OpenMenu') }}</span>
        </button>
        <ng-template #menu>
          <hlm-dropdown-menu class="w-48">
            <button
              hlmDropdownMenuItem
              (click)="onClose()"
            >
              <ng-icon
                name="lucideCircleX"
                class="mr-2"
              />
              {{ t('gap-finder.decisions.ClosePositionAction') }}
            </button>
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class PositionsActionsCell {
  private readonly context = injectFlexRenderContext<CellContext<PositionRowVm, unknown>>();

  readonly onRequestClose = input.required<(row: PositionRowVm) => void>();

  onClose() {
    this.onRequestClose()(this.context.row.original);
  }
}
