/**
 * `SentimentMatrix` — 3×3 grid: rows = valuation (Sobrevalorada/En precio/Infravalorada, derived
 * from `study.verdict` via `deriveValuationRow`), columns = sentiment bucket
 * (Negativo/Neutro/Positivo). V3 report layout (design_handoff_valuation_gap_finder/README.md §V3,
 * "SentimentMatrix 3×3 … celda activa: tinte success 18% + borde success + ticker en 700; nota
 * 'zona contrarian'").
 *
 * The grid ALWAYS renders (row/column labels are never "sin dato" — the valuation axis is always
 * known). Only the ACTIVE-CELL highlight is a first-class "sin dato" state: `sentimentColumn` is
 * `null` today because the sentiment layer is not built yet (same phase gate as
 * `SentimentPercentiles`), so no cell can honestly be marked contrarian/active. When the sentiment
 * layer lands, the page starts passing a real `sentimentColumn` and this same component highlights
 * the real cell — no template change needed.
 */
import { Component, computed, input } from '@angular/core';
import { GapFinderStudyVerdictEnum } from '@src/src/app/aurora.types';
import { deriveValuationRow, type ValuationRow } from './sentiment-matrix.derive';

export type SentimentColumn = 'negative' | 'neutral' | 'positive';

export const DEFAULT_VALUATION_ROW_LABELS: Record<ValuationRow, string> = {
  overvalued: 'Sobrevalorada',
  fair: 'En precio',
  undervalued: 'Infravalorada',
};

export const DEFAULT_SENTIMENT_COLUMN_LABELS: Record<SentimentColumn, string> = {
  negative: 'Negativo',
  neutral: 'Neutro',
  positive: 'Positivo',
};

const VALUATION_ROWS: readonly ValuationRow[] = ['overvalued', 'fair', 'undervalued'];
const SENTIMENT_COLUMNS: readonly SentimentColumn[] = ['negative', 'neutral', 'positive'];

@Component({
  selector: 'au-sentiment-matrix',
  host: { class: 'block' },
  template: `
    <div
      class="grid grid-cols-[auto_repeat(3,1fr)] gap-1 text-xs"
      role="table"
    >
      <div
        class="contents"
        role="row"
      >
        <div role="cell"></div>
        @for (column of columns; track column) {
          <div
            role="columnheader"
            class="text-muted-foreground px-1 pb-1 text-center font-medium"
          >
            {{ sentimentColumnLabels()[column] }}
          </div>
        }
      </div>
      @for (row of rows; track row) {
        <div
          class="contents"
          role="row"
        >
          <div
            role="rowheader"
            class="text-muted-foreground flex items-center pr-2 font-medium"
          >
            {{ valuationRowLabels()[row] }}
          </div>
          @for (column of columns; track column) {
            <div
              role="cell"
              [attr.aria-label]="cellAriaLabel(row, column)"
              class="flex min-h-12 items-center justify-center rounded-md border p-2 text-center"
              [class]="isActive(row, column) ? 'border-success bg-success/[0.18]' : ''"
            >
              @if (isActive(row, column)) {
                <span
                  class="font-bold"
                  aria-hidden="true"
                  >{{ ticker() }}</span
                >
              }
            </div>
          }
        </div>
      }
    </div>
    <p class="text-muted-foreground mt-3 text-center text-[11px]">
      @if (sentimentColumn() === null) {
        {{ noSentimentDataNote() }}
      } @else {
        {{ contrarianNote() }}
      }
    </p>
  `,
})
export class SentimentMatrix {
  readonly verdict = input.required<GapFinderStudyVerdictEnum>();
  /** Always `null` today (sentiment layer not built) — see class doc. */
  readonly sentimentColumn = input<SentimentColumn | null>(null);
  readonly ticker = input<string | null>(null);

  readonly valuationRowLabels = input<Record<ValuationRow, string>>(DEFAULT_VALUATION_ROW_LABELS);
  readonly sentimentColumnLabels =
    input<Record<SentimentColumn, string>>(DEFAULT_SENTIMENT_COLUMN_LABELS);
  readonly noSentimentDataNote = input(
    'Celda activa: sin dato de sentimiento — la matriz se completará cuando la capa de sentimiento esté disponible.',
  );
  readonly contrarianNote = input('Celda activa — zona contrarian cuando valoración y sentimiento divergen.');

  protected readonly rows = VALUATION_ROWS;
  protected readonly columns = SENTIMENT_COLUMNS;

  protected readonly valuationRow = computed(() => deriveValuationRow(this.verdict()));

  protected isActive(row: ValuationRow, column: SentimentColumn): boolean {
    return this.valuationRow() === row && this.sentimentColumn() === column;
  }

  /** Names the cell's row × column for screen readers (implicit ARIA table headers cover the
   * common case, but the active cell also carries the ticker so it reads as a single unit). */
  protected cellAriaLabel(row: ValuationRow, column: SentimentColumn): string {
    const rowLabel = this.valuationRowLabels()[row];
    const columnLabel = this.sentimentColumnLabels()[column];
    const tickerValue = this.isActive(row, column) ? this.ticker() : null;
    return tickerValue ? `${rowLabel}, ${columnLabel}: ${tickerValue}` : `${rowLabel}, ${columnLabel}`;
  }
}
