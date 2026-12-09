/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePercent } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalPurchaseInvoicePositionTax,
  type FiscalTax,
} from '@src/src/app/aurora.types';
import { PURCHASE_INVOICE_POSITION_TAX_DETAIL_CONFIG } from '../data-access/purchase-invoice-position-tax.detail-config';
import { PURCHASE_INVOICE_POSITION_TAX_LIST_CONFIG } from '../data-access/purchase-invoice-position-tax.list-config';
import { PurchaseInvoicePositionTaxFormComponent } from './purchase-invoice-position-tax-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    PurchaseInvoicePositionTaxFormComponent,
  ],
  providers: [provideIcons({ lucidePercent }), provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucidePercent"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{
              t('business-partner-portal.purchase-invoice-position-tax.PurchaseInvoicePositionTax')
            }}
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
            form="purchase-invoice-position-tax-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-lg"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>
              {{
                t(
                  'business-partner-portal.purchase-invoice-position-tax.PurchaseInvoicePositionTaxDetails'
                )
              }}
            </h3>
            <p hlmCardDescription>
              {{
                t(
                  'business-partner-portal.purchase-invoice-position-tax.PurchaseInvoicePositionTaxDetailsDescription'
                )
              }}
            </p>
          </div>
          <div hlmCardContent>
            <au-purchase-invoice-position-tax-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [taxOptions]="taxOptions()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class PurchaseInvoicePositionTaxDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BusinessPartnerPortalPurchaseInvoicePositionTax>({
    listConfig: PURCHASE_INVOICE_POSITION_TAX_LIST_CONFIG,
    detailConfig: PURCHASE_INVOICE_POSITION_TAX_DETAIL_CONFIG,
  });

  readonly taxOptions = signal<FiscalTax[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.PurchaseInvoicePositionTaxes',
      link: '/business-partner-portal/purchase-invoice-position-tax',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BusinessPartnerPortalPurchaseInvoicePositionTax | null;
          taxOptions?: FiscalTax[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.taxOptions.set(data?.taxOptions ?? []);
  }

  async onSave(value: BusinessPartnerPortalPurchaseInvoicePositionTax): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/purchase-invoice-position-tax']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/purchase-invoice-position-tax']);
  }
}
