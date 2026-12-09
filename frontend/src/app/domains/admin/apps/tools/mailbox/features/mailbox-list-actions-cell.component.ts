/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideMailCheck,
  lucideMoreHorizontal,
  lucidePencil,
  lucideSend,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type ToolsMailbox } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

@Component({
  selector: 'au-mailbox-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [
    provideIcons({
      lucideMailCheck,
      lucideMoreHorizontal,
      lucidePencil,
      lucideSend,
      lucideTrash2,
    }),
  ],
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
            <!-- #region customizations -->
            <!-- The tests read the PERSISTED configuration; a direction without provider has none. -->
            <button
              [disabled]="!hasInbound"
              data-action="test-inbound"
              hlmDropdownMenuItem
              (click)="onTestInbound()"
            >
              <ng-icon
                name="lucideMailCheck"
                class="mr-2"
              />
              {{ t('tools.mailbox.TestInbound') }}
            </button>
            <button
              [disabled]="!hasOutbound"
              data-action="test-outbound"
              hlmDropdownMenuItem
              (click)="onTestOutbound()"
            >
              <ng-icon
                name="lucideSend"
                class="mr-2"
              />
              {{ t('tools.mailbox.TestOutbound') }}
            </button>
            <!-- #endregion customizations -->
            <button
              class="text-destructive"
              hlmDropdownMenuItem
              (click)="onDelete()"
            >
              <ng-icon
                name="lucideTrash2"
                class="mr-2"
              />
              {{ t('Delete') }}
            </button>
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class MailboxListActionsCell {
  // injections
  private readonly context = injectFlexRenderContext<CellContext<ToolsMailbox, unknown>>();

  // inputs
  readonly onRequestEdit = input.required<(mailbox: ToolsMailbox) => void>();
  readonly onRequestDelete = input.required<(mailbox: ToolsMailbox) => void>();
  readonly onRequestTestInbound = input.required<(mailbox: ToolsMailbox) => void>();
  readonly onRequestTestOutbound = input.required<(mailbox: ToolsMailbox) => void>();

  protected get hasInbound(): boolean {
    return !!this.context.row.original.inboundProvider;
  }

  protected get hasOutbound(): boolean {
    return !!this.context.row.original.outboundProvider;
  }

  onTestInbound() {
    this.onRequestTestInbound()(this.context.row.original);
  }

  onTestOutbound() {
    this.onRequestTestOutbound()(this.context.row.original);
  }

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }
}
