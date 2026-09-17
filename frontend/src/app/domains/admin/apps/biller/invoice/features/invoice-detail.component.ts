/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDownload, lucideFileText } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { type BillerInvoice, type BillerInvoiceLine } from '@src/src/app/aurora.types';
import { InvoiceDocumentService } from '../data-access/invoice-document.service';
import { INVOICE_DETAIL_CONFIG } from '../data-access/invoice.detail-config';
import { INVOICE_LIST_CONFIG } from '../data-access/invoice.list-config';
import { InvoiceLinesComponent } from './invoice-lines.component';

// #region customizations
// The invoice is produced by the billing cycle; nobody creates or edits one by hand (T-98). This
// screen is read-only end to end: no `<au-invoice-form>`, no submit button, no create/edit mode.
// The write path over the API stays open — only the UI control is retired.
// Download button (render-invoice-pdf-on-demand): joins Back in the toolbar, calling the same
// InvoiceDocumentService the list action uses (design D9).
// #endregion
@Component({
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmCardImports, InvoiceLinesComponent],
  providers: [provideIcons({ lucideFileText, lucideDownload }), provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between gap-4">
          <div>
            <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <ng-icon
                name="lucideFileText"
                class="text-[1em]"
              />
              {{ t('biller.invoice.InvoiceDetails') }}
            </h1>
            <p class="text-muted-foreground mt-1 text-sm">
              {{ t('biller.invoice.DetailSubtitle') }}
            </p>
          </div>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onDownload()"
          >
            <ng-icon
              name="lucideDownload"
              class="mr-2"
            />
            {{ t('biller.invoice.Download') }}
          </button>
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onBack()"
          >
            {{ t('Back') }}
          </button>
        </div>

        <!-- Invoice header (read-only) -->
        <section
          class="max-w-3xl"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('biller.invoice.InvoiceDetails') }}</h3>
          </div>
          <div
            class="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-12"
            hlmCardContent
          >
            <div class="col-span-12 md:col-span-4">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.BillingRun') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.billingRun?.period ?? '—' }}</p>
            </div>
            <div class="col-span-12 md:col-span-4">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.Customer') }}</p>
              <p class="text-sm font-medium">
                {{ shell.initial()?.customer?.code }} — {{ shell.initial()?.customer?.name }}
                {{ shell.initial()?.customer?.surname }}
              </p>
            </div>
            <div class="col-span-12 md:col-span-4">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.Number') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.number }}</p>
            </div>
            <div class="col-span-12 md:col-span-3">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.Period') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.period }}</p>
            </div>
            <div class="col-span-12 md:col-span-3">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.PeriodStart') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.periodStart }}</p>
            </div>
            <div class="col-span-12 md:col-span-3">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.PeriodEnd') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.periodEnd }}</p>
            </div>
            <div class="col-span-12 md:col-span-3">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.IssuedAt') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.issuedAt }}</p>
            </div>
            <div class="col-span-12 md:col-span-3">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.DueDate') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.dueDate }}</p>
            </div>
            <div class="col-span-12 md:col-span-3">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.NetTotal') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.netTotal }}</p>
            </div>
            <div class="col-span-12 md:col-span-3">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.TaxTotal') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.taxTotal }}</p>
            </div>
            <div class="col-span-12 md:col-span-3">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.GrossTotal') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.grossTotal }}</p>
            </div>
            <div class="col-span-12 md:col-span-3">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.ToRefund') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.toRefund }}</p>
            </div>
            <div class="col-span-12 md:col-span-4">
              <p class="text-muted-foreground text-xs">{{ t('biller.invoice.Remittance') }}</p>
              <p class="text-sm font-medium">{{ shell.initial()?.remittance?.period ?? '—' }}</p>
            </div>
          </div>
        </section>

        <!-- Lines -->
        <section hlmCard>
          <div
            class="pt-6"
            hlmCardContent
          >
            <au-invoice-lines [lines]="invoiceLines()" />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class InvoiceDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly invoiceDocument = inject(InvoiceDocumentService);

  readonly shell = useAggregateShell<BillerInvoice>({
    listConfig: INVOICE_LIST_CONFIG,
    detailConfig: INVOICE_DETAIL_CONFIG,
  });

  // #region customizations
  /** `shell.initial()?.lines` carries `Maybe<...>` entries per the GraphQL nullability — filtered
   * here so the read-only lines table gets a plain array. */
  protected readonly invoiceLines = computed(
    () =>
      this.shell.initial()?.lines?.filter((line): line is BillerInvoiceLine => line != null) ?? [],
  );
  // #endregion

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Invoices' }]);

  constructor() {
    const item = this.route.snapshot.data['item'] as BillerInvoice | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  onBack(): void {
    this.router.navigate(['/biller/invoice']);
  }

  // #region customizations
  onDownload(): void {
    const invoice = this.shell.initial();
    if (invoice) {
      this.invoiceDocument.download(invoice);
    }
  }
  // #endregion
}
