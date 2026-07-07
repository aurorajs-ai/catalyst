/**
 * Dumb presentational component: engine-version comparison table (spec `backtesting-view`,
 * "Engine-version comparison table"). Rows are pre-derived by `deriveEngineVersionRows` (pure,
 * tested) — this component only renders them and emphasizes the best value per column.
 *
 * Hand-authored `<table hlmTable>` (not `<au-data-table>`): this is a small, static, non-sortable
 * comparison of a handful of engine versions — the TanStack-backed `<au-data-table>` infra is
 * built for server-paginated/sortable/filterable lists, which is not this table's shape.
 */
import { Component, computed, input } from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { formatEsNumber } from '../nullable-value/es-number-format';
import { NullableValue } from '../nullable-value/nullable-value.component';
import type { EngineVersionRow } from './engine-version-table.derive';

@Component({
  selector: 'au-engine-version-table',
  imports: [HlmTableImports, HlmBadgeImports, NullableValue],
  template: `
    <div
      class="w-full overflow-auto rounded-md border"
      hlmTableContainer
    >
      <table hlmTable>
        <thead hlmTHead>
          <tr hlmTr>
            <th hlmTh>{{ versionHeaderLabel() }}</th>
            <th hlmTh>{{ monotonicityHeaderLabel() }}</th>
            <th hlmTh>{{ spreadHeaderLabel() }}</th>
            <th hlmTh>{{ hitRateHeaderLabel() }}</th>
            <th hlmTh>{{ nHeaderLabel() }}</th>
          </tr>
        </thead>
        <tbody hlmTBody>
          @for (row of rows(); track row.engineVersion) {
            <tr hlmTr>
              <td hlmTd>
                <div class="flex items-center gap-2">
                  <span class="font-mono">v{{ row.engineVersion }}</span>
                  @if (row.isMostRecent) {
                    <span
                      class="text-xs"
                      hlmBadge
                      variant="outline"
                    >
                      {{ mostRecentLabel() }}
                    </span>
                  }
                </div>
              </td>
              <td hlmTd>
                @if (row.isMonotonic) {
                  <span
                    class="bg-success/10 text-success dark:bg-success/20 border-transparent"
                    hlmBadge
                  >
                    {{ monotonicLabel() }}
                  </span>
                } @else {
                  <span
                    hlmBadge
                    variant="destructive"
                  >
                    {{ notMonotonicLabel() }}
                  </span>
                }
              </td>
              <td hlmTd>
                <span [class.text-success]="isBestSpread(row)">
                  <au-nullable-value
                    [value]="displaySpread(row)"
                    [digits]="1"
                    [noDataLabel]="noDataLabel()"
                    suffix="pp"
                  />
                </span>
              </td>
              <!--
                Hit-rate is DEFERRED, not computed: the PRD's "hit-rate por cubo del baremo" is a
                baremo-validation / V6 (decision_review) decision-level metric with no backing field
                on backtest-run/backtest-result. Rendered as the first-class "— sin dato" state (the
                pattern-setter the other 8 views reuse) until the V6 data source lands — "sin dato"
                here is BY DESIGN, not a bug.
              -->
              <td hlmTd>
                <au-nullable-value
                  [value]="null"
                  [noDataLabel]="noDataLabel()"
                />
              </td>
              <td hlmTd>{{ formatN(row.n) }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class EngineVersionTable {
  readonly rows = input.required<EngineVersionRow[]>();

  // Text is `input()` with Spanish defaults, not `*transloco` — mirrors `WorkbenchPageShell`'s
  // established pattern: the consuming page already wraps everything in its own
  // `*transloco scope:'gap-finder'` and passes the resolved strings down.
  readonly versionHeaderLabel = input('Versión');
  readonly monotonicityHeaderLabel = input('Monotonía');
  readonly spreadHeaderLabel = input('Spread');
  readonly hitRateHeaderLabel = input('Tasa de acierto');
  readonly nHeaderLabel = input('n');
  readonly mostRecentLabel = input('Más reciente');
  readonly monotonicLabel = input('Monotónica');
  readonly notMonotonicLabel = input('No monotónica');
  readonly noDataLabel = input('— sin dato');

  private readonly bestSpread = computed(() =>
    this.rows().reduce<number | null>(
      (best, row) =>
        row.topBottomSpread === null
          ? best
          : best === null
            ? row.topBottomSpread
            : Math.max(best, row.topBottomSpread),
      null,
    ),
  );

  protected isBestSpread(row: EngineVersionRow): boolean {
    return row.topBottomSpread !== null && row.topBottomSpread === this.bestSpread();
  }

  /**
   * `topBottomSpread` is persisted as a FRACTION (e.g. `0.45` = 45%), NOT as a percentage
   * already — convert to percentage points (×100, rounded to 1 decimal) for display only; the
   * comparison in `isBestSpread` above stays on the raw fraction since both sides share the same
   * unit and the relative ranking is unaffected by the scale.
   */
  protected displaySpread(row: EngineVersionRow): number | null {
    return row.topBottomSpread === null ? null : Math.round(row.topBottomSpread * 1000) / 10;
  }

  /** es-ES formatting for the `n` sample-size column (integer — no decimals). */
  protected formatN(n: number): string {
    return formatEsNumber(n, 0);
  }
}
