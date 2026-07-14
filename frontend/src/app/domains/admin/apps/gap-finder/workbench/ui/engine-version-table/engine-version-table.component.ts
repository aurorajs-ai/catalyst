/**
 * Dumb presentational component: engine-version comparison table (spec `backtesting-view`,
 * "Engine-version comparison table"). Rows are pre-derived by `deriveEngineVersionRows` (pure,
 * tested) — this component only renders them.
 *
 * Versions run as COLUMNS, metrics as ROW labels (design.md V9: "tabla v1.2 vs v1.3: monotonía,
 * spread, hit-rate, n; la mejor en verde 600") — a side-by-side comparison, not a per-run listing.
 * `rows()` (one `EngineVersionRow` per engine version, from `deriveEngineVersionRows`) is iterated
 * ONCE per metric row via nested `@for`; this is a template transpose, not a data transform — no
 * new pure logic to extract/test, `EngineVersionRow` already carries every field a column needs
 * (`isMonotonic`, `topBottomSpread`, `n`). Degrades gracefully to a single column with one run.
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
            <th
              hlmTh
              scope="col"
            >
              <span class="sr-only">{{ versionHeaderLabel() }}</span>
            </th>
            @for (row of rows(); track row.engineVersion) {
              <th
                hlmTh
                scope="col"
              >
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
              </th>
            }
          </tr>
        </thead>
        <tbody hlmTBody>
          <tr hlmTr>
            <th
              hlmTh
              scope="row"
            >
              {{ monotonicityHeaderLabel() }}
            </th>
            @for (row of rows(); track row.engineVersion) {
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
            }
          </tr>
          <tr hlmTr>
            <th
              hlmTh
              scope="row"
            >
              {{ spreadHeaderLabel() }}
            </th>
            @for (row of rows(); track row.engineVersion) {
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
            }
          </tr>
          <!--
            Hit-rate (add-gap-finder-postmortem-review, task 7.1): lit up from
            gapFinderPostMortem.hitRateByVerdict — a SINGLE overall, n-weighted rate (real
            decisions aren't tagged per engine version, so it cannot be split per column), applied
            identically to every row. row.hitRate is null until the caller passes verdict data
            (or every cube still has n:0) — same first-class sin-dato state as before.
          -->
          <tr hlmTr>
            <th
              hlmTh
              scope="row"
            >
              {{ hitRateHeaderLabel() }}
            </th>
            @for (row of rows(); track row.engineVersion) {
              <td hlmTd>
                <au-nullable-value
                  [value]="row.hitRate?.rate ?? null"
                  [digits]="1"
                  [noDataLabel]="noDataLabel()"
                  suffix="%"
                />
              </td>
            }
          </tr>
          <tr hlmTr>
            <th
              hlmTh
              scope="row"
            >
              {{ nHeaderLabel() }}
            </th>
            @for (row of rows(); track row.engineVersion) {
              <td hlmTd>{{ formatN(row.n) }}</td>
            }
          </tr>
        </tbody>
      </table>
    </div>
    <p class="text-muted-foreground mt-2 text-xs">{{ hitRateFootnoteLabel() }}</p>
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
  /**
   * Hit-rate footnote (dual code-review, add-gap-finder-postmortem-review): the same n-weighted
   * overall rate is shown on every column (see comment above the hit-rate row) — this clarifies
   * that for a reader who could otherwise assume it is per engine version.
   */
  readonly hitRateFootnoteLabel = input(
    'Tasa global de acierto de todas las decisiones (no desglosada por versión)',
  );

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
