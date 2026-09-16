/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { Component, input } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDownload, lucideEye, lucideMoreHorizontal, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type BillerInvoice } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

// #region customizations
// No "Edit" action (T-98): the invoice is read-only, nobody edits it from the UI. "View" replaces
// it and opens the same read-only detail — same precedent as ProcedureListActionsCell.
// "Download" (render-invoice-pdf-on-demand): downloads the invoice's rendered PDF via the panel's
// first authenticated REST call (design D9) — same permission as "View" reuses, no new endpoint.
// `provideTranslocoScope('biller')` added for its own label: flexRenderComponent creates this cell
// outside InvoiceListComponent's template, so its 'biller' scope provider is not inherited.
// #endregion
@Component({
  selector: 'au-invoice-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [
    provideIcons({ lucideMoreHorizontal, lucideEye, lucideDownload, lucideTrash2 }),
    provideTranslocoScope('biller'),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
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
            <button
              hlmDropdownMenuItem
              (click)="onDownload()"
            >
              <ng-icon
                name="lucideDownload"
                class="mr-2"
              />
              {{ t('biller.invoice.Download') }}
            </button>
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
export class InvoiceListActionsCell {
  // injections
  private readonly context = injectFlexRenderContext<CellContext<BillerInvoice, unknown>>();

  // inputs
  readonly onRequestView = input.required<(invoice: BillerInvoice) => void>();
  readonly onRequestDownload = input.required<(invoice: BillerInvoice) => void>();
  readonly onRequestDelete = input.required<(invoice: BillerInvoice) => void>();

  onView() {
    this.onRequestView()(this.context.row.original);
  }

  onDownload() {
    this.onRequestDownload()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }
}
