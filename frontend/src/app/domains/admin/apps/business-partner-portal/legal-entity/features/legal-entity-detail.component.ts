/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLandmark, lucideTriangleAlert } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalLegalEntity,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { LEGAL_ENTITY_DETAIL_CONFIG } from '../data-access/legal-entity.detail-config';
import { LEGAL_ENTITY_LIST_CONFIG } from '../data-access/legal-entity.list-config';
import { LegalEntityFormComponent } from './legal-entity-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    /* #region customizations */
    HlmAlertImports,
    /* #endregion customizations */
    LegalEntityFormComponent,
  ],
  providers: [
    provideIcons({
      lucideLandmark,
      /* #region customizations */
      lucideTriangleAlert,
      /* #endregion customizations */
    }),
    provideTranslocoScope('business-partner-portal'),
  ],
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
            {{ t('business-partner-portal.legal-entity.LegalEntity') }}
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
            form="legal-entity-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- #region customizations -->
        <!-- BR-BPP-LEGAL-ENTITY-001: visible flag when the company is missing
             what the automatic invoice ingestion flow needs. Edit mode only —
             a brand-new record is always incomplete and would just be noise. -->
        @if (showIncompleteConfigurationAlert()) {
          <div
            hlmAlert
            variant="destructive"
          >
            <ng-icon
              name="lucideTriangleAlert"
              class="text-[1em]"
            />
            <h5 hlmAlertTitle>
              {{ t('business-partner-portal.legal-entity.ConfigurationIncomplete') }}
            </h5>
            <p hlmAlertDescription>
              {{ t('business-partner-portal.legal-entity.ConfigurationIncompleteDescription') }}
            </p>
          </div>
        }
        <!-- #endregion customizations -->

        <!-- Form card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('business-partner-portal.legal-entity.LegalEntityDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('business-partner-portal.legal-entity.LegalEntityDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-legal-entity-form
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
export default class LegalEntityDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BusinessPartnerPortalLegalEntity>({
    listConfig: LEGAL_ENTITY_LIST_CONFIG,
    detailConfig: LEGAL_ENTITY_DETAIL_CONFIG,
  });

  readonly countryOptions = signal<CommonCountry[]>([]);
  readonly administrativeAreaLevel1Options = signal<CommonAdministrativeAreaLevel1[]>([]);
  readonly administrativeAreaLevel2Options = signal<CommonAdministrativeAreaLevel2[]>([]);
  readonly administrativeAreaLevel3Options = signal<CommonAdministrativeAreaLevel3[]>([]);

  /* #region customizations */
  // BR-BPP-LEGAL-ENTITY-001: readOnly excludes isConfigurationComplete from
  // the generated form entirely, so the indicator is hand-written here.
  readonly showIncompleteConfigurationAlert = computed(
    () => this.mode() === 'edit' && this.shell.initial()?.isConfigurationComplete === false,
  );
  /* #endregion customizations */

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.LegalEntities', link: '/business-partner-portal/legal-entity' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BusinessPartnerPortalLegalEntity | null;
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

  async onSave(value: BusinessPartnerPortalLegalEntity): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.F' : 'Saved.F';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/legal-entity']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/legal-entity']);
  }
}
