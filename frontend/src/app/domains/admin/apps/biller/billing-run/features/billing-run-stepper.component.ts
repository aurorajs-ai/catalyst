import { Component, computed, input } from '@angular/core';
import { StatusBadge, type StatusColorMap } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { BillerBillingRunStateEnum } from '@src/src/app/aurora.types';
import { HlmProgressImports } from '@spartan-ng/helm/progress';
import { type StageStep } from './billing-run-panel.view';

/** Which colour each run state takes. The module owns the policy; `@aurora` only paints the token. */
export const BILLING_RUN_STATE_COLORS: StatusColorMap = {
  CREATED: 'gray',
  VALIDATING: 'blue',
  IN_PROGRESS: 'blue',
  COMPLETED: 'green',
  COMPLETED_WITH_ERRORS: 'amber',
  FAILED: 'red',
  CANCELLED: 'gray',
};

/**
 * The run's six stages with their persisted counters.
 *
 * The six rows are always rendered, whatever the engine has written so far: a launch returns the run
 * in `CREATED` with no stage row at all, and an empty area between pressing Facturar and the first
 * counter would read as "nothing is happening". A stage with no row is pending with zeros, never
 * missing.
 */
@Component({
  selector: 'au-billing-run-stepper',
  imports: [TranslocoDirective, StatusBadge, HlmProgressImports],
  providers: [provideTranslocoScope('biller')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'biller'"
      class="space-y-3"
    >
      <div class="flex items-center justify-between gap-4">
        <h3 class="text-base font-semibold">{{ t('biller.billing-run.Progress') }}</h3>
        <div
          class="flex items-center gap-2"
          data-testid="stepper-state"
        >
          <au-status-badge
            [status]="state()"
            [colors]="stateColors"
            prefix="biller.billing-run.State"
          />
        </div>
      </div>

      @if (starting()) {
        <p
          class="text-muted-foreground text-sm"
          data-testid="stepper-starting"
        >
          {{ t('biller.billing-run.Starting') }}
        </p>
      }

      <ol class="space-y-2">
        @for (step of steps(); track step.stage) {
          <li
            class="rounded-md border p-3"
            data-testid="stage-row"
            [attr.data-stage]="step.stage"
            [attr.data-status]="step.status"
            [class.border-primary]="step.status === 'current'"
            [class.opacity-60]="step.status === 'pending'"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-sm font-medium">
                {{ t('biller.billing-run-stage.Stage.' + step.stage) }}
              </span>
              <span class="text-muted-foreground text-xs">
                {{ t('biller.billing-run.StageStatus.' + step.status) }}
              </span>
            </div>

            @if (step.jobsTotal > 0) {
              <hlm-progress
                class="mt-2 h-1.5"
                [value]="step.jobsCompleted"
                [max]="step.jobsTotal"
              >
                <hlm-progress-indicator />
              </hlm-progress>
            }

            <div class="text-muted-foreground mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              <span>
                {{ t('biller.billing-run-stage.JobsTotal') }}:
                <span
                  class="text-foreground font-medium"
                  data-testid="stage-total"
                  >{{ step.jobsTotal }}</span
                >
              </span>
              <span>
                {{ t('biller.billing-run-stage.JobsCompleted') }}:
                <span
                  class="text-foreground font-medium"
                  data-testid="stage-completed"
                  >{{ step.jobsCompleted }}</span
                >
              </span>
              <span>
                {{ t('biller.billing-run-stage.JobsFailed') }}:
                <span
                  class="text-foreground font-medium"
                  data-testid="stage-failed"
                  >{{ step.jobsFailed }}</span
                >
              </span>
              <span>
                {{ t('biller.billing-run-stage.JobsPending') }}:
                <span
                  class="text-foreground font-medium"
                  data-testid="stage-pending"
                  >{{ step.jobsPending }}</span
                >
              </span>
            </div>
          </li>
        }
      </ol>
    </div>
  `,
})
export class BillingRunStepperComponent {
  readonly steps = input.required<StageStep[]>();
  readonly state = input<BillerBillingRunStateEnum | null>(null);

  protected readonly stateColors = BILLING_RUN_STATE_COLORS;

  /** Between the launch and the first counter the screen says the run is starting, never "no data". */
  protected readonly starting = computed(
    () =>
      this.state() === BillerBillingRunStateEnum.CREATED ||
      this.state() === BillerBillingRunStateEnum.VALIDATING,
  );
}
