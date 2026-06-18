/**
 * Dashboard page (task 6.1) — composable widget grid.
 *
 * Renders the current account's persisted layout as a grid of widget tiles. Each tile
 * projects a lazily-loaded widget component resolved from the `DASHBOARD_WIDGET` registry.
 * An edit mode gates drag / resize / delete and the "add widget" catalog; saving persists
 * the layout and re-fetches to rehydrate with server-assigned ids.
 *
 * ## Why the orchestration lives in pure helpers
 * angular-gridster2 cannot mount in JSDOM (NG0103 with the zoneless provider), so the page's
 * testable logic is extracted into `dashboard.orchestration.ts` and `dashboard.helpers.ts`.
 * This component is the thin shell that wires those helpers to `LayoutService` and signals;
 * its data flow is tested with the service mocked and the grid/tile stubbed
 * (see `dashboard.component.spec.ts`). Theming follows Spartan/Tailwind tokens (dark + light).
 */
import { NgComponentOutlet } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  inject,
  signal,
  viewChildren,
  type Type,
} from '@angular/core';
import {
  CurrentAccountService,
  DASHBOARD_WIDGET,
  filterWidgets,
  type DashboardWidgetDef,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLayoutGrid, lucidePencil, lucidePlus } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { finalize, take } from 'rxjs';
import {
  AuDashboardGridImports,
  AuDashboardTileImports,
  type DashboardGridItem,
  type DashboardGridItemGeometry,
} from '../../../../../../@aurora/modules/dashboard/components';
import type { DashboardLayoutItem } from '../layout';
import { LayoutService } from '../layout';
import { resolveLayoutItems } from './dashboard.helpers';
import {
  addWidgetItem,
  applyGeometryChange,
  buildSavePayload,
  removeItem,
} from './dashboard.orchestration';
import { WidgetCatalogDialogImports } from './widget-catalog-dialog.component';

@Component({
  selector: 'au-dashboard',
  imports: [
    NgComponentOutlet,
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmIconImports,
    AuDashboardGridImports,
    AuDashboardTileImports,
    WidgetCatalogDialogImports,
  ],
  providers: [
    provideIcons({ lucideLayoutGrid, lucidePencil, lucidePlus }),
    provideTranslocoScope('dashboard'),
  ],
  host: { class: 'block h-full' },
  template: `
    <div
      *transloco="let t; scope: 'dashboard'"
      class="flex h-full flex-col gap-4 p-4"
    >
      <!-- Header -->
      <div class="flex items-start justify-between gap-4">
        <div>
          <h1 class="text-foreground text-2xl font-bold tracking-tight">
            {{ t('dashboard.page.Title') }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">
            {{ t('dashboard.page.Subtitle') }}
          </p>
        </div>

        <div class="flex shrink-0 items-center gap-2">
          @if (editMode()) {
            <button
              hlmBtn
              variant="default"
              (click)="openCatalog()"
            >
              <ng-icon
                name="lucidePlus"
                class="mr-2 size-4"
                hlm
              />
              {{ t('dashboard.page.AddWidget') }}
            </button>
            <button
              hlmBtn
              variant="outline"
              (click)="finishEditing()"
            >
              {{ t('dashboard.page.DoneEditing') }}
            </button>
          } @else {
            <button
              hlmBtn
              variant="outline"
              (click)="startEditing()"
            >
              <ng-icon
                name="lucidePencil"
                class="mr-2 size-4"
                hlm
              />
              {{ t('dashboard.page.EditLayout') }}
            </button>
          }
        </div>
      </div>

      <!-- Grid / empty state -->
      <div class="min-h-0 flex-1">
        @if (items().length === 0) {
          <div
            class="border-border text-muted-foreground flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-16 text-center"
          >
            <ng-icon
              name="lucideLayoutGrid"
              class="size-10 opacity-40"
            />
            <p class="text-foreground font-medium">{{ t('dashboard.page.EmptyTitle') }}</p>
            <p class="max-w-sm text-sm">{{ t('dashboard.page.EmptySubtitle') }}</p>
          </div>
        } @else {
          <au-dashboard-grid
            class="h-full"
            [items]="items()"
            [editMode]="editMode()"
            (itemChange)="onItemChange($event)"
            (itemResize)="onItemResize($event)"
          >
            @for (item of items(); track item.id) {
              <au-dashboard-tile
                [editMode]="editMode()"
                [widgetInstance]="instanceFor(item.id)"
                (delete)="onDelete(item.id)"
              >
                @if (componentFor(item.id); as widgetComponent) {
                  <ng-container [ngComponentOutlet]="widgetComponent" />
                }
              </au-dashboard-tile>
            }
          </au-dashboard-grid>
        }
      </div>

      <!-- Save bar (edit mode only) -->
      @if (editMode()) {
        <div class="flex justify-end">
          <button
            [disabled]="saving()"
            hlmBtn
            variant="default"
            (click)="saveLayout()"
          >
            {{ t('dashboard.page.SaveLayout') }}
          </button>
        </div>
      }

      <!-- Widget catalog dialog -->
      @if (catalogOpen()) {
        <au-widget-catalog-dialog
          (widgetSelected)="onWidgetSelected($event)"
          (closed)="catalogOpen.set(false)"
        />
      }
    </div>
  `,
})
export default class DashboardComponent {
  // ── DI ──────────────────────────────────────────────────────────────────────
  private readonly layoutService = inject(LayoutService);
  private readonly currentAccount = inject(CurrentAccountService);
  private readonly registeredWidgets = inject(DASHBOARD_WIDGET, { optional: true }) ?? [];

  // ── State ───────────────────────────────────────────────────────────────────

  /** Placed grid items, in render order. Drives both the grid and the tiles. */
  readonly items = signal<DashboardGridItem[]>([]);

  /** When true, drag / resize / delete / add are enabled. */
  readonly editMode = signal(false);

  /** Whether the widget catalog dialog is open. */
  readonly catalogOpen = signal(false);

  /** True while a save request is in flight (disables the save button). */
  readonly saving = signal(false);

  /**
   * Map from grid-item id → backing widget id. Needed to build the save payload
   * (the grid item's id is the layout-item id / temp id, NOT the widget id) and to
   * resolve which widget component each tile must render.
   */
  private readonly widgetIdByItemId = signal<ReadonlyMap<string, string>>(new Map());

  /** Resolved widget component types, keyed by widget id (lazy-loaded on demand). */
  private readonly resolvedComponents = signal<Map<string, Type<unknown>>>(new Map());

  /** Live widget component instances, keyed by grid-item id (for the refresh capability check). */
  private readonly instances = signal<Map<string, object>>(new Map());

  /**
   * All rendered `NgComponentOutlet` directives, in `@for` (= `items()`) order. Used to recover
   * each tile's live widget instance for the `RefreshableWidget` capability check — Angular's
   * `NgComponentOutlet` exposes no instance output, so we read its `componentInstance` getter
   * after render. The Nth outlet corresponds to the Nth item (same iteration order).
   */
  private readonly outlets = viewChildren(NgComponentOutlet);

  constructor() {
    // Sync live widget instances into the map whenever the rendered outlets change.
    // We only write when the (itemId → instance) content actually differs, otherwise a fresh
    // Map reference every render would retrigger this effect → infinite render loop (the template
    // reads `instances()` via `instanceFor`).
    afterRenderEffect(() => {
      const outlets = this.outlets();
      const currentItems = this.items();
      const next = new Map<string, object>();

      outlets.forEach((outlet, index) => {
        const instance = outlet.componentInstance;
        const item = currentItems[index];
        if (instance !== null && item !== undefined) {
          next.set(item.id, instance as object);
        }
      });

      if (!this.sameInstanceMap(this.instances(), next)) {
        this.instances.set(next);
      }
    });
  }

  /** Shallow equality for the (itemId → instance) maps: same keys mapping to the same instances. */
  private sameInstanceMap(a: Map<string, object>, b: Map<string, object>): boolean {
    if (a.size !== b.size) {
      return false;
    }
    for (const [key, value] of a) {
      if (b.get(key) !== value) {
        return false;
      }
    }
    return true;
  }

  // ── Computed ──────────────────────────────────────────────────────────────────

  /** Permission-filtered widgets the current session may see. */
  private readonly visibleWidgets = computed<DashboardWidgetDef[]>(() =>
    filterWidgets(
      [...this.registeredWidgets],
      this.currentAccount.permissions(),
      this.currentAccount.permissionsLoaded(),
    ),
  );

  // ── Lifecycle ───────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this.loadLayout();
  }

  // ── Template lookups ──────────────────────────────────────────────────────────

  /** The resolved widget component for a grid item, or `null` while it lazy-loads. */
  componentFor(itemId: string): Type<unknown> | null {
    const widgetId = this.widgetIdByItemId().get(itemId);
    if (widgetId === undefined) {
      return null;
    }
    return this.resolvedComponents().get(widgetId) ?? null;
  }

  /** The live widget instance for a grid item, or `null` if not mounted yet. */
  instanceFor(itemId: string): object | null {
    return this.instances().get(itemId) ?? null;
  }

  // ── Edit-mode toggles ─────────────────────────────────────────────────────────

  startEditing(): void {
    this.editMode.set(true);
  }

  finishEditing(): void {
    this.editMode.set(false);
  }

  openCatalog(): void {
    this.catalogOpen.set(true);
  }

  // ── Grid geometry handlers ──────────────────────────────────────────────────

  onItemChange(geometry: DashboardGridItemGeometry): void {
    this.items.update((items) => applyGeometryChange(items, geometry));
  }

  onItemResize(geometry: DashboardGridItemGeometry): void {
    this.items.update((items) => applyGeometryChange(items, geometry));
  }

  // ── Add / delete ──────────────────────────────────────────────────────────────

  /**
   * Handles a catalog selection: places the chosen widget at the next free position
   * with its default span. The catalog emits a `DashboardLayoutItem` with `id === ''`
   * (the backend assigns the PK on save); we mint a temporary client-side id meanwhile.
   * A selection whose widget is not in the visible registry is ignored.
   */
  onWidgetSelected(item: DashboardLayoutItem): void {
    const widget = this.visibleWidgets().find((w) => w.id === item.widgetId);
    if (widget === undefined) {
      this.catalogOpen.set(false);
      return;
    }

    const tempId = `tmp-${item.widgetId}-${Date.now()}-${this.items().length}`;
    this.items.update((items) => addWidgetItem(items, widget, tempId));
    this.mapWidget(tempId, widget.id);
    void this.resolveWidgetComponent(widget);
    this.catalogOpen.set(false);
  }

  onDelete(itemId: string): void {
    this.items.update((items) => removeItem(items, itemId));
    this.unmapWidget(itemId);
  }

  // ── Persistence ───────────────────────────────────────────────────────────────

  saveLayout(): void {
    const payload = buildSavePayload(this.items(), this.widgetIdByItemId());
    this.saving.set(true);

    this.layoutService
      .saveMyLayout(payload)
      .pipe(
        take(1),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (saved) => {
          if (saved) {
            // The mutation returns Boolean — re-fetch to rehydrate with server-assigned ids.
            this.loadLayout();
            this.editMode.set(false);
          }
        },
        // Swallow at the subscriber so the stream completes cleanly; the global GraphQL error
        // handler (ErrorLink → GRAPHQL_ERROR_HANDLER) already surfaces a toast. We deliberately
        // do NOT re-fetch or leave edit mode on failure, so the user keeps their unsaved layout.
        error: () => {
          /* handled globally; finalize() already cleared `saving` */
        },
      });
  }

  // ── Private ─────────────────────────────────────────────────────────────────

  /**
   * Fetches the persisted layout and rebuilds the grid: resolves each persisted row
   * against the visible-widget set (dropping unknown widget ids), rebuilds the
   * item→widget map, and lazy-loads each tile's widget component.
   */
  private loadLayout(): void {
    this.layoutService
      .fetchMyLayout()
      .pipe(take(1))
      .subscribe({
        next: (layout) => {
          const layoutItems = layout?.items ?? [];
          const widgets = this.visibleWidgets();
          const gridItems = resolveLayoutItems(layoutItems, widgets);

          this.items.set(gridItems);
          this.rebuildWidgetMap(layoutItems, gridItems);
          // Live instances are re-synced by the afterRenderEffect once the outlets re-render.

          for (const item of layoutItems) {
            const widget = widgets.find((w) => w.id === item.widgetId);
            if (widget !== undefined) {
              void this.resolveWidgetComponent(widget);
            }
          }
        },
        // A fetch failure is surfaced by the global GraphQL error handler (toast); we leave the
        // grid empty rather than crash. Swallowed here so the stream completes cleanly.
        error: () => {
          /* handled globally */
        },
      });
  }

  /** Rebuilds the item→widget map from the persisted rows that survived resolution. */
  private rebuildWidgetMap(
    layoutItems: DashboardLayoutItem[],
    gridItems: DashboardGridItem[],
  ): void {
    const survivingIds = new Set(gridItems.map((i) => i.id));
    const map = new Map<string, string>();
    for (const item of layoutItems) {
      if (survivingIds.has(item.id)) {
        map.set(item.id, item.widgetId);
      }
    }
    this.widgetIdByItemId.set(map);
  }

  private mapWidget(itemId: string, widgetId: string): void {
    this.widgetIdByItemId.update((map) => new Map(map).set(itemId, widgetId));
  }

  private unmapWidget(itemId: string): void {
    this.widgetIdByItemId.update((map) => {
      const next = new Map(map);
      next.delete(itemId);
      return next;
    });
  }

  /** Lazily resolves and caches a widget's component type from its `component()` thunk. */
  private async resolveWidgetComponent(widget: DashboardWidgetDef): Promise<void> {
    if (this.resolvedComponents().has(widget.id)) {
      return;
    }
    const component = await widget.component();
    this.resolvedComponents.update((map) => new Map(map).set(widget.id, component));
  }
}
