/**
 * Dumb presentational component: Spread Q5-Q1 per subperiod as microbars (spec `backtesting-view`,
 * "Spread Q5-Q1 microbars per subperiod"). The spread itself is derived by
 * `deriveSubperiodSpread` (pure, tested) — this component only renders it. A `null` spread renders
 * via `<au-nullable-value>` ("— sin dato"), never a computed zero.
 */
import { Component, computed, input } from '@angular/core';
import type { SubperiodBucketMeans } from '../../data-access/backtesting.types';
import { NullableValue } from '../nullable-value/nullable-value.component';
import { deriveSubperiodSpread, type SubperiodSpread } from './spread-microbars.derive';

/**
 * Visual scale cap (pp) — spreads beyond this still render a full-width bar (clamped, not
 * cropped). `fwdReturn*` (and therefore the derived spread from `deriveSubperiodSpread`) is
 * persisted as a FRACTION (e.g. `0.123` = 12.3%), NOT as a percentage already — this component
 * converts ×100 below before comparing against this cap, which is expressed in percentage-point
 * units.
 */
const MICROBAR_SCALE_MAX_PP = 30;

interface SubperiodSpreadBar extends SubperiodSpread {
  /** 0-100, clamped — width of the microbar as a percentage of `MICROBAR_SCALE_MAX_PP`. */
  widthPercent: number;
}

@Component({
  selector: 'au-spread-microbars',
  imports: [NullableValue],
  template: `
    <ul class="space-y-2">
      @for (bar of bars(); track bar.subperiod) {
        <li class="flex items-center gap-3">
          <span class="text-muted-foreground w-16 shrink-0 text-xs">
            {{ bar.subperiod === 'first' ? firstHalfLabel() : secondHalfLabel() }}
          </span>
          <div class="bg-muted h-2 flex-1 overflow-hidden rounded-full">
            @if (bar.spreadPp !== null) {
              <div
                class="h-full rounded-full"
                [style.width.%]="bar.widthPercent"
                [class.bg-destructive]="bar.spreadPp < 0"
                [class.bg-green-500]="bar.spreadPp >= 0"
              ></div>
            }
          </div>
          <au-nullable-value
            [value]="bar.spreadPp"
            [digits]="1"
            [noDataLabel]="noDataLabel()"
            suffix="pp"
          />
        </li>
      }
    </ul>
  `,
})
export class SpreadMicrobars {
  readonly subperiodStability = input.required<SubperiodBucketMeans[]>();

  // Text is `input()` with Spanish defaults, not `*transloco` — mirrors `WorkbenchPageShell`'s
  // established pattern: the consuming page already wraps everything in its own
  // `*transloco scope:'gap-finder'` and passes the resolved strings down.
  readonly firstHalfLabel = input('Primera mitad');
  readonly secondHalfLabel = input('Segunda mitad');
  readonly noDataLabel = input('— sin dato');

  protected readonly bars = computed<SubperiodSpreadBar[]>(() =>
    deriveSubperiodSpread(this.subperiodStability()).map((bar) => {
      // `deriveSubperiodSpread` returns the spread as a FRACTION despite the `spreadPp` field
      // name — convert to percentage points here (×100, rounded to 1 decimal), the single place
      // this component treats the value as pp, for both display and the width scale below.
      const spreadPp = bar.spreadPp === null ? null : Math.round(bar.spreadPp * 1000) / 10;
      return {
        ...bar,
        spreadPp,
        widthPercent:
          spreadPp === null ? 0 : Math.min(100, (Math.abs(spreadPp) / MICROBAR_SCALE_MAX_PP) * 100),
      };
    }),
  );
}
