/**
 * Dumb presentational component: "Frescura FX" (design D8) — one row per currency pair with
 * `rateDate` (freshness of the RATE, a date-only `YYYY-MM-DD` field, `dd/MM` via the TZ-stable
 * `formatEsDateOnly` — NEVER `formatEsTimestamp`, which round-trips through `new Date()` local
 * getters and day-shifts a bare date in negative-UTC-offset zones) and `ingestedAt` (freshness of
 * the WRITE, a real instant, `formatEsTimestamp`). An empty array renders the `NullableValue`
 * sin-dato chip — never a fabricated pair/date.
 */
import { Component, computed, input } from '@angular/core';
import type { FxFreshness } from '../../data-access/system-health.graphql';
import { formatEsDateOnly } from '../../ui/nullable-value/es-date-only-format';
import { formatEsTimestamp } from '../../ui/nullable-value/es-timestamp-format';
import { NullableValue } from '../../ui/nullable-value/nullable-value.component';
import { sortFxFreshnessByPair } from './health.derive';

@Component({
  selector: 'au-fx-freshness-card',
  imports: [NullableValue],
  template: `
    @if (sortedRows().length === 0) {
      <au-nullable-value
        [value]="null"
        [noDataLabel]="noDataLabel()"
      />
    } @else {
      <ul class="space-y-2">
        @for (row of sortedRows(); track row.pair) {
          <li
            data-testid="fx-row"
            class="flex items-center justify-between text-sm"
          >
            <span class="font-mono font-medium">{{ row.pair }}</span>
            <span class="text-muted-foreground text-xs">
              {{ rateDateLabel() }}: {{ formatEsDateOnly(row.rateDate) }} · {{ ingestedAtLabel() }}:
              {{ formatEsTimestamp(row.ingestedAt) }}
            </span>
          </li>
        }
      </ul>
    }
  `,
})
export class FxFreshnessCard {
  readonly rows = input.required<FxFreshness[]>();

  readonly noDataLabel = input('— sin dato');
  readonly rateDateLabel = input('Tasa');
  readonly ingestedAtLabel = input('Ingestada');

  protected readonly formatEsTimestamp = formatEsTimestamp;
  protected readonly formatEsDateOnly = formatEsDateOnly;
  protected readonly sortedRows = computed(() => sortFxFreshnessByPair(this.rows()));
}
