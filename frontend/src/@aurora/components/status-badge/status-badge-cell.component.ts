import { Component, input } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import { injectAuroraRenderContext, type AuroraCellContext } from '../data-table/lib/table-engine';
import { StatusBadge } from './status-badge.component';
import { type StatusColorMap } from './status-badge.types';

/**
 * `StatusBadge` adapted to a TanStack table column: reads the value from the cell context so the
 * column definition only declares the policy.
 *
 * @example
 * cell: () =>
 *   auroraRenderComponent(StatusBadgeCell, {
 *     inputs: {
 *       colors: PRODUCTION_ORDER_HEADER_STATUS_COLORS,
 *       prefix: 'production-planning.production-order-header.Status',
 *     },
 *   }),
 */
@Component({
  selector: 'au-status-badge-cell',
  imports: [StatusBadge],
  template: `
    <au-status-badge
      [status]="context.getValue()"
      [colors]="colors()"
      [prefix]="prefix()"
    />
  `,
})
export class StatusBadgeCell<T extends RowData = RowData> {
  readonly colors = input.required<StatusColorMap>();
  readonly prefix = input.required<string>();

  // Read on every change-detection pass instead of cached in a `computed`: the flex-render
  // context object is not a signal, so a cached read would freeze the first value.
  protected readonly context =
    injectAuroraRenderContext<AuroraCellContext<T, string | null | undefined>>();
}
