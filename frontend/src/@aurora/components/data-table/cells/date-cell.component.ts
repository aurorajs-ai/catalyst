import { Component, input } from '@angular/core';
import { type CellContext, injectFlexRenderContext } from '@tanstack/angular-table';
import { formatIsoDate } from '../../../lib/format-iso-date';

/**
 * Read-only cell that renders an Aurora ISO date scalar as `DD-MM-YYYY`, and as
 * `DD-MM-YYYY HH:mm` when `withTime` is set.
 *
 * Without it a date column shows the raw wire value (`2026-08-18`,
 * `2026-08-18T14:23:45Z`) — the same field the form's `au-date-picker` renders
 * as `18-08-2026`, so table and form disagreed on the same data.
 *
 * The codegen sets `withTime` from the YAML property type: off for `type: date`
 * (whose value carries no time), on for `type: dateTime`. It is NOT usable for
 * `type: timestamp`, whose runtime value is an epoch NUMBER, not an ISO string.
 *
 * **Display only.** The CSV export reads the raw accessor value
 * (`Row.getValue`), never the rendered cell, so an exported date stays ISO.
 * Sorting and filtering likewise run server-side against the stored value, so
 * this cell cannot affect them.
 *
 * @example
 * cell: () => flexRenderComponent(DateCell, { inputs: { withTime: true } }),
 */
@Component({
  selector: 'au-date-cell',
  template: `
    <span class="tabular-nums">{{ display }}</span>
  `,
})
export class DateCell<T = unknown> {
  /** Append the UTC time as `HH:mm`. Set it for `dateTime`, leave it off for `date`. */
  readonly withTime = input<boolean>(false);

  private readonly context = injectFlexRenderContext<CellContext<T, string | null | undefined>>();

  /**
   * A getter, NOT a `computed()`. `injectFlexRenderContext()` returns a Proxy
   * whose `getValue()` is a plain method, not a signal — a `computed()` would
   * track no dependency, cache forever, and the cell would never re-render.
   */
  protected get display(): string {
    return formatIsoDate(this.context.getValue(), { withTime: this.withTime() });
  }
}
