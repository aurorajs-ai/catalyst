/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBuilding2 } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalLegalEntity,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import { PartnerAddressListComponent } from '../../partner-address/features';
import { PartnerContactListComponent } from '../../partner-contact/features';
import { PartnerExtractionFieldListComponent } from '../../partner-extraction-field/features';
import { BUSINESS_PARTNER_DETAIL_CONFIG } from '../data-access/business-partner.detail-config';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../data-access/business-partner.list-config';
import { BusinessPartnerFormComponent } from './business-partner-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    BusinessPartnerFormComponent,
    PartnerContactListComponent,
    PartnerExtractionFieldListComponent,
    PartnerAddressListComponent,
  ],
  providers: [provideIcons({ lucideBuilding2 }), provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideBuilding2"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('business-partner-portal.business-partner.BusinessPartner') }}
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
            form="business-partner-form"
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
              {{ t('business-partner-portal.business-partner.BusinessPartnerDetails') }}
            </h3>
            <p hlmCardDescription>
              {{ t('business-partner-portal.business-partner.BusinessPartnerDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-business-partner-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [purchasesFiscalPositionOptions]="purchasesFiscalPositionOptions()"
              [legalEntityOptions]="legalEntityOptions()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>

        @if (mode() === 'edit') {
          <section
            class="mt-4"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>{{ t('business-partner-portal.partner-contact.Title') }}</h3>
            </div>
            <div hlmCardContent>
              <!-- #region AI customizations — thread parent tenantId to embed contacts (D5/D6) -->
              <au-partner-contact-list
                [parentFilter]="{ field: 'businessPartnerId', value: parentId() ?? '' }"
                [parentTenantId]="shell.initial()?.tenantId ?? ''"
                mode="embed"
                surface="card"
              />
              <!-- #endregion AI customizations -->
            </div>
          </section>
        }

        @if (mode() === 'edit') {
          <section
            class="mt-4"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>
                {{ t('business-partner-portal.partner-extraction-field.Title') }}
              </h3>
            </div>
            <div hlmCardContent>
              <au-partner-extraction-field-list
                [parentFilter]="{ field: 'businessPartnerId', value: parentId() ?? '' }"
                mode="embed"
                surface="card"
              />
            </div>
          </section>
        }

        @if (mode() === 'edit') {
          <section
            class="mt-4"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>{{ t('business-partner-portal.partner-address.Title') }}</h3>
            </div>
            <div hlmCardContent>
              <!-- #region AI customizations — thread parent tenantId to embed addresses (D5/D6) -->
              <au-partner-address-list
                [parentFilter]="{ field: 'businessPartnerId', value: parentId() ?? '' }"
                [parentTenantId]="shell.initial()?.tenantId ?? ''"
                mode="embed"
                surface="card"
              />
              <!-- #endregion AI customizations -->
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class BusinessPartnerDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<BusinessPartnerPortalBusinessPartner>({
    listConfig: BUSINESS_PARTNER_LIST_CONFIG,
    detailConfig: BUSINESS_PARTNER_DETAIL_CONFIG,
  });

  // Options for the `legalEntities` multiple-select field, resolved by the route (see
  // constructor) instead of fetched here — mirrors the other list resolvers in this module.
  readonly purchasesFiscalPositionOptions = signal<FiscalPosition[]>([]);
  readonly legalEntityOptions = signal<BusinessPartnerPortalLegalEntity[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.BusinessPartners',
      link: '/business-partner-portal/business-partner',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BusinessPartnerPortalBusinessPartner | null;
          purchasesFiscalPositionOptions?: FiscalPosition[];
          legalEntityOptions?: BusinessPartnerPortalLegalEntity[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.purchasesFiscalPositionOptions.set(data?.purchasesFiscalPositionOptions ?? []);
    this.legalEntityOptions.set(data?.legalEntityOptions ?? []);
  }

  async onSave(value: BusinessPartnerPortalBusinessPartner): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/business-partner']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/business-partner']);
  }
}
