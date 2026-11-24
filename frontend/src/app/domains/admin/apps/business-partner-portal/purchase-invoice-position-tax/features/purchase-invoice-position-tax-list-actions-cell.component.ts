/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { Component } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMoreHorizontal } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type BusinessPartnerPortalPurchaseInvoicePositionTax } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

@Component({
  selector: 'au-purchase-invoice-position-tax-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideMoreHorizontal })],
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
          <hlm-dropdown-menu class="w-40"></hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class PurchaseInvoicePositionTaxListActionsCell {
  // injections
  private readonly context =
    injectFlexRenderContext<
      CellContext<BusinessPartnerPortalPurchaseInvoicePositionTax, unknown>
    >();

  // inputs
}
