/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLayers } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type BusinessPartnerPortalTaxGroup } from '@src/src/app/aurora.types';
import { TAX_GROUP_DETAIL_CONFIG } from '../data-access/tax-group.detail-config';
import { TAX_GROUP_LIST_CONFIG } from '../data-access/tax-group.list-config';
import { TaxGroupFormComponent } from './tax-group-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    TaxGroupFormComponent,
  ],
  providers: [provideIcons({ lucideLayers }), provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideLayers"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('business-partner-portal.tax-group.TaxGroup') }}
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
            form="tax-group-form"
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
            <h3 hlmCardTitle>{{ t('business-partner-portal.tax-group.TaxGroupDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('business-partner-portal.tax-group.TaxGroupDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-tax-group-form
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
export default class TaxGroupDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BusinessPartnerPortalTaxGroup>({
    listConfig: TAX_GROUP_LIST_CONFIG,
    detailConfig: TAX_GROUP_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.TaxGroups', link: '/business-partner-portal/tax-group' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as
      BusinessPartnerPortalTaxGroup | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: BusinessPartnerPortalTaxGroup): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/tax-group']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/tax-group']);
  }
}
