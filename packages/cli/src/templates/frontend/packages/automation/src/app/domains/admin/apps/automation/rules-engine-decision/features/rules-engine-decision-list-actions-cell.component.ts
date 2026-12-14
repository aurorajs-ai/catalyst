import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideMoreHorizontal } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type AutomationRulesEngineDecision } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

/** Hand-written: the generator emits no actions cell for a module whose `update` is excluded. */
@Component({
  selector: 'au-rules-engine-decision-list-actions-cell',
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
          <hlm-dropdown-menu class="w-40">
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
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class RulesEngineDecisionListActionsCell {
  // injections
  private readonly context =
    injectFlexRenderContext<CellContext<AutomationRulesEngineDecision, unknown>>();

  // inputs
  readonly onRequestView =
    input.required<(rulesEngineDecision: AutomationRulesEngineDecision) => void>();

  onView() {
    this.onRequestView()(this.context.row.original);
  }
}
