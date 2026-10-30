import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
  ViewContainerRef,
  type ComponentRef,
  type OutputRefSubscription,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AURORA_WIDGET, CurrentAccountService, filterWidgets, type AuroraWidgetDef } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLayoutGrid, lucideSearch, lucideX } from '@ng-icons/lucide';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import type { DashboardLayoutItem } from '../layout';
import type { CatalogFilter, CatalogWidgetDef } from './widget-catalog.helpers';
import {
  CATALOG_ALL,
  filterByCategory,
  filterBySearch,
  WIDGET_CATEGORY,
} from './widget-catalog.helpers';

/**
 * Structural contract an editor component MUST satisfy (design D4): an input named `config`
 * (the initial value, `null` when adding) and two outputs, `confirmed` (the new configuration)
 * and `cancelled`. Declared here — not in `@aurora` — because it describes how THIS dialog
 * CONSUMES a lazily-loaded editor's instance; the widget-definition-side contract
 * (`AuroraWidgetConfigContract.editor`) already lives in the framework (task 2.2) and only
 * promises `Type<unknown>`, by design (HR-PORTS-001: the framework carries no opinion on the
 * editor's shape beyond "a component").
 */
interface WidgetConfigEditorInstance {
  confirmed: { subscribe: (callback: (value: unknown) => void) => OutputRefSubscription };
  cancelled: { subscribe: (callback: () => void) => OutputRefSubscription };
}

function isConfigEditorInstance(value: unknown): value is WidgetConfigEditorInstance {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { confirmed?: unknown }).confirmed === 'object' &&
    typeof (value as { cancelled?: unknown }).cancelled === 'object'
  );
}

// ── Component ──────────────────────────────────────────────────────────────────

/**
 * Widget catalog dialog (task 6.4).
 *
 * Lists all permission-visible widgets in a modal with:
 *   - A search input for filtering by widget title, description or id.
 *   - Tabs: Todos / KPIs / Gráficas / Tablas / Sistema.
 *   - Widget cards showing the name, icon and default span.
 *
 * Emits `widgetSelected` with the new `DashboardLayoutItem` (id='' — backend
 * assigns the PK) when the user clicks "Añadir" on a card.
 * Emits `closed` when the user dismisses the dialog.
 *
 * @example
 * ```html
 * <au-widget-catalog-dialog
 *   (widgetSelected)="onWidgetAdded($event)"
 *   (closed)="catalogOpen.set(false)"
 * />
 * ```
 */
@Component({
  selector: 'au-widget-catalog-dialog',
  imports: [
    FormsModule,
    TranslocoDirective,
    NgIcon,
    HlmDialogImports,
    HlmInputImports,
    HlmTabsImports,
  ],
  providers: [
    provideIcons({ lucideLayoutGrid, lucideSearch, lucideX }),
    provideTranslocoScope('dashboard'),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'dashboard'">
      <hlm-dialog
        [state]="'open'"
        (closed)="closed.emit()"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          aria-describedby="catalog-desc"
          class="!w-[90vw] !max-w-2xl"
        >
          @if (configuringWidget(); as widget) {
            <!-- Configuration step (design D4): reused for the ADD flow (a widget with a
                 contract was just selected from the list below) and the RECONFIGURE flow
                 (the reconfigureItem input jumps straight here, skipping the list entirely).
                 The editor itself owns confirm/cancel — this step only hosts it. -->
            <hlm-dialog-header>
              <h2 hlmDialogTitle>{{ t('dashboard.catalog.ConfigureTitle') }}</h2>
              <p
                id="catalog-desc"
                hlmDialogDescription
              >
                {{ t('dashboard.catalog.ConfigureSubtitle') }}
              </p>
            </hlm-dialog-header>
            <div #configHost></div>
          } @else {
            <hlm-dialog-header>
              <h2 hlmDialogTitle>{{ t('dashboard.catalog.Title') }}</h2>
              <p
                id="catalog-desc"
                hlmDialogDescription
              >
                {{ t('dashboard.catalog.Subtitle') }}
              </p>
            </hlm-dialog-header>

            <!-- Search — no own margin: the dialog content is a grid with a uniform 24px (gap-6)
                 rhythm between blocks; an extra my-4 here would make the search's gaps 40px and
                 break the even vertical spacing. -->
            <div class="relative">
              <ng-icon
                name="lucideSearch"
                class="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2 text-[length:--spacing(4)]"
              />
              <input
                type="search"
                class="w-full pl-9"
                [(ngModel)]="searchTerm"
                [placeholder]="t('dashboard.catalog.SearchPlaceholder')"
                hlmInput
              />
            </div>

            <!-- Category tabs -->
            <div
              [tab]="activeCategory()"
              hlmTabs
              (tabActivated)="activeCategory.set($any($event))"
            >
              <hlm-tabs-list class="mb-4 w-full">
                @for (tab of catalogTabs; track tab.value) {
                  <button [hlmTabsTrigger]="tab.value">
                    {{ t(tab.labelKey) }}
                  </button>
                }
              </hlm-tabs-list>

              <!-- Widget grid -->
              <div class="max-h-80 overflow-y-auto">
                @if (filteredWidgets().length === 0) {
                  <div
                    class="text-muted-foreground flex flex-col items-center gap-3 py-8 text-center"
                  >
                    <ng-icon
                      name="lucideLayoutGrid"
                      class="opacity-40"
                      [size]="'3.75rem'"
                    />
                    <p>{{ t('dashboard.catalog.NoWidgets') }}</p>
                  </div>
                } @else {
                  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    @for (widget of filteredWidgets(); track widget.id) {
                      <button
                        type="button"
                        class="group border-border hover:border-primary hover:bg-accent relative flex flex-col gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none"
                        (click)="selectWidget(widget)"
                      >
                        <div class="flex items-start gap-3">
                          <!-- Icon SVG served from a CDN via <img> (no @ng-icons import). If the CDN
                             is blocked (CSP) or offline, swap to a neutral inline fallback icon so
                             the card never shows a broken-image glyph. -->
                          <span
                            class="bg-muted flex size-11 shrink-0 items-center justify-center rounded-lg"
                          >
                            @if (iconFailed(widget.iconUrl)) {
                              <svg
                                aria-hidden="true"
                                class="text-muted-foreground size-5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="2"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                              >
                                <rect
                                  width="18"
                                  height="18"
                                  x="3"
                                  y="3"
                                  rx="2"
                                />
                                <circle
                                  cx="9"
                                  cy="9"
                                  r="2"
                                />
                                <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                              </svg>
                            } @else {
                              <img
                                alt=""
                                class="size-5"
                                [src]="widget.iconUrl"
                                (error)="onIconError(widget.iconUrl)"
                              />
                            }
                          </span>
                          <div class="min-w-0 flex-1">
                            <p class="text-foreground text-sm leading-tight font-semibold">
                              {{ t(widget.translation) }}
                            </p>
                            <p class="text-muted-foreground mt-0.5 text-xs">
                              {{ widget.span.defaultCols }} × {{ widget.span.defaultRows }}
                            </p>
                          </div>
                          <!-- Add affordance — reveals on hover/focus; the whole card is the click target. -->
                          <span
                            aria-hidden="true"
                            class="bg-primary text-primary-foreground flex size-7 shrink-0 items-center justify-center rounded-lg opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                          >
                            <!-- Inline SVG plus (geometrically centered, unlike a text '+' glyph). -->
                            <svg
                              class="size-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="2.5"
                              stroke-linecap="round"
                            >
                              <path d="M12 5v14M5 12h14" />
                            </svg>
                          </span>
                        </div>
                        @if (widget.description) {
                          <p class="text-muted-foreground text-xs leading-snug">
                            {{ t(widget.description) }}
                          </p>
                        }
                      </button>
                    }
                  </div>
                }
              </div>
            </div>
          }
        </hlm-dialog-content>
      </hlm-dialog>
    </ng-container>
  `,
})
export class WidgetCatalogDialogComponent {
  // ── DI ────────────────────────────────────────────────────────────────────────
  private readonly currentAccount = inject(CurrentAccountService);
  private readonly transloco = inject(TranslocoService);
  private readonly allWidgets = inject(AURORA_WIDGET, { optional: true }) ?? [];

  // ── Inputs ────────────────────────────────────────────────────────────────────

  /**
   * When set, the dialog opens directly into the configuration step for this ALREADY-PLACED
   * instance (design D4 "Reconfigure") instead of the widget list — `config` is the instance's
   * CURRENT stored value, preloaded into the editor. `null` (the default) is the normal
   * "add a widget" mode.
   */
  readonly reconfigureItem = input<{
    itemId: string;
    widget: AuroraWidgetDef;
    config: unknown;
  } | null>(null);

  // ── Outputs ───────────────────────────────────────────────────────────────────

  /** Emitted with the new layout item when the user selects (and, if needed, configures) a widget. */
  readonly widgetSelected = output<DashboardLayoutItem>();

  /**
   * Emitted instead of `widgetSelected` when `reconfigureItem` is set and the editor confirms:
   * replaces ONLY that instance's configuration — this dialog never touches geometry.
   */
  readonly reconfigured = output<{ itemId: string; config: unknown }>();

  /** Emitted when the dialog is dismissed without a (re)selection. */
  readonly closed = output<void>();

  // ── State ─────────────────────────────────────────────────────────────────────

  readonly searchTerm = signal('');
  readonly activeCategory = signal<CatalogFilter>(CATALOG_ALL);

  /** iconUrls whose CDN <img> failed to load (CSP/offline) — they render the inline fallback. */
  private readonly failedIcons = signal<ReadonlySet<string>>(new Set());

  /** Widget picked from the list in the ADD flow (not set in RECONFIGURE mode). */
  private readonly addSelection = signal<AuroraWidgetDef | null>(null);

  /** Anchor for the dynamically mounted editor — present only while the config step is shown. */
  private readonly configHost = viewChild('configHost', { read: ViewContainerRef });

  /** The currently mounted editor's `ComponentRef`, so it can be destroyed on the next change. */
  private editorRef: ComponentRef<unknown> | null = null;
  private editorSubscriptions: OutputRefSubscription[] = [];

  // ── Catalog tabs definition ───────────────────────────────────────────────────

  readonly catalogTabs = [
    { value: CATALOG_ALL, labelKey: 'dashboard.catalog.TabAll' },
    { value: WIDGET_CATEGORY.KPIS, labelKey: 'dashboard.catalog.TabKpis' },
    { value: WIDGET_CATEGORY.CHARTS, labelKey: 'dashboard.catalog.TabCharts' },
    { value: WIDGET_CATEGORY.TABLES, labelKey: 'dashboard.catalog.TabTables' },
    { value: WIDGET_CATEGORY.SYSTEM, labelKey: 'dashboard.catalog.TabSystem' },
  ] as const;

  // ── Computed ──────────────────────────────────────────────────────────────────

  /** Permission-filtered widgets for the current session. */
  private readonly visibleWidgets = computed(() =>
    filterWidgets(
      this.allWidgets as CatalogWidgetDef[],
      this.currentAccount.permissions(),
      this.currentAccount.permissionsLoaded(),
    ),
  );

  /** Widgets filtered by category tab and search term. */
  readonly filteredWidgets = computed(() => {
    const byCategory = filterByCategory(
      this.visibleWidgets() as CatalogWidgetDef[],
      this.activeCategory(),
    );
    // Match the term against the TRANSLATED title and description (what the user reads on the
    // card) plus the id, so searching "cuentas" finds "Cuentas activas" — not only the internal
    // namespaced id — and a term that only appears in the description still finds its widget.
    return filterBySearch(byCategory, this.searchTerm(), (w) =>
      [
        this.transloco.translate(w.translation),
        w.description ? this.transloco.translate(w.description) : '',
        w.id,
      ].join(' '),
    );
  });

  /**
   * The widget currently being configured, from EITHER flow: the reconfigure target (if the
   * `reconfigureItem` input is set — it always wins, since it is only ever set for that purpose)
   * or the widget the user just picked from the list in the ADD flow. `null` → the list is shown.
   */
  readonly configuringWidget = computed<AuroraWidgetDef | null>(
    () => this.reconfigureItem()?.widget ?? this.addSelection(),
  );

  /** Initial value handed to the editor's `config` input: the instance's stored value in the
   * RECONFIGURE flow, `null` (no configuration yet) in the ADD flow. */
  private readonly configuringInitialConfig = computed<unknown>(() => {
    const reconfigure = this.reconfigureItem();
    return reconfigure !== null ? reconfigure.config : null;
  });

  // ── Editor mounting (design D4) ─────────────────────────────────────────────────
  //
  // `NgComponentOutlet` cannot bind outputs, so the editor is mounted imperatively via
  // `ViewContainerRef.createComponent` whenever `configuringWidget` changes, and torn down
  // when the step closes (back to the list, or the whole dialog closes).

  constructor() {
    effect(() => {
      const widget = this.configuringWidget();
      const host = this.configHost();
      this.destroyEditor();
      if (widget?.config === undefined || host === undefined) {
        return;
      }
      void this.mountEditor(widget, host, this.configuringInitialConfig());
    });
  }

  private async mountEditor(
    widget: AuroraWidgetDef,
    host: ViewContainerRef,
    initialConfig: unknown,
  ): Promise<void> {
    const editorType = await widget.config!.editor();
    // The widget being configured may have changed (or the step may have closed) while the
    // dynamic import was in flight — a stale resolution must not mount over a newer state.
    if (this.configuringWidget() !== widget || this.configHost() !== host) {
      return;
    }
    host.clear();
    const ref = host.createComponent(editorType);
    ref.setInput('config', initialConfig);
    if (isConfigEditorInstance(ref.instance)) {
      this.editorSubscriptions.push(
        ref.instance.confirmed.subscribe((config) => this.onEditorConfirmed(widget, config)),
        ref.instance.cancelled.subscribe(() => this.onEditorCancelled()),
      );
    }
    this.editorRef = ref;
  }

  private destroyEditor(): void {
    for (const subscription of this.editorSubscriptions) {
      subscription.unsubscribe();
    }
    this.editorSubscriptions = [];
    this.editorRef?.destroy();
    this.editorRef = null;
  }

  private onEditorConfirmed(widget: AuroraWidgetDef, config: unknown): void {
    const reconfigure = this.reconfigureItem();
    if (reconfigure !== null) {
      this.reconfigured.emit({ itemId: reconfigure.itemId, config });
      return;
    }
    this.emitSelection(widget, config);
    this.addSelection.set(null);
  }

  private onEditorCancelled(): void {
    if (this.reconfigureItem() !== null) {
      // No list to return to in RECONFIGURE mode — cancelling closes the dialog.
      this.closed.emit();
      return;
    }
    this.addSelection.set(null);
  }

  // ── Interactions ──────────────────────────────────────────────────────────────

  /**
   * Selecting a widget WITHOUT a config contract adds it immediately (current behavior,
   * `config: null`). One WITH a contract switches the dialog to the configuration step instead
   * — `onEditorConfirmed` emits the item once the editor confirms.
   */
  selectWidget(widget: CatalogWidgetDef): void {
    if (widget.config === undefined) {
      this.emitSelection(widget, null);
      return;
    }
    this.addSelection.set(widget);
  }

  private emitSelection(widget: CatalogWidgetDef, config: unknown): void {
    const item: DashboardLayoutItem = {
      id: '',
      layoutId: '',
      widgetId: widget.id,
      x: 0,
      y: 0,
      cols: widget.span.defaultCols,
      rows: widget.span.defaultRows,
      config,
    };
    this.widgetSelected.emit(item);
  }

  /** True once the widget's CDN icon failed to load — the card shows the inline fallback instead. */
  iconFailed(iconUrl: string): boolean {
    return this.failedIcons().has(iconUrl);
  }

  /** Records a CDN icon load failure (CSP/offline) so the card swaps to the inline fallback icon. */
  onIconError(iconUrl: string): void {
    this.failedIcons.update((failed) => new Set(failed).add(iconUrl));
  }
}

export const WidgetCatalogDialogImports = [WidgetCatalogDialogComponent] as const;
