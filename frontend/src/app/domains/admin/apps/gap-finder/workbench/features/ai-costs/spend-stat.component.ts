/**
 * Dumb presentational stat: "gasto del mes" (handoff §V7, stat 1 of 3) — mono big number + "de X €
 * presupuestados" subtitle. `budgetUsd: null` (design D9) renders "presupuesto no configurado"
 * instead of a fabricated subtitle — the spend figure itself is always real and shown.
 */
import { Component, computed, input } from '@angular/core';
import { formatEsNumber } from '../../ui/nullable-value/es-number-format';

@Component({
  selector: 'au-spend-stat',
  template: `
    <p class="font-mono text-3xl font-semibold tabular-nums">{{ formattedSpend() }} €</p>
    <p class="text-muted-foreground mt-1 text-sm">
      @if (formattedBudget(); as budget) {
        {{ ofBudgetLabel() }} {{ budget }} € {{ budgetedLabel() }}
      } @else {
        {{ budgetUnconfiguredLabel() }}
      }
    </p>
  `,
})
export class SpendStat {
  readonly monthToDateUsd = input.required<number>();
  readonly budgetUsd = input.required<number | null>();

  readonly ofBudgetLabel = input('de');
  readonly budgetedLabel = input('presupuestados');
  readonly budgetUnconfiguredLabel = input('presupuesto no configurado');

  protected readonly formattedSpend = computed(() => formatEsNumber(this.monthToDateUsd(), 2));
  protected readonly formattedBudget = computed(() => {
    const budget = this.budgetUsd();
    return budget === null ? null : formatEsNumber(budget, 2);
  });
}
