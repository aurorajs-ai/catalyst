/**
 * Row actions for the report-selector table (spec `report-verdict-header`) — calqued structurally
 * from `TagListActionsCell`/`StudyListActionsCell` (same trigger button + `hlm-dropdown-menu`
 * shape) and from `ProcedureListActionsCell` (single-item "view" menu, no edit/delete), since this
 * page is a read-only picker, not an editor. The ONLY content difference: one menu item that opens
 * the V3 report instead of CRUD edit/delete actions.
 *
 * Replaces the previous `au-data-table` `[rowClickable]`/`(rowClick)` approach: `rowClick` only
 * fires on mouse/pointer events, so keyboard-only and screen-reader users had no way to open a
 * report from this table. A `hlmDropdownMenuTrigger` button is a real focusable, keyboard-operable
 * control, same as every other list in the app.
 */
import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideMoreHorizontal } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type GapFinderStudy } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

@Component({
  selector: 'au-report-selector-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideMoreHorizontal, lucideEye })],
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
          <hlm-dropdown-menu class="w-44">
            <button
              hlmDropdownMenuItem
              (click)="onOpen()"
            >
              <ng-icon
                name="lucideEye"
                class="mr-2"
              />
              {{ t('gap-finder.report.OpenReport') }}
            </button>
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class ReportSelectorActionsCell {
  // injections
  private readonly context = injectFlexRenderContext<CellContext<GapFinderStudy, unknown>>();

  // inputs
  readonly onRequestOpen = input.required<(study: GapFinderStudy) => void>();

  onOpen() {
    this.onRequestOpen()(this.context.row.original);
  }
}
