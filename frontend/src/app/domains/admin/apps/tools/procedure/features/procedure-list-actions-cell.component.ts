// #region AI customizations
import { Component, input } from '@angular/core';
import { injectAuroraRenderContext, type AuroraCellContext } from '@aurora';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideMoreHorizontal, lucideRefreshCw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type ToolsProcedure } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-procedure-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideMoreHorizontal, lucideEye, lucideRefreshCw })],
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
              (click)="onView()"
            >
              <ng-icon
                name="lucideEye"
                class="mr-2"
              />
              {{ t('View') }}
            </button>
            <button
              hlmDropdownMenuItem
              (click)="onCheck()"
            >
              <ng-icon
                name="lucideRefreshCw"
                class="mr-2"
              />
              {{ t('tools.procedure.actions.Check') }}
            </button>
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class ProcedureListActionsCell {
  // injections
  private readonly context = injectAuroraRenderContext<AuroraCellContext<ToolsProcedure>>();

  // inputs
  readonly onRequestView = input.required<(procedure: ToolsProcedure) => void>();
  readonly onRequestCheck = input.required<(procedure: ToolsProcedure) => void>();

  onView() {
    this.onRequestView()(this.context.row.original);
  }

  onCheck() {
    this.onRequestCheck()(this.context.row.original);
  }
}
// #endregion
