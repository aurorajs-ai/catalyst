import { Component, input } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { type ReviewTinVerdicts } from '../data-access/purchase-invoice-review.derive';

/**
 * The tax id verdicts of the invoice: the supplier tax id read on the document against the one of
 * the supplier master and the customer tax id read against the one of the legal entity (both shown
 * in each comparison), or the customer tax id that matches no legal entity. Presentational: the
 * verdicts are the live ones of the preview, in either mode.
 */
@Component({
  selector: 'au-purchase-invoice-tin-verdict',
  imports: [TranslocoDirective, HlmAlertImports],
  providers: [provideTranslocoScope('business-partner-portal')],
  host: { class: 'flex flex-col gap-2 empty:hidden' },
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      @if (supplierTin(); as supplier) {
        @if (supplier.verdict === 'MISMATCH') {
          <div
            data-testid="supplier-tin"
            variant="destructive"
            hlmAlert
          >
            <p hlmAlertDescription>
              {{
                t('business-partner-portal.purchase-invoice-header.SupplierTinMismatch', {
                  read: supplier.readTin ?? '—',
                  master: supplier.masterTin ?? '—',
                })
              }}
            </p>
          </div>
        } @else if (supplier.verdict === 'MATCH') {
          <p
            data-testid="supplier-tin"
            class="text-muted-foreground text-sm"
          >
            {{
              t('business-partner-portal.purchase-invoice-header.SupplierTinMatch', {
                read: supplier.readTin ?? '—',
                master: supplier.masterTin ?? '—',
              })
            }}
          </p>
        }
      }
      @if (legalEntityTin(); as customer) {
        @if (customer.verdict === 'WITHOUT_LEGAL_ENTITY') {
          <div
            data-testid="customer-tin"
            variant="destructive"
            hlmAlert
          >
            <p hlmAlertDescription>
              {{
                t('business-partner-portal.purchase-invoice-header.CustomerTinWithoutLegalEntity', {
                  read: customer.readTin ?? '—',
                })
              }}
            </p>
          </div>
        } @else if (customer.verdict === 'MISMATCH') {
          <div
            data-testid="customer-tin"
            variant="destructive"
            hlmAlert
          >
            <p hlmAlertDescription>
              {{
                t('business-partner-portal.purchase-invoice-header.CustomerTinMismatch', {
                  read: customer.readTin ?? '—',
                  master: customer.masterTin ?? '—',
                })
              }}
            </p>
          </div>
        } @else if (customer.verdict === 'MATCH') {
          <p
            data-testid="customer-tin"
            class="text-muted-foreground text-sm"
          >
            {{
              t('business-partner-portal.purchase-invoice-header.CustomerTinMatch', {
                read: customer.readTin ?? '—',
                master: customer.masterTin ?? '—',
              })
            }}
          </p>
        }
      }
    </ng-container>
  `,
})
export class PurchaseInvoiceTinVerdict {
  readonly supplierTin = input<ReviewTinVerdicts['supplierTin']>(null);
  readonly legalEntityTin = input<ReviewTinVerdicts['legalEntityTin']>(null);
}
