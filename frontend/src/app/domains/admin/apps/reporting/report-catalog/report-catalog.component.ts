import {
  Component,
  computed,
  effect,
  inject,
  Injector,
  runInInjectionContext,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import type { ReportDefinition } from '@aurora';
import { FAVORITES_COLOR, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideChartBar,
  lucideChevronLeft,
  lucideChevronRight,
  lucideSearch,
  lucideX,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { catchError, of } from 'rxjs';
import { ReportViewerComponent } from '../report-viewer';
import { makeExecuteReportFn } from './data-access/execute-report.fetcher';
import { queryReportCatalog } from './data-access/report-catalog.fetcher';
import { toggleReportFavorite } from './data-access/toggle-favorite.fetcher';
import { ReportCatalogItemComponent } from './report-catalog-item.component';
import { categoryColorFromReport, filterReports } from './report-catalog-logic';

/**
 * Catalog master-detail layout (T14).
 *
 * Left panel (376px, collapsible to 54px rail): report list grouped by
 * category + Favorites section + search.
 * Right panel: `<app-report-viewer>`.
 *
 * Phase 3 (this file): `allReports` is sourced from the GraphQL catalog query
 * (`reportingGetReportingCatalogReport`). The Observable is converted to a
 * signal via `toSignal` — initialValue=[] so the list renders empty while
 * loading, error state is caught and shown as a message below the search bar.
 *
 * Phase 3 wiring (done here):
 *   - `selectReport` calls `makeExecuteReportFn(report)` inside
 *     `runInInjectionContext` (inject(Apollo) requires an injection context;
 *     template click handlers run outside it). The resulting `ExecuteReportFn`
 *     is forwarded to the viewer via `setExecuteFn`, replacing the null/mock path.
 *
 * Favorites: purely client-side (Set<id>). The backend does not expose a
 * favorites flag on the catalog yet — this is a known follow-up (see below).
 *
 * FOLLOW-UP: Backend favorites flag not yet available.
 *   Currently favorites are tracked client-side only (lost on navigation).
 *   Once the backend exposes a `isFavorite` field on ReportingReport, wire it
 *   in `mapGqlCatalogToReportDefinitions` and initialise the favorites Set from
 *   the mapped data.
 *
 * Collapse animation (D6, Task 7):
 *   The master+detail wrapper uses CSS grid; `grid-template-columns` transitions
 *   between `376px 1fr` (expanded) and `54px 1fr` (collapsed). This avoids
 *   animating `width` on the flex item, which blocks reflow (handoff §2.4 gotcha).
 *   `overflow: hidden` on the aside clips content during the transition.
 *
 * HoverCard (D8, Task 8.1):
 *   `hlmHoverCardTrigger` is on the icon element only inside ReportCatalogItemComponent,
 *   which owns the `hlmHoverCard` wrapper. This fixes NG0201 (BUG-1): the old
 *   root-level ng-template approach used the declaration-site injector (component root),
 *   so the trigger couldn't resolve the per-item BrnHoverCardContentService.
 *
 * Full-height left column (D8, Task 8.2):
 *   The aside uses `h-full` and the list container `overflow-y: auto` so the
 *   sidebar always fills the available height regardless of content length.
 *   The admin layout wrapper div carries `min-h-0` (BUG-2 fix) so `flex-1`
 *   resolves to a bounded height, allowing child `h-full` to propagate correctly.
 */
@Component({
  selector: 'app-report-catalog',
  // The routed component host is display:block by default → it only takes content
  // height, so the inner `h-full` chain collapses. Make the host a flex child that
  // fills the layout's full-height content wrapper.
  host: { class: 'flex flex-col min-h-0 flex-1' },
  imports: [
    FormsModule,
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    ReportViewerComponent,
    ReportCatalogItemComponent,
  ],
  providers: [
    provideTranslocoScope('reporting'),
    provideIcons({
      lucideSearch,
      lucideX,
      lucideChartBar,
      lucideChevronLeft,
      lucideChevronRight,
    }),
  ],
  styles: `
    .catalog-explorer {
      display: flex;
      gap: 18px;
      min-height: 0;
      flex: 1;
    }
    .catalog-aside {
      flex: none;
      width: 376px;
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
      transition: width 260ms cubic-bezier(0.4, 0, 0.2, 1);
    }
    .catalog-aside.collapsed {
      width: 54px;
    }
  `,
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      <!--
        Page header uses the SAME code as the listing pages (e.g. iam/role):
        container padding = listContainerClass('standalone') horizontal+top
        (px-4 pt-2 sm:px-6) and the identical "mb-2 flex items-center
        justify-between" header block, so the title sits in the exact same
        position as every listing. The content below keeps the full-height
        master-detail layout.
      -->
      <div class="flex h-full flex-col overflow-hidden px-4 pt-2 sm:px-6">
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideChartBar"
              class="text-[1em]"
            />
            {{ t('reporting.Title') }}
          </h1>
        </div>

        <!-- ── Master-detail: two independent boxes with gap ─────────────── -->
        <div class="min-h-0 flex-1 overflow-hidden pb-6">
          <div class="catalog-explorer h-full">
            <!-- ── Left panel (catalog) — its OWN box ─────────────────────── -->
            <aside
              class="catalog-aside border-border bg-muted/40 rounded-xl border"
              [attr.aria-label]="t('reporting.CatalogTitle')"
              [class.collapsed]="collapsed()"
            >
              @if (collapsed()) {
                <!-- Rail mode -->
                <div class="flex flex-col items-center gap-3 px-1 py-4">
                  <button
                    [attr.aria-label]="t('reporting.ExpandLabel')"
                    hlmBtn
                    variant="ghost"
                    size="icon"
                    (click)="collapsed.set(false)"
                  >
                    <ng-icon
                      name="lucideChevronRight"
                      class="size-4"
                    />
                  </button>
                  <span
                    aria-hidden="true"
                    class="text-muted-foreground text-[11px] font-semibold"
                    style="writing-mode: vertical-rl; letter-spacing: 0.1em"
                  >
                    {{ t('reporting.CatalogRailLabel', { count: totalCount() }) }}
                  </span>
                </div>
              } @else {
                <!-- Full panel — single header row: title · count · collapse (reference §2.1) -->
                <div class="flex items-center gap-2 px-3.5 pt-3">
                  <h2 class="min-w-0 flex-1 truncate text-[15px] font-[650]">
                    {{ t('reporting.CatalogTitle') }}
                  </h2>
                  <span class="text-muted-foreground text-xs tabular-nums">
                    {{ totalCount() }}
                  </span>
                  <button
                    class="size-7"
                    [attr.aria-label]="t('reporting.CollapseLabel')"
                    hlmBtn
                    variant="ghost"
                    size="icon"
                    (click)="collapsed.set(true)"
                  >
                    <ng-icon
                      name="lucideChevronLeft"
                      class="size-4"
                    />
                  </button>
                </div>

                <!-- Search — divider below separates the header zone from the list.
                     Icon/clear are positioned relative to the input itself (inner
                     relative wrapper), so they stay vertically centered. The native
                     webkit search cancel button is hidden in favour of a styled one. -->
                <div class="border-b px-3.5 pt-2.5 pb-3">
                  <div class="relative">
                    <ng-icon
                      name="lucideSearch"
                      aria-hidden="true"
                      class="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
                    />
                    <input
                      type="search"
                      class="bg-background border-border h-9 w-full rounded-lg border pl-8 text-sm [&::-webkit-search-cancel-button]:hidden"
                      [attr.aria-label]="t('reporting.SearchPlaceholder')"
                      [class.pr-8]="query()"
                      [ngModel]="query()"
                      [placeholder]="t('reporting.SearchPlaceholder')"
                      (ngModelChange)="query.set($event)"
                    />
                    @if (query()) {
                      <button
                        class="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:outline-none"
                        [attr.aria-label]="t('reporting.ClearSearch')"
                        (click)="query.set('')"
                      >
                        <ng-icon
                          name="lucideX"
                          aria-hidden="true"
                          class="size-4"
                        />
                      </button>
                    }
                  </div>
                </div>

                <!-- List — flex-1 + overflow-y-auto ensures full-height scroll (D8/8.2) -->
                <div
                  role="list"
                  class="min-h-0 flex-1 overflow-y-auto p-2"
                >
                  @if (catalogError()) {
                    <p class="text-destructive px-3 py-6 text-center text-sm">
                      {{ t('reporting.CatalogLoadError') }}
                    </p>
                  } @else if (catalogEmpty()) {
                    <p class="text-muted-foreground px-3 py-6 text-center text-sm">
                      {{ t('reporting.CatalogEmpty') }}
                    </p>
                  } @else if (noResults()) {
                    <p class="text-muted-foreground px-3 py-6 text-center text-sm">
                      {{ t('reporting.NoSearchResults', { query: query() }) }}
                    </p>
                  } @else {
                    <!-- Favorites section -->
                    @if (favoriteReports().length > 0) {
                      <div
                        role="group"
                        class="mb-1"
                        [attr.aria-label]="t('reporting.Favorites')"
                      >
                        <div class="mb-1.5 flex items-center gap-2 px-2.5 pt-2.5 pb-0.5">
                          <span
                            aria-hidden="true"
                            class="inline-block size-[7px] rounded-[2px]"
                            [style.background-color]="favColor"
                          ></span>
                          <span class="text-[11px] font-semibold tracking-[0.05em] uppercase">
                            {{ t('reporting.Favorites') }}
                          </span>
                          <span
                            class="text-muted-foreground/70 text-[11px] font-semibold tabular-nums"
                          >
                            {{ favoriteReports().length }}
                          </span>
                        </div>
                        @for (report of favoriteReports(); track report.id) {
                          <app-report-catalog-item
                            [report]="report"
                            [selected]="selectedReport()?.id === report.id"
                            [favorite]="isFavorite(report)"
                            (select)="selectReport(report)"
                            (toggleFavorite)="toggleFavorite($event, report)"
                          />
                        }
                      </div>
                    }

                    <!-- Category groups -->
                    @for (group of groupedReports(); track group.categoryName) {
                      <div
                        role="group"
                        class="mb-1"
                        [attr.aria-label]="group.categoryName"
                      >
                        <div class="mb-1.5 flex items-center gap-2 px-2.5 pt-2.5 pb-0.5">
                          <span
                            aria-hidden="true"
                            class="inline-block size-[7px] rounded-[2px]"
                            [style.background-color]="group.categoryColor"
                          ></span>
                          <span class="text-[11px] font-semibold tracking-[0.05em] uppercase">
                            {{ group.categoryName }}
                          </span>
                          <span
                            class="text-muted-foreground/70 text-[11px] font-semibold tabular-nums"
                          >
                            {{ group.reports.length }}
                          </span>
                        </div>
                        @for (report of group.reports; track report.id) {
                          <app-report-catalog-item
                            [report]="report"
                            [selected]="selectedReport()?.id === report.id"
                            [favorite]="isFavorite(report)"
                            (select)="selectReport(report)"
                            (toggleFavorite)="toggleFavorite($event, report)"
                          />
                        }
                      </div>
                    }
                  }
                </div>
              }
            </aside>

            <!-- ── Right panel (viewer) — borderless: header/filters float on the page
                 background; only the data table carries its own frame (reference design) -->
            <main class="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto pt-1 pl-2">
              <app-report-viewer
                #viewer
                [report]="selectedReport()"
              />
            </main>
          </div>
        </div>
      </div>
    </ng-container>
  `,
})
export class ReportCatalogComponent {
  // ── State ─────────────────────────────────────────────────────────────────

  protected readonly collapsed = signal(false);

  /**
   * Search query as a signal (Task 5 fix — D7).
   *
   * The previous `protected query = ''` was a plain class property; `filteredReports`
   * is a `computed()` that depends on `query`, but Angular's computed only re-runs
   * when a tracked *signal* changes. A plain property change is invisible to the
   * reactive graph, so the filter never fired. Converted to `signal('')`.
   */
  protected readonly query = signal('');

  // Section breadcrumb (top bar) — same pattern as other admin sections (e.g. iam/role).
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Reporting' }]);
  private readonly favorites = signal<Set<string>>(new Set());
  protected readonly selectedReport = signal<ReportDefinition | null>(null);

  // ── Catalog link target (Task 5, T-199, design D9) ──────────────────────────

  /**
   * `ActivatedRoute` for the `?reportId=` catalog link target (Task 5, design D9):
   * a report widget's "View in reporting" link carries only the report id, and
   * this screen resolves it against the loaded catalog on first load.
   */
  private readonly route = inject(ActivatedRoute);

  /**
   * Guards the `?reportId=` preselection so it applies exactly once, on the
   * catalog's first non-empty load, and never fights a later user selection
   * (clicking a different card, or clearing it).
   */
  private hasAppliedInitialReportId = false;

  // ── Viewer ref ────────────────────────────────────────────────────────────

  /**
   * Reference to the embedded `<app-report-viewer #viewer>`.
   * Used to call `setExecuteFn` after a report is selected so the viewer
   * uses the real Apollo execute function instead of the Phase-2 null path.
   */
  private readonly viewer = viewChild.required<ReportViewerComponent>('viewer');

  // ── Injection context capture ─────────────────────────────────────────────

  /**
   * Captured at construction time so `makeExecuteReportFn` (which calls
   * `inject(Apollo)`) can be invoked from a template click handler via
   * `runInInjectionContext`, which runs outside Angular's synchronous DI frame.
   */
  private readonly injector = inject(Injector);

  // ── Brand constants ───────────────────────────────────────────────────────

  protected readonly favColor = FAVORITES_COLOR;

  // ── Data (Phase 3: GraphQL catalog query) ────────────────────────────────

  /**
   * Error signal set to true when the catalog query fails.
   * `queryReportCatalog()` is called here (field initializer = injection context),
   * so `inject(Apollo)` resolves correctly.
   */
  protected readonly catalogError = signal(false);

  /**
   * Observable→signal conversion. `initialValue: []` means the list renders
   * empty while the query is in flight (no spinner needed for the initial load).
   * `catchError` prevents the signal from entering an error state that would
   * propagate to the template as an uncaught exception.
   */
  private readonly allReports = toSignal(
    queryReportCatalog().pipe(
      catchError(() => {
        this.catalogError.set(true);
        return of([] as ReportDefinition[]);
      }),
    ),
    { initialValue: [] as ReportDefinition[] },
  );

  protected readonly totalCount = computed(() => this.allReports().length);

  /**
   * Whether the catalog has loaded with no error, no active search, and zero reports.
   * Distinct from `noResults` (which is search-with-no-matches).
   */
  protected readonly catalogEmpty = computed(
    () =>
      !this.catalogError() && this.query().trim().length === 0 && this.allReports().length === 0,
  );

  // ── Filtered (search) ────────────────────────────────────────────────────

  /**
   * Reactive filter using the `query` signal (Task 5 fix).
   * Delegates to the pure `filterReports` helper which matches on report.name
   * and report.category.name.
   */
  private readonly filteredReports = computed(() => filterReports(this.allReports(), this.query()));

  protected readonly noResults = computed(
    () => this.query().trim().length > 0 && this.filteredReports().length === 0,
  );

  // ── Favorites ─────────────────────────────────────────────────────────────

  /**
   * Favorites set is initialised from the backend catalog data (reports where
   * `isFavorite === true` as mapped by `mapGqlCatalogToReportDefinitions`).
   *
   * An `effect` keeps the Set in sync whenever `allReports` changes (e.g. on
   * re-fetch), but only seeds it on the FIRST non-empty load to avoid
   * overwriting optimistic client-side toggles that happened before the
   * next server round-trip.
   */
  private seededFromBackend = false;

  constructor() {
    effect(() => {
      const reports = this.allReports();
      if (reports.length === 0 || this.seededFromBackend) return;

      const initialFavorites = new Set(reports.filter((r) => r.isFavorite).map((r) => r.id));
      this.favorites.set(initialFavorites);
      this.seededFromBackend = true;
    });

    // Task 5.2 (T-199, design D9): preselect the report named by `?reportId=` once the
    // catalog has loaded, through the exact same path as a card click (`selectReport`),
    // so the viewer is wired and executed identically either way. Runs at most once —
    // flips the guard even on a miss, so it never re-applies after the user has made
    // their own selection.
    effect(() => {
      if (this.hasAppliedInitialReportId) return;
      const reports = this.allReports();
      if (reports.length === 0) return;

      this.hasAppliedInitialReportId = true;
      const reportId = this.route.snapshot.queryParamMap.get('reportId');
      if (!reportId) return;

      const match = reports.find((r) => r.id === reportId);
      if (match) this.selectReport(match);
    });
  }

  protected readonly favoriteReports = computed(() =>
    this.filteredReports().filter((r) => this.favorites().has(r.id)),
  );

  // ── Grouped by category ───────────────────────────────────────────────────

  /**
   * Groups filtered reports by category.name (stable key after the FK migration).
   * Each group carries the resolved color so the template reads it once per group.
   */
  protected readonly groupedReports = computed(() => {
    const groups = new Map<string, ReportDefinition[]>();
    for (const r of this.filteredReports()) {
      const key = r.category?.name ?? 'Sin categoría';
      const group = groups.get(key) ?? [];
      group.push(r);
      groups.set(key, group);
    }
    return Array.from(groups.entries()).map(([categoryName, reports]) => ({
      categoryName,
      // Resolve color once per group from the first report's category (all share the same category).
      categoryColor: categoryColorFromReport(reports[0]),
      reports,
    }));
  });

  // ── Helpers ───────────────────────────────────────────────────────────────

  protected isFavorite(r: ReportDefinition): boolean {
    return this.favorites().has(r.id);
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  protected selectReport(report: ReportDefinition): void {
    this.selectedReport.set(report);

    // Wire the real Apollo execute function into the viewer.
    //
    // `makeExecuteReportFn` calls `inject(Apollo)` internally; template click
    // handlers run outside Angular's synchronous injection context, so we
    // re-enter it via `runInInjectionContext` using the component's injector
    // captured at construction time.
    const executeFn = runInInjectionContext(this.injector, () => makeExecuteReportFn(report));
    this.viewer().setExecuteFn(executeFn);
  }

  protected toggleFavorite(event: MouseEvent, report: ReportDefinition): void {
    event.stopPropagation();

    // Optimistic update: apply the toggle immediately so the UI responds instantly.
    const previousFavorites = new Set(this.favorites());
    const optimisticFavorites = new Set(previousFavorites);
    if (optimisticFavorites.has(report.id)) {
      optimisticFavorites.delete(report.id);
    } else {
      optimisticFavorites.add(report.id);
    }
    this.favorites.set(optimisticFavorites);

    // Persist to backend. `toggleReportFavorite` calls `inject(Apollo)` internally;
    // template click handlers run outside the synchronous injection context, so we
    // re-enter it via `runInInjectionContext` using the component's injector.
    runInInjectionContext(this.injector, () =>
      toggleReportFavorite(report.id).subscribe({
        error: () => {
          // Revert optimistic update if the mutation fails.
          this.favorites.set(previousFavorites);
        },
      }),
    );
  }
}
