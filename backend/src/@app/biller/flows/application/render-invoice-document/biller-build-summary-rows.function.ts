import { BillerInvoiceLine } from '@api/graphql';

import { billerFormatAmount } from './biller-format-amount.function';

const NO_DEVICES_LABEL = '—';

export interface BillerSummaryRowData {
  concept: string;
  deviceCountLabel: string;
  amount: string;
  /** Unformatted decimal string — what a reconciliation check sums, never displayed as-is. */
  rawAmount: string;
}

/**
 * The summary rows of PRD 4b.2: one row per STORED invoice line, in the line's own recorded `sort`
 * order, with no line added, merged, split, reordered or recomputed (implements BR-BILLER-023). A
 * concept whose amount came out zero has no line in the first place, so it never produces a row —
 * this function only ever maps the lines it is given, it invents none.
 */
export function billerBuildSummaryRows(lines: BillerInvoiceLine[]): BillerSummaryRowData[] {
  return [...lines]
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    .map((line) => ({
      concept: line.concept,
      deviceCountLabel: line.deviceCount > 0 ? String(line.deviceCount) : NO_DEVICES_LABEL,
      amount: billerFormatAmount(line.netAmount),
      rawAmount: line.netAmount,
    }));
}
