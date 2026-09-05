/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideListChecks } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type BillerBillingRunStage } from '@src/src/app/aurora.types';
import { BILLING_RUN_STAGE_DETAIL_CONFIG } from '../data-access/billing-run-stage.detail-config';
import { BILLING_RUN_STAGE_LIST_CONFIG } from '../data-access/billing-run-stage.list-config';
import { BillingRunStageFormComponent } from './billing-run-stage-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    BillingRunStageFormComponent,
  ],
  providers: [provideIcons({ lucideListChecks }), provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideListChecks"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('biller.billing-run-stage.BillingRunStage') }}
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
            form="billing-run-stage-form"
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
            <h3 hlmCardTitle>{{ t('biller.billing-run-stage.BillingRunStageDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('biller.billing-run-stage.BillingRunStageDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-billing-run-stage-form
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
export default class BillingRunStageDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BillerBillingRunStage>({
    listConfig: BILLING_RUN_STAGE_LIST_CONFIG,
    detailConfig: BILLING_RUN_STAGE_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.BillingRunStages', link: '/biller/billing-run-stage' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as BillerBillingRunStage | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: BillerBillingRunStage): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/biller/billing-run-stage']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/biller/billing-run-stage']);
  }
}
