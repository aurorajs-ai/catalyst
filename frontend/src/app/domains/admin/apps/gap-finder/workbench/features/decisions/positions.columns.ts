/**
 * Column set for the V5 open-positions table (design D7, spec `decisions-view` "Positions table
 * exposes latent P/L and a six-reason close flow"). Hand-written over a PRE-DERIVED view model
 * (`PositionRowVm`, built by the page — design D7: the page owns strings and derives; columns
 * only render). Numeric cells in mono/tabular-nums; latent P/L colored success/destructive
 * (weight-600 percentage + muted absolute); sin-dato as an explicit label, never a 0 or an empty
 * cell. HTML cells follow the `catalyst-data-table-management` "HTML formatting" pattern
 * (rendered via `[innerHTML]` — static markup only); values are pre-formatted STRINGS from
 * `Intl.NumberFormat` (no escaping concern), but `ticker` is a raw string straight off the
 * snapshot — escaped before interpolation (same convention as `triage.columns.ts`'s `escapeHtml`).
 */
import { type DataTableColumnDef } from '@aurora';
import type { GapFinderSurveillancePositionRow } from '@src/src/app/aurora.types';
import type { PnlTone } from './decisions.derive';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Pre-derived view model for one open-position row — built by the page from the snapshot. */
export interface PositionRowVm {
  readonly positionId: string;
  readonly ticker: string;
  readonly companyName: string | null;
  /** Pre-formatted "40,00 × 100" entry label. */
  readonly entryLabel: string;
  /** Pre-formatted live quote or null (sin-dato). */
  readonly currentLabel: string | null;
  /** Pre-formatted latent P/L percentage ("+10,00 %") or null (sin-dato). */
  readonly pnlPctLabel: string | null;
  /** Pre-formatted latent P/L absolute ("+400,00") or null. */
  readonly pnlAbsLabel: string | null;
  readonly pnlTone: PnlTone;
  /** Pre-formatted kill-criteria summary ("1 disparado · 2 OK" / sin criterios). */
  readonly killSummaryLabel: string;
  readonly killTriggeredCount: number;
  readonly degraded: boolean;
  /** The raw snapshot row — the close panel needs it. */
  readonly raw: GapFinderSurveillancePositionRow;
}

const PNL_TONE_CLASS: Record<PnlTone, string> = {
  positive: 'text-success',
  negative: 'text-destructive',
  neutral: 'text-muted-foreground',
};

export const getPositionsColumns = (properties: {
  labels: () => {
    ticker: string;
    entry: string;
    current: string;
    latentPnl: string;
    killCriteria: string;
    noData: string;
  };
}): DataTableColumnDef<PositionRowVm>[] => {
  const { labels } = properties;

  return [
    {
      accessorKey: 'ticker',
      id: 'ticker',
      size: 110,
      label: () => labels().ticker,
      sortable: true,
      cell: (info) =>
        `<span class="font-mono font-semibold">${escapeHtml(info.getValue<string>())}</span>`,
    },
    {
      accessorKey: 'entryLabel',
      id: 'entry',
      size: 160,
      label: () => labels().entry,
      cell: (info) => `<span class="font-mono tabular-nums">${info.getValue<string>()}</span>`,
    },
    {
      accessorKey: 'currentLabel',
      id: 'current',
      size: 120,
      label: () => labels().current,
      cell: (info) => {
        const value = info.getValue<string | null>();
        return value === null
          ? `<span class="text-muted-foreground text-xs">${labels().noData}</span>`
          : `<span class="font-mono tabular-nums">${value}</span>`;
      },
    },
    {
      accessorFn: (row) => row.pnlPctLabel,
      id: 'latentPnl',
      size: 180,
      label: () => labels().latentPnl,
      cell: (info) => {
        const row = info.row.original as PositionRowVm;
        if (row.pnlPctLabel === null) {
          return `<span class="text-muted-foreground text-xs">${labels().noData}</span>`;
        }
        const toneClass = PNL_TONE_CLASS[row.pnlTone];
        const absolute = row.pnlAbsLabel
          ? ` <span class="text-muted-foreground">${row.pnlAbsLabel}</span>`
          : '';
        return `<span class="font-mono tabular-nums font-semibold ${toneClass}">${row.pnlPctLabel}</span>${absolute}`;
      },
    },
    {
      accessorFn: (row) => row.killSummaryLabel,
      id: 'killCriteria',
      size: 200,
      minSize: 140,
      label: () => labels().killCriteria,
      cell: (info) => {
        const row = info.row.original as PositionRowVm;
        const dot =
          row.killTriggeredCount > 0
            ? '<span aria-hidden="true" class="inline-block size-2 rounded-full bg-warning mr-1.5"></span>'
            : '';
        return `${dot}<span class="text-xs">${row.killSummaryLabel}</span>`;
      },
    },
  ];
};
