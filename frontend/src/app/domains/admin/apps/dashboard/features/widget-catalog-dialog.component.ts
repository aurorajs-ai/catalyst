import { Component, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AURORA_WIDGET, CurrentAccountService, filterWidgets } from '@aurora';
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

// ── Component ──────────────────────────────────────────────────────────────────

/**
 * Widget catalog dialog (task 6.4).
 *
 * Lists all permission-visible widgets in a modal with:
 *   - A search input for filtering by widget id / name.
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

  // ── Outputs ───────────────────────────────────────────────────────────────────

  /** Emitted with the new layout item when the user selects a widget. */
  readonly widgetSelected = output<DashboardLayoutItem>();

  /** Emitted when the dialog is dismissed without selection. */
  readonly closed = output<void>();

  // ── State ─────────────────────────────────────────────────────────────────────

  readonly searchTerm = signal('');
  readonly activeCategory = signal<CatalogFilter>(CATALOG_ALL);

  /** iconUrls whose CDN <img> failed to load (CSP/offline) — they render the inline fallback. */
  private readonly failedIcons = signal<ReadonlySet<string>>(new Set());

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
    // Match the term against the TRANSLATED title (what the user sees on the card) plus the id,
    // so searching "cuentas" finds "Cuentas activas" — not only the internal namespaced id.
    return filterBySearch(
      byCategory,
      this.searchTerm(),
      (w) => `${this.transloco.translate(w.translation)} ${w.id}`,
    );
  });

  // ── Interactions ──────────────────────────────────────────────────────────────

  selectWidget(widget: CatalogWidgetDef): void {
    const item: DashboardLayoutItem = {
      id: '',
      layoutId: '',
      widgetId: widget.id,
      x: 0,
      y: 0,
      cols: widget.span.defaultCols,
      rows: widget.span.defaultRows,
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
