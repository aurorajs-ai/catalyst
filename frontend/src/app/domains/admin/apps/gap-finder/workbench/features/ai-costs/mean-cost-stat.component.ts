/**
 * Dumb presentational stat: "coste medio por estudio" + signed delta vs. the previous month
 * (handoff §V7, stat 2 of 3, design D4). `null` mean/delta render via `NullableValue` — never a
 * fabricated 0/division-by-zero, never a fabricated `+100%` under two months of data.
 */
import { Component, computed, input } from '@angular/core';
import { NullableValue } from '../../ui/nullable-value/nullable-value.component';
import { deriveCostDeltaTone } from './ai-costs.derive';

const TONE_CLASS = {
  success: 'text-success',
  destructive: 'text-destructive',
  muted: 'text-muted-foreground',
} as const;

@Component({
  selector: 'au-mean-cost-stat',
  imports: [NullableValue],
  template: `
    <p class="font-mono text-3xl font-semibold tabular-nums">
      <au-nullable-value
        [value]="meanCostPerStudyUsd()"
        [digits]="2"
        suffix=" €"
        [noDataLabel]="noDataLabel()"
      />
    </p>
    <p
      class="mt-1 text-sm"
      [class]="toneClass()"
    >
      <au-nullable-value
        [value]="meanCostPerStudyDeltaUsd()"
        [digits]="2"
        suffix=" €"
        [noDataLabel]="noDataLabel()"
      />
      {{ vsLastMonthLabel() }}
    </p>
  `,
})
export class MeanCostStat {
  readonly meanCostPerStudyUsd = input.required<number | null>();
  readonly meanCostPerStudyDeltaUsd = input.required<number | null>();

  readonly vsLastMonthLabel = input('vs. mes anterior');
  readonly noDataLabel = input('— sin dato');

  protected readonly toneClass = computed(
    () => TONE_CLASS[deriveCostDeltaTone(this.meanCostPerStudyDeltaUsd())],
  );
}
