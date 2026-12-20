import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideColumns3,
  lucideGripVertical,
  lucideLock,
  lucideLockOpen,
  lucideTriangleAlert,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import type {
  ColumnOrderState,
  ColumnPinningState,
  ColumnVisibilityState,
  RowData,
} from '@tanstack/angular-table';
import { enginePinningToLayout, layoutPinningToEngine } from '../lib/column-layout-pinning';
import type { AuroraTable } from '../lib/table-engine';
import { DataTableLayoutStore, type ColumnLayout } from '../services/data-table-layout-store';
import type { DataTableColumnDef, LabeledColumn, TableId } from '../types';

interface ColumnToggleItem extends LabeledColumn {
  visible: boolean;
  pinned: boolean;
  canHide: boolean;
  canUnpin: boolean;
}

const PINNED_WIDTH_WARNING_RATIO = 0.5;

/**
 * Column manager popover. Lets the user toggle column visibility, reorder
 * columns within their zone (sticky-left or scrollable), pin/unpin columns
 * to the start edge, and reset to declared defaults.
 *
 * Pinning model:
 *  - Columns whose `DataTableColumnDef` declared `sticky: 'left'|'right'` at
 *    construction time are HARD locks: their lock indicator is non-clickable
 *    and visually distinguished (lock with a dot). The user CANNOT unpin
 *    these from the toggle UI.
 *  - Columns the user pins at runtime are SOFT locks: clickable, can be
 *    toggled on/off freely.
 *  - Pinning is applied via the engine's `column.pin('start'|false)`. The
 *    underlying `<au-data-table>` reads `column.getIsPinned()` directly,
 *    so the toggle state and the table render are always coherent.
 *
 * Drag and drop: rendered as TWO independent `cdkDropList`s separated by
 * a divider. They are NOT connected (`cdkDropListConnectedTo` omitted) so
 * CDK rejects cross-zone drops automatically. Cross-zone transitions
 * happen exclusively via the lock toggle.
 *
 * Persistence: pinning + visibility + order go through the `DataTableLayoutStore`
 * port, keyed by `tableId`. The declared defaults apply first; the stored layout
 * is applied when the port emits it (at once for `sessionStorage`, later for a
 * remote store). Reset clears the stored layout and restores the defaults derived
 * from the column definitions.
 */
@Component({
  selector: 'au-column-toggle',
  imports: [
    DragDropModule,
    NgIcon,
    TranslocoDirective,
    HlmButtonImports,
    HlmCheckboxImports,
    HlmPopoverImports,
  ],
  providers: [
    provideIcons({
      lucideColumns3,
      lucideGripVertical,
      lucideLock,
      lucideLockOpen,
      lucideTriangleAlert,
    }),
  ],
  host: { class: 'block' },
  template: `
    <hlm-popover
      *transloco="let t"
      align="end"
    >
      <button
        hlmPopoverTrigger
        hlmBtn
        variant="outline"
        size="sm"
      >
        <ng-icon
          name="lucideColumns3"
          class="sm:mr-1"
        />
        <span class="hidden sm:inline">{{ t('Columns') }}</span>
      </button>
      <hlm-popover-content
        *hlmPopoverPortal
        class="w-64 p-4"
      >
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h4 class="text-sm font-medium">{{ t('ManageColumns') }}</h4>
            @if (showPinningWarning()) {
              <span
                class="text-warning flex items-center gap-1 text-xs"
                [attr.title]="t('PinnedColumnsWarning')"
              >
                <ng-icon
                  name="lucideTriangleAlert"
                  class="text-[length:--spacing(3)]"
                />
                {{ pinnedWidthPercent() }}%
              </span>
            }
          </div>
          <div class="max-h-[300px] space-y-1 overflow-y-auto">
            <!-- Sticky zone -->
            @if (stickyItems().length > 0) {
              <div
                cdkDropList
                (cdkDropListDropped)="onDropSticky($event)"
              >
                @for (item of stickyItems(); track item.key) {
                  <div
                    class="hover:bg-accent flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors"
                    cdkDrag
                  >
                    <ng-icon
                      name="lucideGripVertical"
                      class="text-muted-foreground cursor-grab text-[length:--spacing(3)]"
                    />
                    <hlm-checkbox
                      [checked]="item.visible"
                      [disabled]="!item.canHide"
                      (checkedChange)="toggleVisibility(item.key)"
                    />
                    <span class="flex-1 truncate text-sm">{{ item.label }}</span>
                    @if (item.canUnpin) {
                      <button
                        type="button"
                        class="bg-foreground/8 text-foreground hover:bg-foreground/15 inline-flex size-6 items-center justify-center rounded-full transition-colors"
                        [attr.aria-label]="t('Unpin')"
                        (click)="toggleSticky(item.key)"
                      >
                        <ng-icon
                          name="lucideLock"
                          class="text-[length:--spacing(3)]"
                        />
                      </button>
                    } @else {
                      <span
                        class="bg-foreground/8 text-foreground/70 relative inline-flex size-6 items-center justify-center rounded-full"
                        [attr.aria-label]="t('PinnedLocked')"
                        [attr.title]="t('PinnedLocked')"
                      >
                        <ng-icon
                          name="lucideLock"
                          class="text-[length:--spacing(3)]"
                        />
                        <span
                          class="bg-foreground/70 absolute -right-0.5 -bottom-0.5 size-1.5 rounded-full"
                        ></span>
                      </span>
                    }
                  </div>
                }
              </div>
              <div class="border-border/60 mx-1 my-2 border-t"></div>
            }
            <!-- Scroll zone -->
            <div
              cdkDropList
              (cdkDropListDropped)="onDropScroll($event)"
            >
              @for (item of scrollItems(); track item.key) {
                <div
                  class="hover:bg-accent flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors"
                  cdkDrag
                >
                  <ng-icon
                    name="lucideGripVertical"
                    class="text-muted-foreground cursor-grab text-[length:--spacing(3)]"
                  />
                  <hlm-checkbox
                    [checked]="item.visible"
                    [disabled]="!item.canHide"
                    (checkedChange)="toggleVisibility(item.key)"
                  />
                  <span class="flex-1 truncate text-sm">{{ item.label }}</span>
                  <button
                    type="button"
                    class="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-6 items-center justify-center rounded-full transition-colors"
                    [attr.aria-label]="t('Pin')"
                    (click)="toggleSticky(item.key)"
                  >
                    <ng-icon
                      name="lucideLockOpen"
                      class="text-[length:--spacing(3)]"
                    />
                  </button>
                </div>
              }
            </div>
          </div>
          <button
            class="text-muted-foreground hover:text-foreground w-full text-xs"
            hlmBtn
            variant="ghost"
            size="sm"
            (click)="reset()"
          >
            {{ t('ResetToDefault') }}
          </button>
        </div>
      </hlm-popover-content>
    </hlm-popover>
  `,
})
export class ColumnToggle<T extends RowData> {
  // inputs
  readonly table = input.required<AuroraTable<T>>();
  readonly columns = input.required<LabeledColumn[]>();
  /**
   * Stable identity of the table (`<bc>.<module>.<variant>[.<dataKey>]`). The layout is stored
   * under it: the route, query string and `/:id` take no part in it, so two
   * `<au-column-toggle>`s on the same route MUST receive different `tableId` values.
   */
  readonly tableId = input.required<TableId>();

  private readonly layoutStore = inject(DataTableLayoutStore);
  private readonly destroyRef = inject(DestroyRef);

  // signals
  protected readonly toggleItems = signal<ColumnToggleItem[]>([]);

  /**
   * Snapshot of column ids that were declared with `sticky: 'left' | 'right'`
   * at the time the toggle initialized. Drives `canUnpin` (false for these,
   * true for everything else). Captured once at first render so subsequent
   * runtime pin changes by the user don't bleed into hard-lock status.
   */
  private readonly declaredStickyIds = new Set<string>();

  /** Default state captured at first render, used by `reset()`. */
  private defaultPinning: ColumnPinningState = { start: [], end: [] };
  private defaultVisibility: ColumnVisibilityState = {};
  private defaultOrder: ColumnOrderState = [];

  /** True once we've performed the stored-layout request + default snapshot. */
  private initialized = false;

  /**
   * Serialized layout the store already holds (loaded, saved or cleared). A change that produces
   * the same layout is not written back: a remote store would otherwise save on every page open.
   */
  private lastKnownLayout: string | null = null;

  /**
   * True once the store's `load()` has emitted (even `null`). A remote store answers late; saving
   * before that would overwrite the user's stored layout with the declared defaults.
   */
  private layoutLoaded = false;

  // computeds
  /**
   * Sticky-zone items ordered by `columnPinning.start` — NOT by `columnOrder`.
   * The engine stores the pinned-start visual order in `columnPinning.start`;
   * `columnOrder` only governs the unpinned portion. Without this ordering
   * the popover would render pinned items in their original declaration
   * order even after the user reorders them.
   */
  protected readonly stickyItems = computed(() => {
    const items = this.toggleItems();
    const itemMap = new Map(items.map((item) => [item.key, item]));
    const startOrder = this.table().atoms.columnPinning.get().start;
    return startOrder
      .map((id) => itemMap.get(id))
      .filter((item): item is ColumnToggleItem => item !== undefined);
  });

  protected readonly scrollItems = computed(() =>
    this.toggleItems().filter((item) => !item.pinned),
  );

  protected readonly pinnedWidthRatio = computed(() => {
    const pinnedColumns = this.table().getStartLeafColumns();
    if (pinnedColumns.length === 0) return 0;
    const totalPinned = pinnedColumns.reduce((acc, c) => acc + c.getSize(), 0);
    const viewport = typeof window !== 'undefined' ? window.innerWidth : 0;
    return viewport > 0 ? totalPinned / viewport : 0;
  });

  protected readonly showPinningWarning = computed(
    () => this.pinnedWidthRatio() > PINNED_WIDTH_WARNING_RATIO,
  );

  protected readonly pinnedWidthPercent = computed(() => Math.round(this.pinnedWidthRatio() * 100));

  constructor() {
    effect(() => {
      const table = this.table();
      const labelMap = new Map(this.columns().map((c) => [c.key, c.label]));
      // Track the live pinning state so the effect re-runs when the user pins/unpins.
      const pinningState = table.atoms.columnPinning.get();
      const visibilityState = table.atoms.columnVisibility.get();
      const orderState = table.atoms.columnOrder.get();

      untracked(() => {
        if (!this.initialized) {
          this.initialize(table, labelMap, pinningState, visibilityState, orderState);
          return;
        }
        // Subsequent runs: rebuild items from live state, preserving the
        // hard-lock snapshot we took at initialization.
        this.rebuildItems(table, labelMap);
        this.persist(table);
      });
    });
  }

  protected onDropSticky(event: CdkDragDrop<ColumnToggleItem[]>) {
    const sticky = [...this.stickyItems()];
    moveItemInArray(sticky, event.previousIndex, event.currentIndex);
    this.applyZoneReorder(
      sticky.map((i) => i.key),
      this.scrollItems().map((i) => i.key),
    );
  }

  protected onDropScroll(event: CdkDragDrop<ColumnToggleItem[]>) {
    const scroll = [...this.scrollItems()];
    moveItemInArray(scroll, event.previousIndex, event.currentIndex);
    this.applyZoneReorder(
      this.stickyItems().map((i) => i.key),
      scroll.map((i) => i.key),
    );
  }

  /**
   * Applies a new order for both zones to the engine. Two writes happen:
   * 1. `setColumnPinning({ start: stickyOrder, end })` — keeps the pinning
   *    set in sync (it's an idempotent rewrite when no pin/unpin happened,
   *    but it also propagates the order so `column.getStart('start')`
   *    accumulates offsets in the new sequence).
   * 2. `setColumnOrder([...stickyOrder, ...scrollOrder, ...end])` — this
   *    is what the engine actually consults to determine the visual order of
   *    each column. Without this write the visual order falls back to the
   *    declaration order in the `columns` array, ignoring the user reorder.
   */
  private applyZoneReorder(stickyOrder: string[], scrollOrder: string[]): void {
    const table = this.table();
    const currentEnd = table.atoms.columnPinning.get().end;
    table.setColumnPinning({ start: stickyOrder, end: currentEnd });
    table.setColumnOrder([...stickyOrder, ...scrollOrder, ...currentEnd]);
  }

  protected toggleVisibility(key: string) {
    const column = this.table().getColumn(key);
    if (!column?.getCanHide()) return;
    column.toggleVisibility();
  }

  protected toggleSticky(key: string) {
    const column = this.table().getColumn(key);
    if (!column) return;
    const isPinnedStart = column.getIsPinned() === 'start';
    if (isPinnedStart && !this.canUnpinId(key)) return; // hard lock guard
    column.pin(isPinnedStart ? false : 'start');
  }

  /** The layout the table declared at first render: what `reset()` restores and a default view is. */
  declaredLayout(): ColumnLayout {
    return {
      columnPinning: enginePinningToLayout(this.defaultPinning),
      columnVisibility: { ...this.defaultVisibility },
      columnOrder: [...this.defaultOrder],
    };
  }

  /**
   * Applies a stored layout (a saved view's) to the table; the persistence effect then saves it
   * in the session layout, like any other change. Ids the table does not have are ignored and
   * returned. Declared sticky columns stay pinned (hard locks) and declared visibility holds for
   * the columns the layout does not name.
   */
  applyLayout(layout: ColumnLayout): readonly string[] {
    const table = this.table();
    const known = new Set(table.getAllColumns().map((column) => column.id));
    const dropped = new Set<string>();
    const keep = (ids: readonly string[]): string[] =>
      ids.filter((id) => {
        if (known.has(id)) return true;
        dropped.add(id);
        return false;
      });

    const { start, end } = layoutPinningToEngine(layout.columnPinning);
    const pinnedStart = keep(start);
    const pinnedEnd = keep(end);
    const visibility = Object.fromEntries(
      Object.entries(layout.columnVisibility).filter(([id]) => keep([id]).length > 0),
    );
    const order = keep(layout.columnOrder);

    const declaredStart = this.defaultPinning.start.filter((id) => !pinnedStart.includes(id));
    const declaredEnd = this.defaultPinning.end.filter((id) => !pinnedEnd.includes(id));
    table.setColumnPinning({
      start: [...declaredStart, ...pinnedStart],
      end: [...pinnedEnd, ...declaredEnd],
    });
    table.setColumnVisibility({ ...this.defaultVisibility, ...visibility });
    table.setColumnOrder(order);

    return [...dropped];
  }

  reset() {
    this.lastKnownLayout = this.serialize({
      columnPinning: enginePinningToLayout(this.defaultPinning),
      columnVisibility: this.defaultVisibility,
      columnOrder: this.defaultOrder,
    });
    this.layoutStore.clear(this.tableId());
    this.table().setColumnPinning(this.defaultPinning);
    this.table().setColumnVisibility(this.defaultVisibility);
    this.table().setColumnOrder(this.defaultOrder);
  }

  // ─── private ────────────────────────────────────────────────

  private initialize(
    table: AuroraTable<T>,
    labelMap: Map<string, string>,
    pinningState: ColumnPinningState,
    visibilityState: ColumnVisibilityState,
    orderState: ColumnOrderState,
  ): void {
    // Snapshot the hard-lock set from the original column definitions —
    // any column that declared `sticky` at construction time is unpin-locked.
    for (const column of table.getAllColumns()) {
      const colDef = column.columnDef as DataTableColumnDef<T>;
      if (colDef.sticky === 'left' || colDef.sticky === 'right') {
        this.declaredStickyIds.add(column.id);
      }
    }

    // Capture defaults so reset() can restore them.
    this.defaultPinning = { start: [...pinningState.start], end: [...pinningState.end] };
    this.defaultVisibility = { ...visibilityState };
    this.defaultOrder =
      orderState.length > 0 ? [...orderState] : table.getAllColumns().map((c) => c.id);

    // Apply the stored layout whenever the port emits it; a synchronous store lands before the
    // first items are built, a remote one afterwards (the sync effect rebuilds on the change).
    this.layoutStore
      .load(this.tableId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((layout) => {
        this.layoutLoaded = true;
        if (!layout) return;
        this.lastKnownLayout = this.serialize(layout);
        table.setColumnPinning(layoutPinningToEngine(layout.columnPinning));
        table.setColumnVisibility(layout.columnVisibility);
        table.setColumnOrder(layout.columnOrder);
      });

    this.initialized = true;
    this.rebuildItems(table, labelMap);
  }

  private rebuildItems(table: AuroraTable<T>, labelMap: Map<string, string>): void {
    const items: ColumnToggleItem[] = table.getAllColumns().map((column) => ({
      key: column.id,
      label: labelMap.get(column.id) ?? column.id,
      visible: column.getIsVisible(),
      pinned: column.getIsPinned() === 'start',
      canHide: column.getCanHide(),
      canUnpin: !this.declaredStickyIds.has(column.id),
    }));
    // Sort by current column order so drag positions match table render.
    const order = table.atoms.columnOrder.get();
    if (order.length > 0) {
      const indexOf = new Map(order.map((id, i) => [id, i]));
      items.sort((a, b) => (indexOf.get(a.key) ?? Infinity) - (indexOf.get(b.key) ?? Infinity));
    }
    this.toggleItems.set(items);
  }

  private canUnpinId(id: string): boolean {
    return !this.declaredStickyIds.has(id);
  }

  // ─── persistence ────────────────────────────────────────────

  private serialize(layout: ColumnLayout): string {
    // Missing `left`/`right` keys and empty lists spell the same layout.
    const pinning = enginePinningToLayout(layoutPinningToEngine(layout.columnPinning));
    return JSON.stringify([pinning, layout.columnVisibility, layout.columnOrder]);
  }

  private persist(table: AuroraTable<T>): void {
    if (!this.layoutLoaded) return;
    const layout: ColumnLayout = {
      columnPinning: enginePinningToLayout(table.atoms.columnPinning.get()),
      columnVisibility: table.atoms.columnVisibility.get(),
      columnOrder: table.atoms.columnOrder.get(),
    };
    const serialized = this.serialize(layout);
    if (serialized === this.lastKnownLayout) return;

    this.lastKnownLayout = serialized;
    this.layoutStore.save(this.tableId(), layout);
  }
}
