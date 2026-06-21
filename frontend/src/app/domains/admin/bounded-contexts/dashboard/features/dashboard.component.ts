/**
 * Dashboard page (task 6.1) — composable widget grid.
 *
 * Renders the current account's persisted layout as a grid of widget tiles. Each tile
 * projects a lazily-loaded widget component resolved from the `AURORA_WIDGET` registry.
 * An edit mode gates drag / resize / delete and the "add widget" catalog; saving persists
 * the layout and re-fetches to rehydrate with server-assigned ids.
 *
 * ## Why the orchestration lives in pure helpers
 * The grid engine (Gridstack) is not exercised in JSDOM unit tests, so the page's testable
 * logic is extracted into `dashboard.orchestration.ts` and `dashboard.helpers.ts`. This
 * component is the thin shell that wires those helpers to `LayoutService` and signals; its
 * data flow is tested with the service mocked and the template never rendered (no grid mount)
 * (see `dashboard.component.spec.ts`). Theming follows Spartan/Tailwind tokens (dark + light).
 *
 * ## Refresh-capability discovery (NO reactive instance map)
 * The page does NOT track live widget instances. An earlier design read the rendered
 * `NgComponentOutlet`s in an `afterRenderEffect` and wrote them into a signal the template
 * re-read — with the old engine (angular-gridster2) mutating the DOM every change-detection
 * tick, that signal never stabilized and produced an infinite render loop (NG0103 in the
 * browser, which JSDOM unit tests cannot reproduce). Each `au-dashboard-tile` now discovers
 * its OWN projected widget instance via `contentChild(NgComponentOutlet)` and checks the
 * `RefreshableWidget` capability locally — no page-level signal is written from render.
 */
import { NgComponentOutlet } from '@angular/common';
import { Component, computed, inject, OnInit, signal, type Type } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AURORA_WIDGET,
  CurrentAccountService,
  filterWidgets,
  listContainerClass,
  useBreadcrumbs,
  type AuroraWidgetDef,
  type AuroraWidgetLink,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideLayoutDashboard,
  lucideLayoutGrid,
  lucidePlus,
  lucideSquarePen,
} from '@ng-icons/lucide';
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
    RouterLink,
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmIconImports,
    AuDashboardGridImports,
    AuDashboardTileImports,
    WidgetCatalogDialogImports,
  ],
  providers: [
    provideIcons({ lucideLayoutDashboard, lucideLayoutGrid, lucideSquarePen, lucidePlus }),
    provideTranslocoScope('dashboard'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'dashboard'"
      [class]="containerClass"
    >
      <!-- Page header: title + subtitle (left) and action buttons (right) in the SAME row
           (exception to the list-screen pattern, by request). -->
      <div class="mb-2 flex items-center justify-between gap-4">
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideLayoutDashboard"
              class="text-[1em]"
            />
            {{ t('dashboard.page.Title') }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">{{ t('dashboard.page.Subtitle') }}</p>
        </div>

        <!-- Edit affordances are offered only at desktop width (canEditByWidth): below the tablet
             breakpoint the dashboard is read-only, so the persisted layout is always 12-column. -->
        <div class="flex shrink-0 items-center gap-2">
          @if (canEditByWidth()) {
            @if (editMode()) {
              <button
                hlmBtn
                size="sm"
                (click)="openCatalog()"
              >
                <ng-icon
                  name="lucidePlus"
                  class="sm:mr-1"
                  hlm
                  size="sm"
                />
                <span class="hidden sm:inline">{{ t('dashboard.page.AddWidget') }}</span>
              </button>
              <button
                [disabled]="saving()"
                hlmBtn
                size="sm"
                variant="default"
                (click)="saveLayout()"
              >
                {{ t('dashboard.page.SaveLayout') }}
              </button>
              <button
                hlmBtn
                size="sm"
                variant="outline"
                (click)="finishEditing()"
              >
                {{ t('dashboard.page.DoneEditing') }}
              </button>
            } @else {
              <button
                hlmBtn
                size="sm"
                variant="outline"
                (click)="startEditing()"
              >
                <ng-icon
                  name="lucideSquarePen"
                  class="sm:mr-1"
                  hlm
                  size="sm"
                />
                {{ t('dashboard.page.EditLayout') }}
              </button>
            }
          }
        </div>
      </div>

      <!-- Grid / empty state -->
      <div>
        @if (items().length === 0) {
          <div
            class="border-border text-muted-foreground flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-16 text-center"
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
            [items]="items()"
            [editMode]="editMode()"
            [tileTemplate]="tile"
            (itemChange)="onItemChange($event)"
            (itemResize)="onItemResize($event)"
            (editableByWidthChange)="onEditableByWidthChange($event)"
          />

          <!-- Per-item tile, rendered by the grid inside each grid-stack-item-content.
               let-item receives the DashboardGridItem as the implicit context. -->
          <ng-template
            #tile
            let-item
          >
            <au-dashboard-tile
              [editMode]="editMode()"
              [title]="t(titleFor(item.id))"
              [watermarkUrl]="watermarkFor(item.id)"
              (delete)="onDelete(item.id)"
            >
              @if (componentFor(item.id); as widgetComponent) {
                <ng-container
                  [ngComponentOutlet]="widgetComponent"
                  [ngComponentOutletInputs]="inputsFor(item.id)"
                />
              }
              @if (linkFor(item.id); as link) {
                <!-- tile-footer projects this into the tile's fixed footer slot, so the
                     drill-down link stays put while the widget body scrolls. -->
                <a
                  class="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline"
                  [routerLink]="link.route"
                  tile-footer
                >
                  {{ link.label ?? 'Ver más' }} →
                </a>
              }
            </au-dashboard-tile>
          </ng-template>
        }
      </div>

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
export default class DashboardComponent implements OnInit {
  // ── DI ──────────────────────────────────────────────────────────────────────
  private readonly layoutService = inject(LayoutService);
  private readonly currentAccount = inject(CurrentAccountService);
  private readonly registeredWidgets = inject(AURORA_WIDGET, { optional: true }) ?? [];

  // ── Layout ───────────────────────────────────────────────────────────────────
  protected readonly containerClass = listContainerClass('standalone');

  // ── Breadcrumb ───────────────────────────────────────────────────────────────
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Dashboard' }]);

  // ── State ───────────────────────────────────────────────────────────────────

  /** Placed grid items, in render order. Drives both the grid and the tiles. */
  readonly items = signal<DashboardGridItem[]>([]);

  /** When true, drag / resize / delete / add are enabled. */
  readonly editMode = signal(false);

  /**
   * Whether the grid is wide enough (desktop) to offer layout editing. Driven by the grid's
   * `editableByWidthChange` output. Below the tablet breakpoint the edit affordances are hidden
   * and editing is forced off, so only the 12-column desktop layout is ever persisted.
   */
  readonly canEditByWidth = signal(true);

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

  // ── Computed ──────────────────────────────────────────────────────────────────

  /** Permission-filtered widgets the current session may see. */
  private readonly visibleWidgets = computed<AuroraWidgetDef[]>(() =>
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

  /**
   * The Transloco key for a grid item's widget title.
   * Used in the template as `t(titleFor(item.id))` — the `*transloco` directive
   * that wraps the grid resolves the key in the 'dashboard' scope.
   * Returns an empty string if the item has not been mapped yet (before layout loads).
   */
  titleFor(itemId: string): string {
    const widgetId = this.widgetIdByItemId().get(itemId);
    if (widgetId === undefined) {
      return '';
    }
    return this.registeredWidgets.find((w) => w.id === widgetId)?.translation ?? '';
  }

  /**
   * Per-instance config for the mounted widget component, passed via
   * `[ngComponentOutletInputs]` (design D1). Returns `undefined` when the
   * widget declares no `inputs`, preserving the zero-overhead path for widgets
   * that do not use archetype inputs.
   */
  inputsFor(itemId: string): Record<string, unknown> | undefined {
    const widgetId = this.widgetIdByItemId().get(itemId);
    if (widgetId === undefined) {
      return undefined;
    }
    return this.registeredWidgets.find((w) => w.id === widgetId)?.inputs;
  }

  /**
   * Optional drill-down link for a grid item's widget (design D9).
   * Returns the `AuroraWidgetLink` when the widget declares one, or `null`
   * when absent — the template renders the affordance only when truthy.
   */
  linkFor(itemId: string): AuroraWidgetLink | null {
    const widgetId = this.widgetIdByItemId().get(itemId);
    if (widgetId === undefined) {
      return null;
    }
    return this.registeredWidgets.find((w) => w.id === widgetId)?.link ?? null;
  }

  /**
   * Optional background-watermark icon URL for a grid item's widget. Only archetypes
   * that opt in (stat/KPI tiles via `defineStatWidget`) populate `watermarkIconUrl`,
   * so this returns `null` for chart/table tiles — the tile then renders no watermark.
   */
  watermarkFor(itemId: string): string | null {
    const widgetId = this.widgetIdByItemId().get(itemId);
    if (widgetId === undefined) {
      return null;
    }
    return this.registeredWidgets.find((w) => w.id === widgetId)?.watermarkIconUrl ?? null;
  }

  // ── Edit-mode toggles ─────────────────────────────────────────────────────────

  startEditing(): void {
    this.editMode.set(true);
  }

  finishEditing(): void {
    this.editMode.set(false);
  }

  /**
   * Reacts to the grid crossing the desktop/tablet width threshold. Mirrors the editability into
   * `canEditByWidth` (gates the affordances) and, when the grid shrinks below desktop while in
   * edit mode, exits edit mode so the dashboard isn't left in a stuck, non-interactive edit state.
   */
  onEditableByWidthChange(editable: boolean): void {
    this.canEditByWidth.set(editable);
    if (!editable && this.editMode()) {
      this.finishEditing();
    }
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
            // No re-fetch on success. Saving is a wholesale REPLACE: the server regenerates every
            // item PK and never echoes ids back (the payload carries widgetId + geometry, not ids).
            // Re-fetching would swap each tile's client id for a fresh PK, changing the @for `track`
            // identity of every tile — Angular would then tear down and rebuild each widget,
            // re-running its data fetch / chart animation, for no functional gain (client ids are
            // only used to resolve widgetId, the @for track and gs-id, which all keep working). So
            // we leave edit mode and keep the just-arranged layout exactly as it is on screen.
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
          // Each tile discovers its own projected widget instance (for the refresh-capability
          // check) via `contentChild(NgComponentOutlet)` — the page no longer tracks instances.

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
  private async resolveWidgetComponent(widget: AuroraWidgetDef): Promise<void> {
    if (this.resolvedComponents().has(widget.id)) {
      return;
    }
    const component = await widget.component();
    this.resolvedComponents.update((map) => new Map(map).set(widget.id, component));
  }
}
