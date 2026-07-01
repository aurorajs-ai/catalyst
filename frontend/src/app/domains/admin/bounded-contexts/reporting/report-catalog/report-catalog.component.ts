import { NgTemplateOutlet } from '@angular/common';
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
import type { ReportDefinition } from '@aurora';
import { CATEGORY_COLORS, FAVORITES_COLOR, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBarChart2,
  lucideChartBar,
  lucideChevronLeft,
  lucideChevronRight,
  lucideClock,
  lucideSearch,
  lucideStar,
  lucideTableProperties,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmHoverCardImports } from '@spartan-ng/helm/hover-card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { catchError, of } from 'rxjs';
import { ReportViewerComponent } from '../report-viewer/report-viewer.component';
import { makeExecuteReportFn } from './data-access/execute-report.fetcher';
import { queryReportCatalog } from './data-access/report-catalog.fetcher';
import { toggleReportFavorite } from './data-access/toggle-favorite.fetcher';

const numFmt = new Intl.NumberFormat('es-ES');

/**
 * Catalog master-detail layout (T14).
 *
 * Left panel (376px, collapsible to 54px rail): report list grouped by
 * category + Favorites section + search.
 * Right panel: `<app-report-viewer>`.
 *
 * Design gotcha (D8): collapse uses min-width/max-width, NOT width alone.
 * No `transition` on width — blocks reflow and theme-variable transitions.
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
 */
@Component({
  selector: 'app-report-catalog',
  imports: [
    NgTemplateOutlet,
    FormsModule,
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmInputImports,
    HlmHoverCardImports,
    ReportViewerComponent,
  ],
  providers: [
    provideTranslocoScope('reporting'),
    provideIcons({
      lucideSearch,
      lucideStar,
      lucideBarChart2,
      lucideChartBar,
      lucideTableProperties,
      lucideClock,
      lucideChevronLeft,
      lucideChevronRight,
    }),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      <div class="flex h-full flex-col overflow-hidden">
        <!-- ── Section header (breadcrumb set via the useBreadcrumbs field) ── -->
        <!-- Padding/placement mirrors listContainerClass('standalone') so the title
             lines up with the other sections (e.g. iam/role): px-4 pt-2 sm:px-6, no border. -->
        <div class="px-4 pt-2 pb-3 sm:px-6">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideChartBar"
              class="text-[1em]"
            />
            {{ t('reporting.Title') }}
          </h1>
        </div>

        <!-- ── Master-detail ──────────────────────────────────────────── -->
        <!-- Horizontal + bottom margins mirror listContainerClass('standalone')
             (px-4 sm:px-6 pb-6) so the content lines up with the list screens.
             The inner card (rounded border) matches the list's contained look. -->
        <div class="flex min-h-0 flex-1 overflow-hidden px-4 pb-6 sm:px-6">
          <div class="border-border flex min-h-0 flex-1 overflow-hidden rounded-md border">
            <!-- ── Left panel (catalog) ──────────────────────────────────── -->
            <aside
              class="bg-muted border-border flex flex-col border-r"
              [style.min-width]="collapsed() ? '54px' : '376px'"
              [style.max-width]="collapsed() ? '54px' : '376px'"
              [attr.aria-label]="t('reporting.CatalogTitle')"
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
                <!-- Full panel -->
                <div class="flex items-center justify-between border-b p-4 pb-3">
                  <div>
                    <h2 class="text-[19px] leading-tight font-[680]">
                      {{ t('reporting.CatalogTitle') }}
                    </h2>
                    <p class="text-muted-foreground mt-0.5 text-[13px]">
                      {{ t('reporting.CatalogSubtitle', { count: totalCount() }) }}
                    </p>
                  </div>
                  <button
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

                <!-- Search -->
                <div class="relative px-4 py-2">
                  <ng-icon
                    name="lucideSearch"
                    aria-hidden="true"
                    class="text-muted-foreground absolute top-1/2 left-6.5 size-4 -translate-y-1/2"
                  />
                  <input
                    type="search"
                    class="h-9 w-full pl-8 text-sm"
                    [attr.aria-label]="t('reporting.SearchPlaceholder')"
                    [(ngModel)]="query"
                    [placeholder]="t('reporting.SearchPlaceholder')"
                    hlmInput
                  />
                </div>

                <!-- List -->
                <div
                  role="list"
                  class="flex-1 overflow-y-auto p-2"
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
                      {{ t('reporting.NoSearchResults', { query: query }) }}
                    </p>
                  } @else {
                    <!-- Favorites section -->
                    @if (favoriteReports().length > 0) {
                      <div
                        role="group"
                        class="mb-1"
                        [attr.aria-label]="t('reporting.Favorites')"
                      >
                        <div class="mb-1 flex items-center gap-2 px-3 py-1">
                          <span
                            aria-hidden="true"
                            class="inline-block size-[7px] rounded-[2px]"
                            [style.background-color]="favColor"
                          ></span>
                          <span class="text-[11px] font-semibold tracking-[0.05em] uppercase">
                            {{ t('reporting.Favorites') }} · {{ favoriteReports().length }}
                          </span>
                        </div>
                        @for (report of favoriteReports(); track report.id) {
                          <div
                            role="listitem"
                            class="relative mb-0.5"
                            hlmHoverCard
                          >
                            <!--
                          a11y fix #3: card button and star button are siblings, NOT nested.
                          The wrapper div uses flex so they appear side-by-side.
                        -->
                            <div class="flex items-stretch">
                              <button
                                class="focus-visible:ring-ring min-w-0 flex-1 rounded-[10px] border border-transparent p-2.5 text-left focus-visible:ring-2 focus-visible:outline-none"
                                [style.box-shadow]="
                                  selectedReport()?.id === report.id
                                    ? 'inset 3px 0 0 ' + categoryColor(report.category)
                                    : ''
                                "
                                [attr.aria-current]="
                                  selectedReport()?.id === report.id ? 'true' : null
                                "
                                [attr.aria-label]="t('reporting.OpenReport', { name: report.name })"
                                [showDelay]="320"
                                [hideDelay]="160"
                                [class.border-border]="selectedReport()?.id === report.id"
                                [class.bg-secondary]="selectedReport()?.id === report.id"
                                hlmHoverCardTrigger
                                (click)="selectReport(report)"
                              >
                                <ng-container
                                  *ngTemplateOutlet="
                                    cardContent;
                                    context: { $implicit: report, t: t }
                                  "
                                />
                              </button>
                              <!-- Star button: sibling of card button, not a child -->
                              <button
                                class="hover:bg-secondary focus-visible:ring-ring shrink-0 self-center rounded-sm p-1.5 focus-visible:ring-2 focus-visible:outline-none"
                                [attr.aria-label]="
                                  isFavorite(report)
                                    ? t('reporting.ToggleFavoriteRemove')
                                    : t('reporting.ToggleFavoriteAdd')
                                "
                                [attr.aria-pressed]="isFavorite(report)"
                                (click)="toggleFavorite($event, report)"
                              >
                                <ng-icon
                                  name="lucideStar"
                                  class="size-[15px]"
                                  [style.color]="isFavorite(report) ? favColor : ''"
                                  [class.text-muted-foreground]="!isFavorite(report)"
                                />
                              </button>
                            </div>
                            <ng-template hlmHoverCardPortal>
                              <div
                                class="bg-popover border-border w-[296px] rounded-xl border p-4"
                                hlmHoverCardContent
                                style="box-shadow: 0 16px 44px rgba(0,0,0,.28)"
                              >
                                <ng-container
                                  *ngTemplateOutlet="
                                    hoverContent;
                                    context: { $implicit: report, t: t }
                                  "
                                />
                              </div>
                            </ng-template>
                          </div>
                        }
                      </div>
                    }

                    <!-- Category groups -->
                    @for (group of groupedReports(); track group.category) {
                      <div
                        role="group"
                        class="mb-1"
                        [attr.aria-label]="group.category"
                      >
                        <div class="mb-1 flex items-center gap-2 px-3 py-1">
                          <span
                            aria-hidden="true"
                            class="inline-block size-[7px] rounded-[2px]"
                            [style.background-color]="categoryColor(group.category)"
                          ></span>
                          <span class="text-[11px] font-semibold tracking-[0.05em] uppercase">
                            {{ group.category }} · {{ group.reports.length }}
                          </span>
                        </div>
                        @for (report of group.reports; track report.id) {
                          <div
                            role="listitem"
                            class="relative mb-0.5"
                            hlmHoverCard
                          >
                            <div class="flex items-stretch">
                              <button
                                class="focus-visible:ring-ring min-w-0 flex-1 rounded-[10px] border border-transparent p-2.5 text-left focus-visible:ring-2 focus-visible:outline-none"
                                [style.box-shadow]="
                                  selectedReport()?.id === report.id
                                    ? 'inset 3px 0 0 ' + categoryColor(report.category)
                                    : ''
                                "
                                [attr.aria-current]="
                                  selectedReport()?.id === report.id ? 'true' : null
                                "
                                [attr.aria-label]="t('reporting.OpenReport', { name: report.name })"
                                [showDelay]="320"
                                [hideDelay]="160"
                                [class.border-border]="selectedReport()?.id === report.id"
                                [class.bg-secondary]="selectedReport()?.id === report.id"
                                hlmHoverCardTrigger
                                (click)="selectReport(report)"
                              >
                                <ng-container
                                  *ngTemplateOutlet="
                                    cardContent;
                                    context: { $implicit: report, t: t }
                                  "
                                />
                              </button>
                              <!-- Star button: sibling of card button, not a child -->
                              <button
                                class="hover:bg-secondary focus-visible:ring-ring shrink-0 self-center rounded-sm p-1.5 focus-visible:ring-2 focus-visible:outline-none"
                                [attr.aria-label]="
                                  isFavorite(report)
                                    ? t('reporting.ToggleFavoriteRemove')
                                    : t('reporting.ToggleFavoriteAdd')
                                "
                                [attr.aria-pressed]="isFavorite(report)"
                                (click)="toggleFavorite($event, report)"
                              >
                                <ng-icon
                                  name="lucideStar"
                                  class="size-[15px]"
                                  [style.color]="isFavorite(report) ? favColor : ''"
                                  [class.text-muted-foreground]="!isFavorite(report)"
                                />
                              </button>
                            </div>
                            <ng-template hlmHoverCardPortal>
                              <div
                                class="bg-popover border-border w-[296px] rounded-xl border p-4"
                                hlmHoverCardContent
                                style="box-shadow: 0 16px 44px rgba(0,0,0,.28)"
                              >
                                <ng-container
                                  *ngTemplateOutlet="
                                    hoverContent;
                                    context: { $implicit: report, t: t }
                                  "
                                />
                              </div>
                            </ng-template>
                          </div>
                        }
                      </div>
                    }
                  }
                </div>
              }
            </aside>

            <!-- ── Right panel (viewer) ─────────────────────────────────── -->
            <main class="flex min-w-0 flex-1 flex-col overflow-auto p-6">
              <app-report-viewer
                #viewer
                [report]="selectedReport()"
              />
            </main>
          </div>
        </div>
      </div>

      <!-- ── Shared card content template ────────────────────────────── -->
      <!--
        The translate fn (t) is threaded via context because ng-template lives outside the
        transloco structural directive scope — passing it explicitly avoids
        a second transloco wrapper on each card.
      -->
      <ng-template
        #cardContent
        let-report
        let-t="t"
      >
        <!-- Row 1: icon + name (star is a sibling button, not nested here) -->
        <div class="flex items-center gap-2">
          <div
            class="flex size-7 shrink-0 items-center justify-center rounded-md"
            [style.background-color]="categoryColor(report.category) + '21'"
          >
            <ng-icon
              name="lucideBarChart2"
              aria-hidden="true"
              class="size-4"
              [style.color]="categoryColor(report.category)"
            />
          </div>
          <span class="min-w-0 flex-1 truncate text-[13.5px] font-semibold">
            {{ report.name }}
          </span>
        </div>
        <!-- Row 2: category badge -->
        <div class="mt-1 pl-9">
          <span
            class="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold"
            [style.background-color]="categoryColor(report.category) + '21'"
            [style.color]="categoryColor(report.category)"
          >
            {{ report.category }}
          </span>
        </div>
        <!-- Row 3: meta badges -->
        <div class="mt-1 flex items-center gap-3 pl-9">
          @if (report.lastRowCount != null) {
            <span class="text-muted-foreground flex items-center gap-1 text-[11.5px]">
              <ng-icon
                name="lucideTableProperties"
                aria-hidden="true"
                class="size-3"
              />
              {{ formatNum(report.lastRowCount) }} {{ t('reporting.RowsUnit') }}
            </span>
          }
          @if (report.lastRunAt) {
            <span class="text-muted-foreground flex items-center gap-1 text-[11.5px]">
              <ng-icon
                name="lucideClock"
                aria-hidden="true"
                class="size-3"
              />
              {{ relative(report.lastRunAt, t) }}
            </span>
          }
        </div>
      </ng-template>

      <!-- ── HoverCard content template ──────────────────────────────── -->
      <ng-template
        #hoverContent
        let-report
        let-t="t"
      >
        <div class="mb-2 flex items-center gap-2">
          <div
            class="flex size-7 shrink-0 items-center justify-center rounded-md"
            [style.background-color]="categoryColor(report.category) + '21'"
          >
            <ng-icon
              name="lucideBarChart2"
              aria-hidden="true"
              class="size-4"
              [style.color]="categoryColor(report.category)"
            />
          </div>
          <span class="text-[13.5px] font-semibold">{{ report.name }}</span>
        </div>
        <span
          class="mb-3 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold"
          [style.background-color]="categoryColor(report.category) + '21'"
          [style.color]="categoryColor(report.category)"
        >
          {{ report.category }}
        </span>
        <p class="text-muted-foreground mb-3 text-[12.5px] leading-[1.55]">
          {{ report.description }}
        </p>
        <hr class="border-border mb-3" />
        <div class="grid grid-cols-2 gap-2 text-[12px]">
          <div>
            <span class="text-muted-foreground block">
              {{ t('reporting.HeaderFrequency') }}
            </span>
            <p class="font-medium">{{ report.updateFrequency ?? '—' }}</p>
          </div>
          <div>
            <span class="text-muted-foreground block">{{ t('reporting.HeaderRows') }}</span>
            <p class="font-medium">
              {{ report.lastRowCount != null ? formatNum(report.lastRowCount) : '—' }}
            </p>
          </div>
          <div class="col-span-2">
            <span class="text-muted-foreground block">
              {{ t('reporting.HeaderUpdated') }}
            </span>
            <p class="font-medium">{{ relative(report.lastRunAt, t) || '—' }}</p>
          </div>
        </div>
      </ng-template>
    </ng-container>
  `,
})
export class ReportCatalogComponent {
  // ── State ─────────────────────────────────────────────────────────────────

  protected readonly collapsed = signal(false);
  protected query = '';

  // Section breadcrumb (top bar) — same pattern as other admin sections (e.g. iam/role).
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Reporting' }]);
  private readonly favorites = signal<Set<string>>(new Set());
  protected readonly selectedReport = signal<ReportDefinition | null>(null);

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
    () => !this.catalogError() && this.query.trim().length === 0 && this.allReports().length === 0,
  );

  // ── Filtered (search) ────────────────────────────────────────────────────

  private readonly filteredReports = computed(() => {
    const q = this.query.toLowerCase().trim();
    if (!q) return this.allReports();
    return this.allReports().filter(
      (r) => r.name.toLowerCase().includes(q) || r.category.toLowerCase().includes(q),
    );
  });

  protected readonly noResults = computed(
    () => this.query.trim().length > 0 && this.filteredReports().length === 0,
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
  }

  protected readonly favoriteReports = computed(() =>
    this.filteredReports().filter((r) => this.favorites().has(r.id)),
  );

  // ── Grouped by category ───────────────────────────────────────────────────

  protected readonly groupedReports = computed(() => {
    const groups = new Map<string, ReportDefinition[]>();
    for (const r of this.filteredReports()) {
      const group = groups.get(r.category) ?? [];
      group.push(r);
      groups.set(r.category, group);
    }
    return Array.from(groups.entries()).map(([category, reports]) => ({ category, reports }));
  });

  // ── Helpers ───────────────────────────────────────────────────────────────

  protected isFavorite(r: ReportDefinition): boolean {
    return this.favorites().has(r.id);
  }

  protected categoryColor(category: string): string {
    return CATEGORY_COLORS[category] ?? '#6b7280';
  }

  protected formatNum(n: number): string {
    return numFmt.format(n);
  }

  /**
   * Relative time using transloco params for i18n correctness.
   * `t` is the transloco translate function threaded from the template context.
   */
  protected relative(
    isoDate: string | undefined,
    t: (key: string, params?: object) => string,
  ): string {
    if (!isoDate) return '';
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    if (diffMin < 60) return t('reporting.RelativeMinutes', { count: diffMin });
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return t('reporting.RelativeHours', { count: diffH });
    const diffD = Math.floor(diffH / 24);
    return t('reporting.RelativeDays', { count: diffD });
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

  protected toggleFavorite(event: Event, report: ReportDefinition): void {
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
