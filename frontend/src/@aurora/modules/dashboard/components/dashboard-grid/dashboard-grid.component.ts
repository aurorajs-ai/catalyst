import { Component, computed, input, output } from '@angular/core';
import type { GridsterConfig, GridsterItemConfig } from 'angular-gridster2';
import { GridType, Gridster, GridsterItem } from 'angular-gridster2';
import type { DashboardWidgetSpan } from '../../shared/dashboard-widget-def';
import { mapItemGeometry, mapResizeGeometry } from './dashboard-grid.helpers';

// ── Types ─────────────────────────────────────────────────────────────────────

/** A placed widget item with its grid position, span constraints, and widget id. */
export interface DashboardGridItem {
  /** Widget's globally unique namespaced id (maps to `DashboardWidgetDef.id`). */
  id: string;
  x: number;
  y: number;
  cols: number;
  rows: number;
  /** Span constraints used to enforce min/max at resize time. */
  span: DashboardWidgetSpan;
}

/** The geometry payload emitted by `itemChange` and `itemResize`. */
export interface DashboardGridItemGeometry {
  id: string;
  x: number;
  y: number;
  cols: number;
  rows: number;
}

// ── Grid config constant ───────────────────────────────────────────────────────

const GRID_COLUMNS = 12;

// ── Component ─────────────────────────────────────────────────────────────────

/**
 * Facade component wrapping angular-gridster2. Consumers never import gridster directly;
 * all layout interaction goes through this component's inputs and outputs.
 *
 * Design decision D4:
 * - 12 fixed columns, infinite vertical scroll rows (`gridType: 'scrollVertical'`).
 * - Per-item `minItemCols/maxItemCols/minItemRows/maxItemRows` driven by each widget's
 *   `DashboardWidgetSpan`.
 * - `itemChange`/`itemResize` outputs emit `{ id, x, y, cols, rows }` (1:1 with
 *   `DashboardLayoutItem` rows). Resize output is clamped to span min/max.
 * - Drag/resize active only when `editMode` is `true`.
 *
 * IMPORTANT: the host element MUST have an explicit height — gridster collapses to zero
 * on a zero-height host. Set height via Tailwind (`class="h-full"`) on the parent or
 * the component itself.
 *
 * @example
 * ```html
 * <au-dashboard-grid
 *   class="h-full"
 *   [items]="layoutItems()"
 *   [editMode]="editMode()"
 *   (itemChange)="onItemChange($event)"
 *   (itemResize)="onItemResize($event)"
 * />
 * ```
 */
@Component({
  selector: 'au-dashboard-grid',
  imports: [Gridster, GridsterItem],
  host: {
    class: 'block h-full',
  },
  template: `
    <gridster [options]="gridsterConfig()">
      @for (item of items(); track item.id) {
        <gridster-item [item]="toGridsterItem(item)">
          <ng-content />
        </gridster-item>
      }
    </gridster>
  `,
})
export class AuDashboardGrid {
  // ── Inputs ──────────────────────────────────────────────────────────────────

  /** Placed widget items with their geometry and span constraints. */
  readonly items = input<DashboardGridItem[]>([]);

  /**
   * When `true`, drag and resize handles are active.
   * When `false` (default/use mode), the grid is fully static.
   */
  readonly editMode = input<boolean>(false);

  // ── Outputs ─────────────────────────────────────────────────────────────────

  /** Emitted when an item is moved (drag). Maps 1:1 to `DashboardLayoutItem`. */
  readonly itemChange = output<DashboardGridItemGeometry>();

  /** Emitted when an item is resized. Payload is clamped to the widget's span. */
  readonly itemResize = output<DashboardGridItemGeometry>();

  // ── Computed gridster config (stable reference per editMode value) ────────────

  readonly gridsterConfig = computed<GridsterConfig>(() => {
    const edit = this.editMode();
    return {
      gridType: GridType.ScrollVertical,
      fixedColWidth: 105,
      fixedRowHeight: 105,
      minCols: GRID_COLUMNS,
      maxCols: GRID_COLUMNS,
      minRows: 1,
      pushItems: true,
      draggable: { enabled: edit },
      resizable: { enabled: edit },
      itemChangeCallback: (cfg) => {
        const item = this._recoverItem(cfg);
        this.itemChange.emit(mapItemGeometry(item));
      },
      itemResizeCallback: (cfg) => {
        const item = this._recoverItem(cfg);
        this.itemResize.emit(mapResizeGeometry(item));
      },
    };
  });

  // ── Template helper ──────────────────────────────────────────────────────────

  /** Converts a `DashboardGridItem` to the gridster item config shape. */
  toGridsterItem(item: DashboardGridItem): GridsterItemConfig {
    return {
      x: item.x,
      y: item.y,
      cols: item.cols,
      rows: item.rows,
      minItemCols: item.span.minCols,
      maxItemCols: item.span.maxCols,
      minItemRows: item.span.minRows,
      maxItemRows: item.span.maxRows,
      id: item.id,
    };
  }

  // ── Private ──────────────────────────────────────────────────────────────────

  /**
   * Recovers the originating `DashboardGridItem` (with its `span`) from the raw
   * gridster config callback payload, using the `id` field stored in `toGridsterItem`.
   * Updates the geometry fields from the gridster payload (which holds the current
   * position after the drag/resize). Falls back to a synthetic item when the id is
   * not in the current `items()` list.
   */
  private _recoverItem(cfg: GridsterItemConfig): DashboardGridItem {
    const found = this.items().find((i) => i.id === cfg['id']);
    if (found !== undefined) {
      return { ...found, x: cfg.x, y: cfg.y, cols: cfg.cols, rows: cfg.rows };
    }

    return {
      id: String(cfg['id'] ?? ''),
      x: cfg.x,
      y: cfg.y,
      cols: cfg.cols,
      rows: cfg.rows,
      span: {
        minCols: cfg.cols,
        maxCols: cfg.cols,
        minRows: cfg.rows,
        maxRows: cfg.rows,
        defaultCols: cfg.cols,
        defaultRows: cfg.rows,
      },
    };
  }
}

export const AuDashboardGridImports = [AuDashboardGrid] as const;
