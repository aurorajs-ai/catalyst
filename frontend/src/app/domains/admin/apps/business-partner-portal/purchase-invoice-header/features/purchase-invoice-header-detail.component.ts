/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideReceipt } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPaymentMethod,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import { PURCHASE_INVOICE_HEADER_DETAIL_CONFIG } from '../data-access/purchase-invoice-header.detail-config';
import { PURCHASE_INVOICE_HEADER_LIST_CONFIG } from '../data-access/purchase-invoice-header.list-config';
import { PurchaseInvoiceHeaderFormComponent } from './purchase-invoice-header-form.component';
// #region customizations
import { resolveSupplierDocumentView } from './purchase-invoice-header-supplier-document.view';
import { PurchaseInvoiceHeaderTimeline } from './purchase-invoice-header-timeline.component';
import { buildPurchaseInvoiceTimeline } from './purchase-invoice-header-timeline.view';
// #endregion

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    PurchaseInvoiceHeaderFormComponent,
    PurchaseInvoiceHeaderTimeline,
  ],
  providers: [provideIcons({ lucideReceipt }), provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideReceipt"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeader') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onCancel()"
          >
            {{ t('Cancel') }}
          </button>
          <button
            type="submit"
            [disabled]="
              form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
            "
            hlmBtn
            size="sm"
            form="purchase-invoice-header-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>
              {{
                t('business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeaderDetails')
              }}
            </h3>
            <p hlmCardDescription>
              {{
                t(
                  'business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeaderDetailsDescription'
                )
              }}
            </p>
          </div>
          <div hlmCardContent>
            <au-purchase-invoice-header-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [legalEntityOptions]="legalEntityOptions()"
              [fiscalPositionOptions]="fiscalPositionOptions()"
              [paymentMethodOptions]="paymentMethodOptions()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>

        <!-- #region customizations -->
        <!-- Source document card -->
        @if (supplierDocumentView(); as supplierDocument) {
          <section hlmCard>
            <div hlmCardHeader>
              <h3 hlmCardTitle>
                {{ t('business-partner-portal.purchase-invoice-header.SupplierDocument') }}
              </h3>
            </div>
            <div
              class="flex items-center justify-between gap-4"
              hlmCardContent
            >
              <div class="space-y-1 text-sm">
                <p>
                  <span class="text-muted-foreground">
                    {{ t('business-partner-portal.supplier-document.DocumentNumber') }}:
                  </span>
                  {{ supplierDocument.documentNumber }}
                </p>
                <p>
                  <span class="text-muted-foreground">
                    {{ t('business-partner-portal.supplier-document.Status') }}:
                  </span>
                  {{ supplierDocument.status }}
                </p>
              </div>
              @if (supplierDocument.fileUrl; as fileUrl) {
                <a
                  [href]="fileUrl"
                  hlmBtn
                  variant="outline"
                  size="sm"
                  target="_blank"
                  rel="noopener"
                >
                  {{ t('business-partner-portal.purchase-invoice-header.OpenDocument') }}
                </a>
              }
            </div>
          </section>
        } @else if (mode() === 'edit') {
          <section hlmCard>
            <div hlmCardHeader>
              <h3 hlmCardTitle>
                {{ t('business-partner-portal.purchase-invoice-header.SupplierDocument') }}
              </h3>
            </div>
            <div hlmCardContent>
              <p class="text-muted-foreground text-sm">
                {{ t('business-partner-portal.purchase-invoice-header.NoSupplierDocumentLinked') }}
              </p>
            </div>
          </section>
        }

        <!-- Trace card: state history and trace events, newest first -->
        @if (mode() === 'edit') {
          <section hlmCard>
            <div hlmCardHeader>
              <h3 hlmCardTitle>
                {{ t('business-partner-portal.purchase-invoice-header.Timeline') }}
              </h3>
              <p hlmCardDescription>
                {{ t('business-partner-portal.purchase-invoice-header.TimelineDescription') }}
              </p>
            </div>
            <div hlmCardContent>
              <au-purchase-invoice-header-timeline [entries]="timelineEntries()" />
            </div>
          </section>
        }
        <!-- #endregion -->
      </div>
    </ng-container>
  `,
})
export default class PurchaseInvoiceHeaderDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BusinessPartnerPortalPurchaseInvoiceHeader>({
    listConfig: PURCHASE_INVOICE_HEADER_LIST_CONFIG,
    detailConfig: PURCHASE_INVOICE_HEADER_DETAIL_CONFIG,
  });

  // #region customizations
  readonly supplierDocumentView = computed(() => resolveSupplierDocumentView(this.shell.initial()));
  readonly timelineEntries = computed(() => buildPurchaseInvoiceTimeline(this.shell.initial()));
  // #endregion

  readonly legalEntityOptions = signal<BusinessPartnerPortalLegalEntity[]>([]);
  readonly fiscalPositionOptions = signal<FiscalPosition[]>([]);
  readonly paymentMethodOptions = signal<BusinessPartnerPortalPaymentMethod[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.PurchaseInvoiceHeaders',
      link: '/business-partner-portal/purchase-invoice-header',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BusinessPartnerPortalPurchaseInvoiceHeader | null;
          legalEntityOptions?: BusinessPartnerPortalLegalEntity[];
          fiscalPositionOptions?: FiscalPosition[];
          paymentMethodOptions?: BusinessPartnerPortalPaymentMethod[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.legalEntityOptions.set(data?.legalEntityOptions ?? []);
    this.fiscalPositionOptions.set(data?.fiscalPositionOptions ?? []);
    this.paymentMethodOptions.set(data?.paymentMethodOptions ?? []);
  }

  async onSave(value: BusinessPartnerPortalPurchaseInvoiceHeader): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/purchase-invoice-header']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/purchase-invoice-header']);
  }
}
