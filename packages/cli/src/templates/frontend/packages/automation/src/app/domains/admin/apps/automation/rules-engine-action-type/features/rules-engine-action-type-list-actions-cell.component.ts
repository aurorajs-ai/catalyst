/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { Component, input } from '@angular/core';
import { injectAuroraRenderContext, type AuroraCellContext } from '@aurora';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMoreHorizontal, lucidePencil } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type AutomationRulesEngineActionType } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-rules-engine-action-type-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideMoreHorizontal, lucidePencil })],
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
              (click)="onEdit()"
            >
              <ng-icon
                name="lucidePencil"
                class="mr-2"
              />
              {{ t('Edit') }}
            </button>
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class RulesEngineActionTypeListActionsCell {
  // injections
  private readonly context =
    injectAuroraRenderContext<AuroraCellContext<AutomationRulesEngineActionType>>();

  // inputs
  readonly onRequestEdit =
    input.required<(rulesEngineActionType: AutomationRulesEngineActionType) => void>();

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }
}
