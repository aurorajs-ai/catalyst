import {
  Component,
  computed,
  inject,
  Injector,
  input,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import type { RefreshableWidget } from '../refreshable-widget';
import type { WidgetDataSource } from '../widget-data-source';
import { runWidgetDataSource, type WidgetDataSourceState } from '../widget-data-source-runner';

// ─── TableColumnDef ───────────────────────────────────────────────────────────

export interface TableColumnDef {
  /** Property path used to read each row's cell value (e.g. `'name'`, `'status'`). */
  key: string;
  /** Display text shown in the column header. */
  header: string;
}

// ─── TableWidgetComponent ─────────────────────────────────────────────────────

/**
 * Archetype component for read-only top-N table widgets.
 *
 * Renders a plain HTML table showing up to `maxRows` rows from the data
 * source. No sort controls, filter inputs, pagination, or row-detail
 * affordances — this is intentionally a preview surface. The drill-down
 * link (full list) is rendered by the tile chrome via `AuroraWidgetDef.link`.
 *
 * Implements `RefreshableWidget` to support the tile chrome's refresh button.
 */
@Component({
  selector: 'aurora-table-widget',
  // h-full makes the host fill the tile's content area so the inner scroll wrapper
  // below has a bounded height (same h-full chain the chart widget relies on). Without
  // it the wrapper sizes to content and never scrolls, breaking the sticky header.
  host: { class: 'block h-full' },
  template: `
    @if (loading()) {
      <div class="animate-pulse space-y-1">
        @for (_ of skeletonRows; track $index) {
          <div class="bg-muted h-6 w-full rounded"></div>
        }
      </div>
    } @else if (error()) {
      <div
        data-testid="error-state"
        aria-live="polite"
        role="alert"
        class="text-destructive flex items-center gap-2 text-sm"
      >
        <span aria-hidden="true">⚠</span>
        <span>Failed to load widget data.</span>
      </div>
    } @else {
      <!-- The table owns its scroll container (both axes), bounded to h-full. The
           header sticks to THIS container's top edge — which has no padding — so rows
           can never bleed above it. The tile's own p-2 stays OUTSIDE this box, just
           framing the table and clipping any overflow. -->
      <div class="h-full overflow-auto">
        <table class="w-full text-sm">
          <thead>
            <tr>
              @for (col of columns(); track col.key) {
                <!-- sticky top-0 pins the header flush to the scroll container's top
                     while rows scroll under it; bg-card makes it opaque so rows don't
                     show through; z-10 keeps it above the body cells. -->
                <th
                  class="text-muted-foreground bg-card sticky top-0 z-10 border-b px-2 py-1 text-left font-medium"
                >
                  {{ col.header }}
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track $index) {
              <tr class="border-b last:border-0">
                @for (col of columns(); track col.key) {
                  <td class="px-2 py-1">{{ cellDisplay(row[col.key]) }}</td>
                }
              </tr>
            }
            @if (rows().length === 0) {
              <tr>
                <td
                  class="text-muted-foreground px-2 py-4 text-center"
                  [attr.colspan]="columns().length"
                >
                  —
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class TableWidgetComponent implements OnInit, RefreshableWidget {
  // ─── Inputs ──────────────────────────────────────────────────────────────

  readonly source = input.required<WidgetDataSource<Record<string, unknown>[]>>();
  readonly columns = input.required<TableColumnDef[]>();
  readonly maxRows = input<number>(5);

  // ─── Private ─────────────────────────────────────────────────────────────

  private readonly _injector = inject(Injector);
  private readonly _state = signal<WidgetDataSourceState<Record<string, unknown>[]> | null>(null);

  /** Skeleton placeholder rows shown during loading. */
  readonly skeletonRows = Array.from({ length: 5 });

  // ─── Derived signals ─────────────────────────────────────────────────────

  readonly loading = computed(() => this._state()?.loading() ?? true);
  readonly error = computed(() => this._state()?.error() ?? null);

  /** The top-N slice of the data source's current value. */
  readonly rows = computed(() => (this._state()?.value() ?? []).slice(0, this.maxRows()));

  // ─── Lifecycle ───────────────────────────────────────────────────────────

  ngOnInit(): void {
    this._run();
  }

  // ─── RefreshableWidget ───────────────────────────────────────────────────

  refresh(): void {
    this._run();
  }

  // ─── Template helpers ─────────────────────────────────────────────────────

  /**
   * Formats a raw cell value for display in the table (W6c fix).
   * Converts booleans to Yes/No, null/undefined to '—', objects to their JSON
   * representation, and everything else to its string form.
   */
  cellDisplay(value: unknown): string {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  // ─── Private ─────────────────────────────────────────────────────────────

  private _run(): void {
    runInInjectionContext(this._injector, () => {
      this._state()?.unsubscribe();
      this._state.set(runWidgetDataSource(this.source()));
    });
  }
}
