import { Component, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CurrentAccountService, DASHBOARD_WIDGET, filterWidgets } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLayoutGrid, lucideSearch, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { AuDashboardTileImports } from '../../../../../../@aurora/modules/dashboard/components';
import type { DashboardLayoutItem } from '../layout';
import type { CatalogWidgetDef, WidgetCategory } from './widget-catalog.helpers';
import { filterByCategory, filterBySearch, WIDGET_CATEGORY } from './widget-catalog.helpers';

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
    HlmButtonImports,
    HlmDialogImports,
    HlmInputImports,
    HlmTabsImports,
    AuDashboardTileImports,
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
          aria-describedby="catalog-desc"
          class="sm:max-w-2xl"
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

          <!-- Search -->
          <div class="relative my-4">
            <ng-icon
              name="lucideSearch"
              class="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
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
                <button
                  [value]="tab.value"
                  hlmTabsTrigger
                >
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
                    class="size-10 opacity-40"
                  />
                  <p>{{ t('dashboard.catalog.NoWidgets') }}</p>
                </div>
              } @else {
                <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  @for (widget of filteredWidgets(); track widget.id) {
                    <button
                      type="button"
                      class="border-border hover:border-primary hover:bg-accent flex flex-col items-start gap-2 rounded-lg border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none"
                      (click)="selectWidget(widget)"
                    >
                      <ng-icon
                        class="text-primary size-6"
                        [name]="widget.icon"
                      />
                      <span class="text-sm leading-tight font-medium">
                        {{ t(widget.translation) }}
                      </span>
                      <span class="text-muted-foreground text-xs">
                        {{ widget.span.defaultCols }} × {{ widget.span.defaultRows }}
                      </span>
                    </button>
                  }
                </div>
              }
            </div>
          </div>

          <hlm-dialog-footer class="mt-4">
            <button
              hlmBtn
              variant="outline"
              (click)="closed.emit()"
            >
              {{ t('dashboard.catalog.Cancel') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </ng-container>
  `,
})
export class WidgetCatalogDialogComponent {
  // ── DI ────────────────────────────────────────────────────────────────────────
  private readonly currentAccount = inject(CurrentAccountService);
  private readonly allWidgets = inject(DASHBOARD_WIDGET, { optional: true }) ?? [];

  // ── Outputs ───────────────────────────────────────────────────────────────────

  /** Emitted with the new layout item when the user selects a widget. */
  readonly widgetSelected = output<DashboardLayoutItem>();

  /** Emitted when the dialog is dismissed without selection. */
  readonly closed = output<void>();

  // ── State ─────────────────────────────────────────────────────────────────────

  readonly searchTerm = signal('');
  readonly activeCategory = signal<WidgetCategory>(WIDGET_CATEGORY.ALL);

  // ── Catalog tabs definition ───────────────────────────────────────────────────

  readonly catalogTabs = [
    { value: WIDGET_CATEGORY.ALL, labelKey: 'dashboard.catalog.TabAll' },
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
    return filterBySearch(byCategory, this.searchTerm());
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
}

export const WidgetCatalogDialogImports = [WidgetCatalogDialogComponent] as const;
