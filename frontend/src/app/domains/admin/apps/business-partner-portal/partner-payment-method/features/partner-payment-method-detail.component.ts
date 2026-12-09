/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  getSearchableColumnIds,
  useAggregateShell,
  useAsyncSearchList,
  useBreadcrumbs,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLandmark } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPartnerPaymentMethod,
  type BusinessPartnerPortalPaymentMethod,
} from '@src/src/app/aurora.types';
import {
  BUSINESS_PARTNER_LIST_CONFIG,
  getBusinessPartnerStandaloneColumns,
} from '../../business-partner';
import { PARTNER_PAYMENT_METHOD_DETAIL_CONFIG } from '../data-access/partner-payment-method.detail-config';
import { PARTNER_PAYMENT_METHOD_LIST_CONFIG } from '../data-access/partner-payment-method.list-config';
import { PartnerPaymentMethodFormComponent } from './partner-payment-method-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    PartnerPaymentMethodFormComponent,
  ],
  providers: [provideIcons({ lucideLandmark }), provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideLandmark"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('business-partner-portal.partner-payment-method.PartnerPaymentMethod') }}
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
            form="partner-payment-method-form"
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
              {{ t('business-partner-portal.partner-payment-method.PartnerPaymentMethodDetails') }}
            </h3>
            <p hlmCardDescription>
              {{
                t(
                  'business-partner-portal.partner-payment-method.PartnerPaymentMethodDetailsDescription'
                )
              }}
            </p>
          </div>
          <div hlmCardContent>
            <au-partner-payment-method-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [businessPartnerOptions]="businessPartner.options()"
              [businessPartnerLoading]="businessPartner.loading()"
              [paymentMethodOptions]="paymentMethodOptions()"
              (businessPartnerSearch)="businessPartner.onSearch($event)"
              (businessPartnerLoadMore)="businessPartner.onLoadMore()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class PartnerPaymentMethodDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BusinessPartnerPortalPartnerPaymentMethod>({
    listConfig: PARTNER_PAYMENT_METHOD_LIST_CONFIG,
    detailConfig: PARTNER_PAYMENT_METHOD_DETAIL_CONFIG,
  });

  protected readonly businessPartner = useAsyncSearchList<BusinessPartnerPortalBusinessPartner>({
    listConfig: BUSINESS_PARTNER_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getBusinessPartnerStandaloneColumns({ translator: this.transloco }),
    ),
    relations: { tenant: true },
    /* The resolver seeds only the first page of options: prepend the linked record so the select can show it. */
    initial: (() => {
      const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
        | {
            item?: BusinessPartnerPortalPartnerPaymentMethod | null;
            businessPartnerOptions?: BusinessPartnerPortalBusinessPartner[];
          }
        | null
        | undefined;
      const options = data?.businessPartnerOptions ?? [];
      const linked = data?.item?.businessPartner;
      return linked && !options.some((option) => option.id === linked.id)
        ? [linked, ...options]
        : options;
    })(),
  });
  readonly paymentMethodOptions = signal<BusinessPartnerPortalPaymentMethod[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.PartnerPaymentMethods',
      link: '/business-partner-portal/partner-payment-method',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BusinessPartnerPortalPartnerPaymentMethod | null;
          businessPartnerOptions?: BusinessPartnerPortalBusinessPartner[];
          paymentMethodOptions?: BusinessPartnerPortalPaymentMethod[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.paymentMethodOptions.set(data?.paymentMethodOptions ?? []);
  }

  async onSave(value: BusinessPartnerPortalPartnerPaymentMethod): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/partner-payment-method']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/partner-payment-method']);
  }
}
