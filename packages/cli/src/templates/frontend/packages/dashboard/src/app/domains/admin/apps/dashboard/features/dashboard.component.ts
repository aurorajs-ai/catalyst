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
import { Component, computed, DestroyRef, inject, OnInit, signal, type Type } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  AuDashboardGridImports,
  AuDashboardTileImports,
  AURORA_WIDGET,
  CurrentAccountService,
  deriveScopes,
  filterWidgets,
  listContainerClass,
  useBreadcrumbs,
  type AuroraWidgetDef,
  type AuroraWidgetLink,
  type DashboardGridItem,
  type DashboardGridItemGeometry,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideLayoutDashboard,
  lucideLayoutGrid,
  lucidePlus,
  lucideSquarePen,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { finalize, forkJoin, of, take } from 'rxjs';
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
        } @else if (scopesReady()) {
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
                <!-- Remount key (design D4 "Reconfigure remounts the widget"): NgComponentOutlet
                     only calls setInput when ngComponentOutletInputs changes — it never
                     destroys/recreates the component, so a reconfigured widget would otherwise
                     keep running with its ORIGINAL ngOnInit/refresh state and silently ignore
                     the new config. Wrapping the outlet in an @for tracked by a per-item revision
                     number forces Angular to tear down and recreate ONLY this tile's embedded view
                     (and therefore the outlet + its component) when bumpRemountRevision changes
                     that entry — every other tile's revision, and its grid-stack-item geometry
                     (owned by au-dashboard-grid/GridStack, one level up), is untouched. -->
                @for (rev of remountKeyFor(item.id); track rev) {
                  <ng-container
                    [ngComponentOutlet]="widgetComponent"
                    [ngComponentOutletInputs]="inputsFor(item.id)"
                  />
                }
              }
              @if (linkFor(item.id); as link) {
                <!-- tile-footer projects this into the tile's fixed footer slot, so the
                     drill-down link stays put while the widget body scrolls. -->
                <a
                  class="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline"
                  [routerLink]="link.route"
                  tile-footer
                >
                  {{ t(link.label ?? 'dashboard.widgets.SeeFullList') }} →
                </a>
              }
              @if (editMode() && hasContract(item.id)) {
                <!-- Reconfigure action (design D4): edit-mode only, only for widgets that
                     declare a config contract. Opens the SAME configuration step the catalog
                     uses to add a widget, preloaded with this instance's stored configuration. -->
                <button
                  type="button"
                  class="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline"
                  tile-footer
                  (click)="openReconfigure(item.id)"
                >
                  {{ t('dashboard.page.Reconfigure') }}
                </button>
              }
            </au-dashboard-tile>
          </ng-template>
        }
      </div>

      <!-- Widget catalog dialog — reused for "add" (list first) and "reconfigure"
           (jumps straight into the configuration step for the target instance). -->
      @if (catalogOpen()) {
        <au-widget-catalog-dialog
          [reconfigureItem]="reconfigureTarget()"
          (widgetSelected)="onWidgetSelected($event)"
          (reconfigured)="onReconfigured($event)"
          (closed)="onCatalogClosed()"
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
  private readonly _transloco = inject(TranslocoService);
  private readonly _destroyRef = inject(DestroyRef);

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

  /**
   * When set, the catalog dialog opens directly into the configuration step for THIS placed
   * instance (design D4 "Reconfigure") instead of the widget list. `null` means the dialog (when
   * open) is in its normal "add a widget" mode.
   */
  readonly reconfigureTarget = signal<{
    itemId: string;
    widget: AuroraWidgetDef;
    config: unknown;
  } | null>(null);

  /** True while a save request is in flight (disables the save button). */
  readonly saving = signal(false);

  /**
   * True once all BC scopes required by the registered widgets have been loaded for the
   * active language. The grid render is gated on this signal so no raw translation keys
   * ever flash before their scope JSON is available (D3).
   *
   * Starts `false`; set to `true` after every `_loadWidgetScopes` call completes.
   * Resets to `false` on language change so the grid hides while new-language scope
   * files are fetched, then becomes `true` again once all loads resolve.
   */
  readonly scopesReady = signal(false);

  /**
   * Map from grid-item id → backing widget id. Needed to build the save payload
   * (the grid item's id is the layout-item id / temp id, NOT the widget id) and to
   * resolve which widget component each tile must render.
   */
  private readonly widgetIdByItemId = signal<ReadonlyMap<string, string>>(new Map());

  /**
   * Map from grid-item id → opaque per-instance widget configuration (design D1/D2).
   * Seeded from `my-layout` on load, updated on add (catalog confirm) and reconfigure
   * (catalog confirm again, replacing only that one entry); an item absent from this map
   * has no configuration. The dashboard never reads or interprets the values it holds.
   */
  private readonly configByItemId = signal<ReadonlyMap<string, unknown>>(new Map());

  /**
   * Map from grid-item id → remount revision (design D4 "Reconfigure remounts the widget").
   * Bumped ONLY when a reconfiguration is confirmed for that instance (`onReconfigured`); an
   * item absent from this map is treated as revision 0. `remountKeyFor` turns this into the
   * `@for` track key that forces the tile's `NgComponentOutlet` to be destroyed and recreated —
   * see the template comment beside it. Never bumped on add/delete: a freshly-added item mounts
   * naturally (its outlet appears for the first time), so there is nothing to remount yet.
   */
  private readonly reconfigureRevisionByItemId = signal<ReadonlyMap<string, number>>(new Map());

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
    this._loadWidgetScopes(true);
    this._subscribeToLangChanges();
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
   * Per-instance inputs for the mounted widget component, passed via
   * `[ngComponentOutletInputs]` (design D1/D5). Returns EXACTLY `def.inputs` for a widget
   * without a config contract (unchanged behavior — Angular would otherwise report an input
   * the mounted component does not declare), or `{ ...def.inputs, config, reconfigure }` for
   * one WITH a contract: `config` is this instance's own stored value (`null` when absent),
   * and `reconfigure` is a callback the widget can invoke to ask the host to reconfigure it
   * (e.g. from an "out of date" state) — omitted (`undefined`) below desktop width
   * (`canEditByWidth`), where the dashboard is read-only: a widget only renders its
   * "Reconfigure" button when this input is defined, so a below-desktop instance shows the
   * out-of-date message with no dead button that would otherwise no-op on click.
   */
  inputsFor(itemId: string): Record<string, unknown> | undefined {
    const widgetId = this.widgetIdByItemId().get(itemId);
    if (widgetId === undefined) {
      return undefined;
    }
    const widget = this.registeredWidgets.find((w) => w.id === widgetId);
    if (widget === undefined) {
      return undefined;
    }
    if (widget.config === undefined) {
      return widget.inputs;
    }
    return {
      ...widget.inputs,
      config: this.configByItemId().get(itemId) ?? null,
      reconfigure: this.canEditByWidth() ? () => this.requestReconfigure(itemId) : undefined,
    };
  }

  /**
   * The `@for` track key for a grid item's projected `NgComponentOutlet` (design D4 "Reconfigure
   * remounts the widget"). Returns a single-element array so the template's `@for (rev of
   * remountKeyFor(item.id); track rev)` renders exactly one outlet; when `bumpRemountRevision`
   * changes the tracked value, Angular destroys the previous embedded view (and its outlet's
   * component instance) and creates a fresh one, which mounts a NEW instance receiving the
   * CURRENT `inputsFor(itemId)` (including the just-confirmed config). An item with no recorded
   * revision yet returns `[0]`, so a widget's first mount is unaffected.
   */
  remountKeyFor(itemId: string): readonly number[] {
    return [this.reconfigureRevisionByItemId().get(itemId) ?? 0];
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

  /**
   * True when the grid item's widget declares a config contract (design D3/D4) — drives the
   * tile's "Reconfigure" action, shown only for widgets that offer one to reconfigure.
   */
  hasContract(itemId: string): boolean {
    const widgetId = this.widgetIdByItemId().get(itemId);
    if (widgetId === undefined) {
      return false;
    }
    return this.registeredWidgets.find((w) => w.id === widgetId)?.config !== undefined;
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
    this.reconfigureTarget.set(null);
    this.catalogOpen.set(true);
  }

  /**
   * Opens the catalog dialog directly into the configuration step for a placed instance
   * (design D4 "Reconfigure"). A no-op when the item's widget declares no config contract —
   * defensive, since the caller (tile action / `reconfigure` input) already gates on
   * `hasContract`/the widget declaring a contract.
   */
  openReconfigure(itemId: string): void {
    const widgetId = this.widgetIdByItemId().get(itemId);
    const widget = this.registeredWidgets.find((w) => w.id === widgetId);
    if (widget === undefined || widget.config === undefined) {
      return;
    }
    this.reconfigureTarget.set({
      itemId,
      widget,
      config: this.configByItemId().get(itemId) ?? null,
    });
    this.catalogOpen.set(true);
  }

  /**
   * Callback passed to a configurable widget as its `reconfigure` input (design D4
   * "Out-of-date request"). `inputsFor` only wires this callback in when `canEditByWidth`
   * is true (see its own doc comment) — the width gate is enforced at that single source,
   * not repeated here as a defensive no-op.
   */
  private requestReconfigure(itemId: string): void {
    this.editMode.set(true);
    this.openReconfigure(itemId);
  }

  /**
   * Applies a confirmed reconfiguration (design D4): replaces ONLY that instance's config in
   * the map — geometry and every other instance are untouched — and closes the dialog. This is
   * a layout CHANGE, persisted like any other by the explicit "Save layout" action.
   */
  onReconfigured(event: { itemId: string; config: unknown }): void {
    this.mapConfig(event.itemId, event.config);
    this.bumpRemountRevision(event.itemId);
    this.reconfigureTarget.set(null);
    this.catalogOpen.set(false);
  }

  onCatalogClosed(): void {
    this.reconfigureTarget.set(null);
    this.catalogOpen.set(false);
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
    this.mapConfig(tempId, item.config ?? null);
    void this.resolveWidgetComponent(widget);
    this.catalogOpen.set(false);
  }

  onDelete(itemId: string): void {
    this.items.update((items) => removeItem(items, itemId));
    this.unmapWidget(itemId);
    this.unmapConfig(itemId);
  }

  // ── Persistence ───────────────────────────────────────────────────────────────

  saveLayout(): void {
    const payload = buildSavePayload(this.items(), this.widgetIdByItemId(), this.configByItemId());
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
          this.rebuildConfigMap(layoutItems, gridItems);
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

  /**
   * Collects the full i18n keys declared by all registered widgets:
   * - column header keys from `inputs.columns`
   * - link label key from `link.label`
   * - chart label key prefix from `inputs.i18nLabelKeyPrefix` (prefix itself carries the scope)
   */
  private _collectWidgetKeys(widgets: AuroraWidgetDef[]): string[] {
    const keys: string[] = [];
    for (const widget of widgets) {
      // Table widget column headers
      const columns = widget.inputs?.['columns'];
      if (Array.isArray(columns)) {
        for (const col of columns as { header?: string }[]) {
          if (typeof col.header === 'string') {
            keys.push(col.header);
          }
        }
      }
      // Chart label key prefix — treat it as a full key so deriveScopes extracts the scope
      const prefix = widget.inputs?.['i18nLabelKeyPrefix'];
      if (typeof prefix === 'string') {
        keys.push(prefix);
      }
      // Footer link label
      if (typeof widget.link?.label === 'string') {
        keys.push(widget.link.label);
      }
    }
    return keys;
  }

  /**
   * Derives the BC scopes from the registered widgets' full keys and loads them for
   * the active language via `TranslocoService.load`. On the INITIAL call, gates the
   * grid render by setting `scopesReady` to `false` while loading and `true` once all
   * scopes resolve. On subsequent calls (language changes) `scopesReady` is NOT reset
   * so the grid stays mounted — widgets re-resolve their text in place via their own
   * `_langTick` reactivity.
   *
   * When no widget declares any translatable key, `forkJoin([])` completes immediately
   * and `scopesReady` becomes `true` on the next tick (zero async work needed).
   *
   * @param isInitialLoad - Pass `true` on ngOnInit so the grid render is gated until
   *   all scopes are ready. Pass `false` on language changes to skip the gate reset.
   */
  private _loadWidgetScopes(isInitialLoad: boolean): void {
    if (isInitialLoad) {
      this.scopesReady.set(false);
    }

    const lang = this._transloco.getActiveLang();
    const keys = this._collectWidgetKeys([...this.registeredWidgets]);
    const scopes = deriveScopes(keys);

    // Load each scope using the `scope/lang` form so Transloco fetches
    // `/i18n/<scope>/<lang>.json` (e.g. `/i18n/o-auth/es.json`). Without the
    // language segment the loader fetches `/i18n/<scope>.json` which does not exist.
    const loads =
      scopes.length > 0
        ? scopes.map((scope) => this._transloco.load(`${scope}/${lang}`))
        : [of(null)];

    forkJoin(loads)
      .pipe(take(1))
      .subscribe({
        next: () => {
          if (isInitialLoad) {
            this.scopesReady.set(true);
          }
        },
        error: () => {
          if (isInitialLoad) {
            this.scopesReady.set(true); // scope load failure is non-fatal; show grid anyway
          }
        },
      });
  }

  /**
   * Re-loads BC scopes for the new language after each language change. Uses
   * `selectTranslation()` (not bare `langChanges$`) so we react only after the new
   * lang's base translations are fully loaded (RULE 3). Does NOT reset `scopesReady`
   * on language changes — the grid stays mounted and widgets re-render in place.
   */
  private _subscribeToLangChanges(): void {
    this._transloco
      .selectTranslation()
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => {
        this._loadWidgetScopes(false);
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

  /**
   * Rebuilds the item→config map from the persisted rows that survived resolution
   * (design D1/D2). An item with no `config` (or `null`) is simply absent from the
   * map — `inputsFor` treats an absent entry the same as an explicit `null`.
   */
  private rebuildConfigMap(
    layoutItems: DashboardLayoutItem[],
    gridItems: DashboardGridItem[],
  ): void {
    const survivingIds = new Set(gridItems.map((i) => i.id));
    const map = new Map<string, unknown>();
    for (const item of layoutItems) {
      if (survivingIds.has(item.id) && item.config != null) {
        map.set(item.id, item.config);
      }
    }
    this.configByItemId.set(map);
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

  private mapConfig(itemId: string, config: unknown): void {
    this.configByItemId.update((map) => {
      const next = new Map(map);
      if (config == null) {
        next.delete(itemId);
      } else {
        next.set(itemId, config);
      }
      return next;
    });
  }

  /** Bumps a grid item's remount revision (design D4) — see `remountKeyFor` for why. */
  private bumpRemountRevision(itemId: string): void {
    this.reconfigureRevisionByItemId.update((map) => {
      const next = new Map(map);
      next.set(itemId, (next.get(itemId) ?? 0) + 1);
      return next;
    });
  }

  private unmapConfig(itemId: string): void {
    this.configByItemId.update((map) => {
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
