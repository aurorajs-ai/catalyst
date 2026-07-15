/**
 * Dumb presentational stat: budget `hlm-progress` + the 80% amber threshold marker + bell (handoff
 * §V7, stat 3 of 3, design D7/D9). `budgetUsd: null` renders "presupuesto no configurado" and an
 * INDETERMINATE bar — never a fabricated 0%/100% ratio. The bell only lights up when a budget IS
 * configured AND month-to-date spend has reached the threshold (design D7).
 */
import { Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell } from '@ng-icons/lucide';
import { HlmProgressImports } from '@spartan-ng/helm/progress';
import { AI_BUDGET_THRESHOLD_PCT, deriveBudgetProgressPct, deriveBudgetThresholdActive } from './ai-costs.derive';

@Component({
  selector: 'au-budget-progress-stat',
  imports: [HlmProgressImports, NgIcon],
  providers: [provideIcons({ lucideBell })],
  host: { class: 'block' },
  template: `
    <div class="flex items-center gap-2">
      <span class="text-sm font-medium">{{ title() }}</span>
      @if (thresholdActive()) {
        <ng-icon
          data-testid="budget-threshold-bell"
          name="lucideBell"
          class="text-warning"
          [attr.aria-label]="thresholdReachedLabel()"
        />
      }
    </div>

    <!-- Explicit null check (F1 fix): an "as"-bound truthy check treats the value 0 as falsy, and
         0 is a legitimate, non-null progress percentage (a configured budget with zero
         month-to-date spend) — a truthy check would wrongly fall through to the unconfigured
         branch. Same convention as NullableValue: check "=== null" explicitly, first. -->
    @if (progressPct() === null) {
      <p
        data-testid="budget-unconfigured"
        class="text-muted-foreground mt-2 text-sm"
      >
        {{ unconfiguredLabel() }}
      </p>
    } @else {
      <div class="relative mt-2">
        <hlm-progress [value]="progressPct()">
          <hlm-progress-indicator />
        </hlm-progress>
        <!-- 80% amber threshold marker (design D7) — purely visual, no server-side alert. -->
        <div
          data-testid="budget-threshold-marker"
          class="bg-warning absolute top-0 h-1.5 w-px"
          [style.left.%]="AI_BUDGET_THRESHOLD_PCT * 100"
        ></div>
      </div>
    }
  `,
})
export class BudgetProgressStat {
  readonly monthToDateUsd = input.required<number>();
  readonly budgetUsd = input.required<number | null>();

  readonly title = input('Presupuesto');
  readonly unconfiguredLabel = input('presupuesto no configurado');
  readonly thresholdReachedLabel = input('umbral del 80% alcanzado');

  protected readonly AI_BUDGET_THRESHOLD_PCT = AI_BUDGET_THRESHOLD_PCT;

  protected readonly progressPct = computed(() =>
    deriveBudgetProgressPct(this.monthToDateUsd(), this.budgetUsd()),
  );

  protected readonly thresholdActive = computed(() =>
    deriveBudgetThresholdActive(this.monthToDateUsd(), this.budgetUsd()),
  );
}
