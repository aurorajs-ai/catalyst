/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlayCircle } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type BillerBillingRun } from '@src/src/app/aurora.types';
import { BILLING_RUN_DETAIL_CONFIG } from '../data-access/billing-run.detail-config';
import { BILLING_RUN_LIST_CONFIG } from '../data-access/billing-run.list-config';
import { BillingRunFormComponent } from './billing-run-form.component';
// #region customizations
import { lastValueFrom } from 'rxjs';
import { BillingRunControlService } from '../data-access/billing-run-control.service';
import { resolveStageSteps } from '../data-access/billing-run.derive';
import { useBillingRunPolling } from '../data-access/use-billing-run-polling';
import { BillingRunErrorsComponent } from './billing-run-errors.component';
import { BillingRunStepperComponent } from './billing-run-stepper.component';
// #endregion

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    BillingRunFormComponent,
    // #region customizations
    BillingRunStepperComponent,
    BillingRunErrorsComponent,
    // #endregion
  ],
  providers: [provideIcons({ lucidePlayCircle }), provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between gap-4">
          <!-- #region customizations -->
          <div>
            <!-- #endregion -->
            <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <ng-icon
                name="lucidePlayCircle"
                class="text-[1em]"
              />
              {{ mode() === 'new' ? t('Create') : t('Edit') }}
              {{ t('biller.billing-run.BillingRun') }}
            </h1>
            <!-- #region customizations -->
            <p class="text-muted-foreground mt-1 text-sm">
              {{ t('biller.billing-run.DetailSubtitle') }}
            </p>
          </div>
          <!-- #endregion -->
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
            form="billing-run-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- #region customizations -->
        @if (mode() === 'edit') {
          <section hlmCard>
            <div
              class="pt-6"
              hlmCardContent
            >
              @if (polling.failed()) {
                <div class="mb-4 flex flex-wrap items-center gap-3 rounded-md border p-3">
                  <p class="text-destructive text-sm">
                    {{ t('biller.billing-run.ProgressUnreadable') }}
                  </p>
                  <button
                    type="button"
                    hlmBtn
                    size="sm"
                    variant="outline"
                    (click)="polling.restart()"
                  >
                    {{ t('biller.billing-run.RestartPolling') }}
                  </button>
                </div>
              }
              <au-billing-run-stepper
                [steps]="stageSteps()"
                [state]="polling.run()?.state ?? null"
              />
            </div>
          </section>

          <section hlmCard>
            <div
              class="pt-6"
              hlmCardContent
            >
              <au-billing-run-errors
                [errors]="polling.errors()"
                (retry)="onRetryCustomer($event.customerId)"
              />
            </div>
          </section>
        }
        <!-- #endregion -->

        <!-- Form card -->
        <section
          class="max-w-lg"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('biller.billing-run.BillingRunDetails') }}</h3>
            <p hlmCardDescription>{{ t('biller.billing-run.BillingRunDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-billing-run-form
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
export default class BillingRunDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BillerBillingRun>({
    listConfig: BILLING_RUN_LIST_CONFIG,
    detailConfig: BILLING_RUN_DETAIL_CONFIG,
  });

  // #region customizations
  private readonly control = inject(BillingRunControlService);

  /**
   * The route's run id, or null in `new` mode — the poll then issues nothing at all.
   * `edit/:id` is the screen the panel lives on; `/biller/billing-run/:id` does not exist and
   * adding it would be a routes edit (design D1).
   */
  private readonly runId = signal<string | null>(this.route.snapshot.params['id'] ?? null);

  protected readonly polling = useBillingRunPolling(() => this.runId());
  protected readonly stageSteps = computed(() => resolveStageSteps(this.polling.stages()));
  // #endregion

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.BillingRuns', link: '/biller/billing-run' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as BillerBillingRun | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: BillerBillingRun): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/biller/billing-run']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/biller/billing-run']);
  }

  // #region customizations
  /**
   * Re-enqueues ONE customer of this run. The retry is also what re-arms a poll that went idle on
   * `COMPLETED_WITH_ERRORS`: that state only advances because an operator pressed this.
   */
  async onRetryCustomer(customerId: string): Promise<void> {
    const runId = this.runId();
    if (!runId) return;

    try {
      await lastValueFrom(this.control.retryCustomer(runId, customerId));
      toast.success(this.transloco.translate('biller.billing-run.RetryRequested'));
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.polling.restart();
    }
  }
  // #endregion
}
