import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  Component,
  ElementRef,
  inject,
  input,
  NgZone,
  OnDestroy,
  output,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import {
  GridStack,
  type GridItemHTMLElement,
  type GridStackNode,
  type GridStackOptions,
} from 'gridstack';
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

/** Context shape passed to the consumer's `tileTemplate` for each placed item. */
export interface DashboardGridTileContext {
  /** The item this template instance renders (`let-item` in the consumer template). */
  $implicit: DashboardGridItem;
}

// ── Grid config constant ───────────────────────────────────────────────────────

const GRID_COLUMNS = 12;
/** Cell height in px — keeps the previous gridster fixed-row footprint (~105px tall cells). */
const CELL_HEIGHT = 105;

// ── Component ─────────────────────────────────────────────────────────────────

/**
 * Facade component wrapping Gridstack (vanilla core, NOT the `gridstack/dist/angular`
 * wrapper). Consumers never import Gridstack directly; all layout interaction goes through
 * this component's inputs and outputs.
 *
 * ## Why the vanilla core and not the official Angular wrapper
 * The previous engine (angular-gridster2) recomputed its `$options` object on every change
 * detection pass, so under Angular's ZONELESS provider it never stabilized → NG0103 infinite
 * change detection. We could not fix that from the consumer side. The official Gridstack
 * Angular wrapper (`GridstackComponent`) also runs `Default` change detection and is not
 * instrumented for zoneless. So we drive the VANILLA core ourselves and contain change
 * detection by design: Gridstack is initialized and mutated entirely OUTSIDE the Angular
 * zone, and we re-enter the zone only on the TERMINAL `dragstop` / `resizestop` events to
 * emit outputs. No work happens on every mousemove, and no Angular trigger fires per tick.
 *
 * ## Content projection (the design challenge)
 * Gridstack owns the layout DOM of each `.grid-stack-item`. A single `<ng-content>` cannot
 * project per-item, so the consumer passes a `tileTemplate` (a `TemplateRef`) and we render
 * it inside each item's `.grid-stack-item-content` via `ngTemplateOutlet`, handing the item
 * as `$implicit` context. This keeps the widget/tile contract intact — only the page↔grid
 * wiring moves from `<ng-content>` to a template ref.
 *
 * ## items() ↔ Gridstack synchronization
 * - Geometry (drag/resize): Gridstack is the live source of truth. We emit on the terminal
 *   events and let the PARENT update its `items()` for the eventual save. We do NOT re-bind
 *   that geometry back into Gridstack in the same gesture (that would feed back into a loop).
 * - Membership (add/remove): Angular renders/removes the `.grid-stack-item` element via
 *   `@for`. An `afterRenderEffect` reconciles the engine: it `makeWidget`s newly-rendered
 *   elements and `removeWidget`s elements whose id left `items()` (engine-only removal;
 *   Angular owns the DOM lifecycle).
 *
 * IMPORTANT: the host element MUST have an explicit height — Gridstack grows vertically from
 * its cell rows, but the host should still fill its container. Set `class="h-full"`.
 *
 * @example
 * ```html
 * <au-dashboard-grid
 *   class="h-full"
 *   [items]="layoutItems()"
 *   [editMode]="editMode()"
 *   [tileTemplate]="tile"
 *   (itemChange)="onItemChange($event)"
 *   (itemResize)="onItemResize($event)"
 * />
 * <ng-template #tile let-item>
 *   <au-dashboard-tile [editMode]="editMode()" (delete)="onDelete(item.id)">
 *     <ng-container [ngComponentOutlet]="componentFor(item.id)" />
 *   </au-dashboard-tile>
 * </ng-template>
 * ```
 */
@Component({
  selector: 'au-dashboard-grid',
  imports: [NgTemplateOutlet],
  // None: Gridstack manages the layout DOM and matches GLOBAL `.grid-stack*` selectors; emulated
  // encapsulation would rewrite them to scoped attribute selectors and the engine CSS would miss.
  // The styles still ship in this component's lazy chunk, not the eager global bundle.
  encapsulation: ViewEncapsulation.None,
  styleUrl: './dashboard-grid.component.css',
  host: {
    class: 'block h-full',
  },
  template: `
    <div class="grid-stack">
      @for (item of items(); track item.id) {
        <div
          class="grid-stack-item"
          [attr.gs-id]="item.id"
          [attr.gs-x]="item.x"
          [attr.gs-y]="item.y"
          [attr.gs-w]="item.cols"
          [attr.gs-h]="item.rows"
          [attr.gs-min-w]="item.span.minCols"
          [attr.gs-max-w]="item.span.maxCols"
          [attr.gs-min-h]="item.span.minRows"
          [attr.gs-max-h]="item.span.maxRows"
        >
          <div class="grid-stack-item-content">
            @if (tileTemplate(); as tpl) {
              <ng-container
                [ngTemplateOutlet]="tpl"
                [ngTemplateOutletContext]="{ $implicit: item }"
              />
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class AuDashboardGrid implements OnDestroy {
  // ── DI ──────────────────────────────────────────────────────────────────────

  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly ngZone = inject(NgZone);

  // ── Inputs ──────────────────────────────────────────────────────────────────

  /** Placed widget items with their geometry and span constraints. */
  readonly items = input<DashboardGridItem[]>([]);

  /**
   * When `true`, drag and resize handles are active.
   * When `false` (default/use mode), the grid is fully static.
   */
  readonly editMode = input<boolean>(false);

  /**
   * Per-item content template. Rendered inside each `.grid-stack-item-content` with the
   * item as `$implicit` context. The consumer owns the tile chrome and widget projection.
   */
  readonly tileTemplate = input<TemplateRef<DashboardGridTileContext> | null>(null);

  // ── Outputs ─────────────────────────────────────────────────────────────────

  /** Emitted when an item is moved (drag). Maps 1:1 to `DashboardLayoutItem`. */
  readonly itemChange = output<DashboardGridItemGeometry>();

  /** Emitted when an item is resized. Payload is clamped to the widget's span. */
  readonly itemResize = output<DashboardGridItemGeometry>();

  // ── Gridstack state (managed outside Angular's zone) ──────────────────────────

  /** The live Gridstack instance. `null` until `afterNextRender` initializes it. */
  private grid: GridStack | null = null;

  /** Elements already converted to Gridstack widgets, keyed by item id. */
  private readonly managed = new Map<string, GridItemHTMLElement>();

  constructor() {
    // Initialize Gridstack once, after the first render, OUTSIDE Angular's zone so its
    // internal listeners and DOM mutations never schedule change detection.
    afterNextRender(() => {
      this.ngZone.runOutsideAngular(() => this.initGrid());
    });

    // Reconcile membership (add/remove) and edit-mode after every render that changed
    // `items()` or `editMode()`. afterRenderEffect runs post-DOM, so newly `@for`-rendered
    // `.grid-stack-item` elements already exist when we makeWidget() them. We stay outside
    // the zone — reconciliation is pure DOM/engine work with no Angular triggers.
    afterRenderEffect(() => {
      const items = this.items();
      const edit = this.editMode();
      this.ngZone.runOutsideAngular(() => {
        this.reconcileMembership(items);
        this.applyEditMode(edit);
      });
    });
  }

  ngOnDestroy(): void {
    this.grid?.destroy();
    this.grid = null;
    this.managed.clear();
  }

  // ── Gridstack lifecycle ───────────────────────────────────────────────────────

  /** Boots the Gridstack engine on the host's `.grid-stack` element. */
  private initGrid(): void {
    const gridEl = this.host.nativeElement.querySelector<HTMLElement>('.grid-stack');
    if (gridEl === null) {
      return;
    }

    const options: GridStackOptions = {
      column: GRID_COLUMNS,
      cellHeight: CELL_HEIGHT,
      // float:false → items compact upward; vertical growth is unbounded (no maxRow).
      float: false,
      margin: 8,
      // No `columnOpts` → Gridstack keeps the 12-column layout at all widths (no
      // one-column collapse on narrow viewports), preserving the previous fixed-grid feel.
      // Start in the current edit state; reconciliation keeps it in sync afterwards.
      staticGrid: !this.editMode(),
      // Shadcn-styled placeholder. Drag ONLY from the tile's grip handle (`.au-widget-drag-
      // handle`), never the whole content — so a widget's own clickable content (buttons,
      // links, charts) stays interactive and a click never starts a drag.
      placeholderClass: 'au-grid-placeholder',
      draggable: { handle: '.au-widget-drag-handle' },
    };

    this.grid = GridStack.init(options, gridEl);

    // init() auto-converts existing children (they carry gs-* attrs) — register them.
    for (const el of this.grid.getGridItems()) {
      const id = el.gridstackNode?.id;
      if (typeof id === 'string') {
        this.managed.set(id, el);
      }
    }

    // Terminal events only — re-enter the zone to emit. NOT drag/resize (per-move) events.
    this.grid.on('dragstop', (_event, el) => this.onDragStop(el));
    this.grid.on('resizestop', (_event, el) => this.onResizeStop(el));

    // The effect that runs before initGrid saw no grid; reconcile once now so any items
    // rendered after init but not auto-converted get picked up.
    this.reconcileMembership(this.items());
    this.applyEditMode(this.editMode());
  }

  // ── Membership reconciliation (add / remove) ─────────────────────────────────

  /**
   * Brings the Gridstack engine in line with `items()`:
   * - converts newly-rendered `.grid-stack-item` elements into widgets (`makeWidget`),
   * - removes (engine-only) widgets whose id no longer appears in `items()`.
   * No-op until the grid is initialized.
   */
  private reconcileMembership(items: readonly DashboardGridItem[]): void {
    const grid = this.grid;
    if (grid === null) {
      return;
    }

    const wanted = new Set(items.map((i) => i.id));

    // Remove widgets that left items(). Engine-only removal (removeDOM=false): Angular's
    // @for owns the DOM and will drop the element on its own pass.
    for (const [id, el] of this.managed) {
      if (!wanted.has(id)) {
        grid.removeWidget(el, false, false);
        this.managed.delete(id);
      }
    }

    // Convert newly-rendered elements (present in the DOM, not yet a widget) into widgets.
    const gridEl = grid.el;
    const domItems = gridEl.querySelectorAll<HTMLElement>('.grid-stack-item');
    for (const el of Array.from(domItems)) {
      const id = el.getAttribute('gs-id');
      if (id !== null && !this.managed.has(id)) {
        const widgetEl = grid.makeWidget(el);
        this.managed.set(id, widgetEl);
      }
    }
  }

  /** Toggles drag/resize for the whole grid based on edit mode. No-op until initialized. */
  private applyEditMode(edit: boolean): void {
    this.grid?.setStatic(!edit);
  }

  // ── Terminal event handlers ───────────────────────────────────────────────────

  private onDragStop(el: GridItemHTMLElement): void {
    const item = this.recoverItem(el.gridstackNode);
    if (item === null) {
      return;
    }
    this.ngZone.run(() => this.itemChange.emit(mapItemGeometry(item)));
  }

  private onResizeStop(el: GridItemHTMLElement): void {
    const item = this.recoverItem(el.gridstackNode);
    if (item === null) {
      return;
    }
    this.ngZone.run(() => this.itemResize.emit(mapResizeGeometry(item)));
  }

  // ── Private ──────────────────────────────────────────────────────────────────

  /**
   * Recovers the originating `DashboardGridItem` (with its `span`) from the Gridstack node,
   * matching by `id` and overlaying the node's current geometry (post drag/resize). Falls
   * back to a synthetic item when the id is absent from the current `items()` list.
   */
  private recoverItem(node: GridStackNode | undefined): DashboardGridItem | null {
    if (node === undefined) {
      return null;
    }

    const id = typeof node.id === 'string' ? node.id : String(node.id ?? '');
    const x = node.x ?? 0;
    const y = node.y ?? 0;
    const cols = node.w ?? 1;
    const rows = node.h ?? 1;

    const found = this.items().find((i) => i.id === id);
    if (found !== undefined) {
      return { ...found, x, y, cols, rows };
    }

    return {
      id,
      x,
      y,
      cols,
      rows,
      span: {
        minCols: cols,
        maxCols: cols,
        minRows: rows,
        maxRows: rows,
        defaultCols: cols,
        defaultRows: rows,
      },
    };
  }
}

export const AuDashboardGridImports = [AuDashboardGrid] as const;
