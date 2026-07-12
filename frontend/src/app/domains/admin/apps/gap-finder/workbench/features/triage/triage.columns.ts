/**
 * Curated columns for the triage inbox (design.md D7) — hand-written, NOT the CLI-generated
 * `investment-idea.columns.ts` (that module's full CRUD set edits an idea; this one answers "does
 * this idea deserve my time?"). Three data columns over `TriageRow` (the derived join, NOT the raw
 * entity): Idea (ticker mono + currency + muted name + «Descartada · categoría» chip), Origen
 * (source badge + capturedAt mono), Pre-screen (PER · FCF yield · debt dot, or the «— sin dato»
 * chip). NO «Prioridad» column (design.md D6: no source for the number — fabricating it would
 * invent signal); default ordering is `capturedAt DESC`, applied server-side by
 * `resolveTriageOrder` (triage.graphql.ts).
 *
 * Sortable/searchable column ids ('ticker', 'source') match the SERVER field names of
 * `investment-idea` — `buildSortOrder`/`buildSearchWhere` send them as-is (manual server
 * pagination). The pre-screen column is a client-side derivation and is deliberately NOT
 * sortable/searchable/filterable.
 *
 * Discarded rows (`discardedAt IS NOT NULL`) render de-emphasized (opacity on the cell content —
 * `au-data-table` has no per-row class hook, and all three cells are ours) + the chip.
 *
 * Cells are HTML strings (catalyst-data-table-management: badges/format → HTML string; no events
 * needed here — the actions column, defined in the page, is the interactive one). Data values are
 * escaped before interpolation: cells render via `[innerHTML]`.
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { LEVEL_DOT_CLASS } from '../../ui/debt-traffic-light/debt-traffic-light.component';
import { formatEsNumber } from '../../ui/nullable-value/es-number-format';
import { formatEsTimestamp } from '../../ui/nullable-value/es-timestamp-format';
import type { TriageRow } from './triage.derive';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function isDiscarded(row: TriageRow): boolean {
  return row.idea.discardedAt != null;
}

/** Content-level de-emphasis for discarded rows (design.md D6: opacity ~.55). */
function dimClass(row: TriageRow): string {
  return isDiscarded(row) ? 'opacity-55' : '';
}

const CHIP_CLASS =
  'bg-muted text-muted-foreground inline-flex items-center rounded-full px-2 py-0.5 text-xs';

export const getTriageColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<TriageRow>[] => {
  const { translator = null } = properties ?? {};
  const t = (key: string, fallback: string): string => translator?.translate(key) ?? fallback;

  const noDataChip = (): string =>
    `<span class="${CHIP_CLASS} font-mono">${escapeHtml(t('gap-finder.workbench.NoData', '— sin dato'))}</span>`;

  return [
    {
      accessorFn: (row) => row.idea.ticker,
      id: 'ticker',
      size: 240,
      minSize: 160,
      label: () => t('gap-finder.triage.ColumnIdea', 'Idea'),
      sortable: true,
      searchable: true,
      filterable: true,
      cell: (info) => {
        const row = info.row.original;
        const ticker = escapeHtml(row.idea.ticker);
        const currency = row.company?.reportingCurrency
          ? ` <span class="text-muted-foreground text-xs">${escapeHtml(row.company.reportingCurrency)}</span>`
          : '';
        const name = row.company?.name
          ? `<span class="text-muted-foreground truncate text-xs">${escapeHtml(row.company.name)}</span>`
          : '';
        const discardedChip =
          isDiscarded(row) && row.idea.discardCategory
            ? ` <span class="${CHIP_CLASS}">${escapeHtml(
                `${t('gap-finder.triage.Discarded', 'Descartada')} · ${t(
                  `gap-finder.triage.DiscardCategoryOptions.${row.idea.discardCategory}`,
                  row.idea.discardCategory,
                )}`,
              )}</span>`
            : '';
        return `<div class="flex flex-col gap-0.5 ${dimClass(row)}">
          <span class="font-mono font-medium">${ticker}${currency}${discardedChip}</span>
          ${name}
        </div>`;
      },
    },
    {
      accessorFn: (row) => row.idea.source,
      id: 'source',
      size: 200,
      minSize: 140,
      label: () => t('gap-finder.triage.ColumnOrigin', 'Origen'),
      sortable: true,
      searchable: true,
      filterable: true,
      cell: (info) => {
        const row = info.row.original;
        const source = escapeHtml(row.idea.source);
        const captured = formatEsTimestamp(row.idea.capturedAt);
        const capturedHtml = captured
          ? `<span class="text-muted-foreground font-mono text-xs">${escapeHtml(captured)}</span>`
          : '';
        return `<div class="flex items-center gap-2 ${dimClass(row)}">
          <span class="${CHIP_CLASS} font-mono">${source}</span>
          ${capturedHtml}
        </div>`;
      },
    },
    {
      accessorFn: (row) => row.prescreen.status,
      id: 'prescreen',
      size: 320,
      minSize: 240,
      label: () => t('gap-finder.triage.ColumnPrescreen', 'Pre-screen'),
      enableSorting: false,
      cell: (info) => {
        const row = info.row.original;
        if (row.prescreen.status === 'no-data') {
          return `<div class="${dimClass(row)}">${noDataChip()}</div>`;
        }
        // Per-metric honesty inside a backed row: an individual null ratio renders an em-dash,
        // never a zero (same principle as `NullableValue`).
        const metric = (value: number | null, suffix = ''): string =>
          value === null ? '—' : `${formatEsNumber(value, 1)}${suffix}`;
        const debt = row.prescreen.debt;
        const debtLabel = t(`gap-finder.workbench.DebtLevel.${debt.level}`, debt.level);
        return `<div class="flex items-center gap-3 font-mono text-xs ${dimClass(row)}">
          <span>PER ${metric(row.prescreen.peTtm)}</span>
          <span>FCF ${metric(row.prescreen.fcfYield, '%')}</span>
          <span class="inline-flex items-center gap-1.5">
            <span class="inline-block size-2.5 rounded-full ${LEVEL_DOT_CLASS[debt.level]}"></span>
            ${escapeHtml(debtLabel)}
          </span>
        </div>`;
      },
    },
  ];
};
