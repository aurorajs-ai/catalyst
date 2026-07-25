/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLandmark } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPaymentCollectionMode,
  type BusinessPartnerPortalPaymentMode,
} from '@src/src/app/aurora.types';
import { PAYMENT_COLLECTION_MODE_DETAIL_CONFIG } from '../data-access/payment-collection-mode.detail-config';
import { PAYMENT_COLLECTION_MODE_LIST_CONFIG } from '../data-access/payment-collection-mode.list-config';
import { PaymentCollectionModeFormComponent } from './payment-collection-mode-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    PaymentCollectionModeFormComponent,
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
            {{ t('business-partner-portal.payment-collection-mode.PaymentCollectionMode') }}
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
            form="payment-collection-mode-form"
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
                t('business-partner-portal.payment-collection-mode.PaymentCollectionModeDetails')
              }}
            </h3>
            <p hlmCardDescription>
              {{
                t(
                  'business-partner-portal.payment-collection-mode.PaymentCollectionModeDetailsDescription'
                )
              }}
            </p>
          </div>
          <div hlmCardContent>
            <au-payment-collection-mode-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [businessPartnerOptions]="businessPartnerOptions()"
              [paymentModeOptions]="paymentModeOptions()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class PaymentCollectionModeDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BusinessPartnerPortalPaymentCollectionMode>({
    listConfig: PAYMENT_COLLECTION_MODE_LIST_CONFIG,
    detailConfig: PAYMENT_COLLECTION_MODE_DETAIL_CONFIG,
  });

  readonly businessPartnerOptions = signal<BusinessPartnerPortalBusinessPartner[]>([]);
  readonly paymentModeOptions = signal<BusinessPartnerPortalPaymentMode[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.PaymentCollectionModes',
      link: '/business-partner-portal/payment-collection-mode',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BusinessPartnerPortalPaymentCollectionMode | null;
          businessPartnerOptions?: BusinessPartnerPortalBusinessPartner[];
          paymentModeOptions?: BusinessPartnerPortalPaymentMode[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.businessPartnerOptions.set(data?.businessPartnerOptions ?? []);
    this.paymentModeOptions.set(data?.paymentModeOptions ?? []);
  }

  async onSave(value: BusinessPartnerPortalPaymentCollectionMode): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/payment-collection-mode']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/payment-collection-mode']);
  }
}
