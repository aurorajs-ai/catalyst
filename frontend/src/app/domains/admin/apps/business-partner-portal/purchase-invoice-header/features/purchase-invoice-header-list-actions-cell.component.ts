/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideMoreHorizontal,
  lucidePencil,
  lucideRefreshCw,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';
import { flowActionsOf } from '../data-access/purchase-invoice-review.derive';

@Component({
  selector: 'au-purchase-invoice-header-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideMoreHorizontal, lucidePencil, lucideRefreshCw, lucideTrash2 })],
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
            @if (canReprocess) {
              <button
                data-testid="reprocess-action"
                hlmDropdownMenuItem
                (click)="onReprocess()"
              >
                <ng-icon
                  name="lucideRefreshCw"
                  class="mr-2"
                />
                {{ t('business-partner-portal.purchase-invoice-header.Reprocess') }}
              </button>
            }
            <!-- #endregion -->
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
export class PurchaseInvoiceHeaderListActionsCell {
  // injections
  private readonly context =
    injectFlexRenderContext<CellContext<BusinessPartnerPortalPurchaseInvoiceHeader, unknown>>();

  // inputs
  readonly onRequestEdit =
    input.required<(purchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeader) => void>();
  readonly onRequestDelete =
    input.required<(purchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeader) => void>();
  // #region customizations
  readonly onRequestReprocess =
    input.required<(purchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeader) => void>();

  /**
   * A getter, not a `computed()`: the flexRender context is a plain Proxy, so a computed would
   * cache the first row when the table reuses the cell.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-042
   */
  protected get canReprocess(): boolean {
    return (
      flowActionsOf(this.context.row.original).find(({ action }) => action === 'REPROCESS')
        ?.available ?? false
    );
  }

  onReprocess() {
    this.onRequestReprocess()(this.context.row.original);
  }
  // #endregion

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }
}
