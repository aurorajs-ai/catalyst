/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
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
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { ADMINISTRATIVE_AREA_LEVEL_3_DETAIL_CONFIG } from '../data-access/administrative-area-level-3.detail-config';
import { ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG } from '../data-access/administrative-area-level-3.list-config';
import { AdministrativeAreaLevel3FormComponent } from './administrative-area-level-3-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    AdministrativeAreaLevel3FormComponent,
  ],
  providers: [provideIcons({ lucideMapPin }), provideTranslocoScope('common')],
  template: `
    <ng-container *transloco="let t; scope: 'common'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideMapPin"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('common.administrative-area-level-3.AdministrativeAreaLevel3') }}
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
            form="administrative-area-level-3-form"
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
              {{ t('common.administrative-area-level-3.AdministrativeAreaLevel3Details') }}
            </h3>
            <p hlmCardDescription>
              {{
                t('common.administrative-area-level-3.AdministrativeAreaLevel3DetailsDescription')
              }}
            </p>
          </div>
          <div hlmCardContent>
            <au-administrative-area-level-3-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [countryOptions]="countryOptions()"
              [administrativeAreaLevel1Options]="administrativeAreaLevel1Options()"
              [administrativeAreaLevel2Options]="administrativeAreaLevel2Options()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class AdministrativeAreaLevel3DetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<CommonAdministrativeAreaLevel3>({
    listConfig: ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG,
    detailConfig: ADMINISTRATIVE_AREA_LEVEL_3_DETAIL_CONFIG,
  });

  readonly countryOptions = signal<CommonCountry[]>([]);
  readonly administrativeAreaLevel1Options = signal<CommonAdministrativeAreaLevel1[]>([]);
  readonly administrativeAreaLevel2Options = signal<CommonAdministrativeAreaLevel2[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.AdministrativeAreasLevel3',
      link: '/common/administrative-area-level-3',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: CommonAdministrativeAreaLevel3 | null;
          countryOptions?: CommonCountry[];
          administrativeAreaLevel1Options?: CommonAdministrativeAreaLevel1[];
          administrativeAreaLevel2Options?: CommonAdministrativeAreaLevel2[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.countryOptions.set(data?.countryOptions ?? []);
    this.administrativeAreaLevel1Options.set(data?.administrativeAreaLevel1Options ?? []);
    this.administrativeAreaLevel2Options.set(data?.administrativeAreaLevel2Options ?? []);
  }

  async onSave(value: CommonAdministrativeAreaLevel3): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.F' : 'Saved.F';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/common/administrative-area-level-3']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/common/administrative-area-level-3']);
  }
}
