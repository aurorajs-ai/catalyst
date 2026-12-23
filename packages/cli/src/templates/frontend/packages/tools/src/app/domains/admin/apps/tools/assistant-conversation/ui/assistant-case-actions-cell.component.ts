import { Component, input } from '@angular/core';
import { injectAuroraRenderContext, type AuroraCellContext } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFlaskConical, lucideMoreHorizontal } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type ToolsAssistantConversation } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-assistant-case-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [
    provideTranslocoScope('tools'),
    provideIcons({ lucideFlaskConical, lucideMoreHorizontal }),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <button
        type="button"
        class="h-6 w-6 p-0.5"
        [attr.aria-label]="
          t('tools.assistant-conversation.RowActions', { rowId: context.row.original.rowId })
        "
        [hlmDropdownMenuTrigger]="menu"
        align="start"
        hlmBtn
        variant="ghost"
      >
        <ng-icon name="lucideMoreHorizontal" />
      </button>
      <ng-template #menu>
        <hlm-dropdown-menu class="min-w-40">
          <button
            hlmDropdownMenuItem
            (click)="onRequestCase()(context.row.original)"
          >
            <ng-icon name="lucideFlaskConical" />
            {{ t('tools.assistant-conversation.CreateTestCase') }}
          </button>
        </hlm-dropdown-menu>
      </ng-template>
    </ng-container>
  `,
})
export class AssistantCaseActionsCell {
  // injections
  protected readonly context =
    injectAuroraRenderContext<AuroraCellContext<ToolsAssistantConversation>>();

  // inputs
  readonly onRequestCase = input.required<(turn: ToolsAssistantConversation) => void>();
}
