/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMapPin } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalPartnerAddress,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { PARTNER_ADDRESS_DETAIL_CONFIG } from '../data-access/partner-address.detail-config';
import { PARTNER_ADDRESS_LIST_CONFIG } from '../data-access/partner-address.list-config';
import { PartnerAddressFormComponent } from './partner-address-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    PartnerAddressFormComponent,
  ],
  providers: [provideIcons({ lucideMapPin }), provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideMapPin"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('business-partner-portal.partner-address.PartnerAddress') }}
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
            form="partner-address-form"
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
              {{ t('business-partner-portal.partner-address.PartnerAddressDetails') }}
            </h3>
            <p hlmCardDescription>
              {{ t('business-partner-portal.partner-address.PartnerAddressDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-partner-address-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [countryOptions]="countryOptions()"
              [administrativeAreaLevel1Options]="administrativeAreaLevel1Options()"
              [administrativeAreaLevel2Options]="administrativeAreaLevel2Options()"
              [administrativeAreaLevel3Options]="administrativeAreaLevel3Options()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class PartnerAddressDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BusinessPartnerPortalPartnerAddress>({
    listConfig: PARTNER_ADDRESS_LIST_CONFIG,
    detailConfig: PARTNER_ADDRESS_DETAIL_CONFIG,
  });

  readonly countryOptions = signal<CommonCountry[]>([]);
  readonly administrativeAreaLevel1Options = signal<CommonAdministrativeAreaLevel1[]>([]);
  readonly administrativeAreaLevel2Options = signal<CommonAdministrativeAreaLevel2[]>([]);
  readonly administrativeAreaLevel3Options = signal<CommonAdministrativeAreaLevel3[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.PartnerAddresses',
      link: '/business-partner-portal/partner-address',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BusinessPartnerPortalPartnerAddress | null;
          countryOptions?: CommonCountry[];
          administrativeAreaLevel1Options?: CommonAdministrativeAreaLevel1[];
          administrativeAreaLevel2Options?: CommonAdministrativeAreaLevel2[];
          administrativeAreaLevel3Options?: CommonAdministrativeAreaLevel3[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.countryOptions.set(data?.countryOptions ?? []);
    this.administrativeAreaLevel1Options.set(data?.administrativeAreaLevel1Options ?? []);
    this.administrativeAreaLevel2Options.set(data?.administrativeAreaLevel2Options ?? []);
    this.administrativeAreaLevel3Options.set(data?.administrativeAreaLevel3Options ?? []);
  }

  async onSave(value: BusinessPartnerPortalPartnerAddress): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/partner-address']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/partner-address']);
  }
}
