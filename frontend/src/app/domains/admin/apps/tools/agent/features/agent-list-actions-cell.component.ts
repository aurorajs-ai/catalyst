/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { Component, input } from '@angular/core';
import { injectAuroraRenderContext, type AuroraCellContext } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideMoreHorizontal } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type ToolsAgent } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-agent-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideTranslocoScope('tools'), provideIcons({ lucideEye, lucideMoreHorizontal })],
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
          <hlm-dropdown-menu class="min-w-40">
            <button
              hlmDropdownMenuItem
              (click)="onEdit()"
            >
              <ng-icon
                name="lucideEye"
                class="mr-2"
              />
              {{ t('tools.agent.Open') }}
            </button>
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class AgentListActionsCell {
  // injections
  private readonly context = injectAuroraRenderContext<AuroraCellContext<ToolsAgent>>();

  // inputs
  readonly onRequestEdit = input.required<(agent: ToolsAgent) => void>();

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }
}
