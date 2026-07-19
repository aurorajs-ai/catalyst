/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFileText } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type BusinessPartnerPortalSalesInvoiceHeader } from '@src/src/app/aurora.types';
import { SALES_INVOICE_HEADER_DETAIL_CONFIG } from '../data-access/sales-invoice-header.detail-config';
import { SALES_INVOICE_HEADER_LIST_CONFIG } from '../data-access/sales-invoice-header.list-config';
import { SalesInvoiceHeaderFormComponent } from './sales-invoice-header-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    SalesInvoiceHeaderFormComponent,
  ],
  providers: [provideIcons({ lucideFileText }), provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideFileText"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('business-partner-portal.sales-invoice-header.SalesInvoiceHeader') }}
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
            form="sales-invoice-header-form"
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
              {{ t('business-partner-portal.sales-invoice-header.SalesInvoiceHeaderDetails') }}
            </h3>
            <p hlmCardDescription>
              {{
                t(
                  'business-partner-portal.sales-invoice-header.SalesInvoiceHeaderDetailsDescription'
                )
              }}
            </p>
          </div>
          <div hlmCardContent>
            <au-sales-invoice-header-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class SalesInvoiceHeaderDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BusinessPartnerPortalSalesInvoiceHeader>({
    listConfig: SALES_INVOICE_HEADER_LIST_CONFIG,
    detailConfig: SALES_INVOICE_HEADER_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.SalesInvoiceHeaders',
      link: '/business-partner-portal/sales-invoice-header',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as
      | BusinessPartnerPortalSalesInvoiceHeader
      | null
      | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: BusinessPartnerPortalSalesInvoiceHeader): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/sales-invoice-header']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/sales-invoice-header']);
  }
}
