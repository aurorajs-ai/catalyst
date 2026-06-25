import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  inject,
  Injector,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { AuScrollFadeDirective, listContainerClass, queryGet, useBreadcrumbs } from '@aurora';
import { Operator } from '@aurorajs.dev/core-front';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGamepadDirectional, lucideGripVertical } from '@ng-icons/lucide';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type HubApp, type HubAppPreference } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import {
  AuDashboardGridImports,
  type DashboardGridItem,
  type DashboardGridItemGeometry,
  sortByRowMajor,
} from '../../../../../../../@aurora/modules/dashboard/components';
import { APP_LIST_CONFIG } from '../../app';
import {
  myPreferencesQuery,
  reorderAppsMutation,
  toggleFavoriteMutation,
} from '../data-access/launchpad.graphql';
import { HubAppCardComponent } from './hub-app-card.component';
import { sortAppsWithPreferences } from './hub-launchpad.helpers';

// ── Fixed span for dock tiles — 1×1, all constraints equal (no resize) ────────
const DOCK_SPAN = {
  minCols: 1,
  maxCols: 1,
  minRows: 1,
  maxRows: 1,
  defaultCols: 1,
  defaultRows: 1,
};

/**
 * HUB app-launcher launchpad (H2 — per-user favorites + drag & drop ordering).
 *
 * Fetches all active HubApp records AND the current account's preference rows in
 * parallel, merges them client-side using `sortAppsWithPreferences` (favorites-first,
 * personal pivot.sort, global HubApp.sort as fallback), and renders:
 *   - Favorites: a single-row horizontal-scrolling gridstack dock (drag to reorder).
 *   - Others: a standard responsive CSS grid (static, no drag in this pass).
 *
 * Optimistic updates:
 *   - Toggle: flips the in-memory preference immediately; reverts on mutation error.
 *   - Reorder: moves the item in-memory immediately; reverts on mutation error.
 */
@Component({
  selector: 'hub-launchpad',
  imports: [
    NgTemplateOutlet,
    TranslocoDirective,
    NgIcon,
    HlmSpinnerImports,
    HubAppCardComponent,
    ...AuDashboardGridImports,
    AuScrollFadeDirective,
  ],
  providers: [
    provideIcons({ lucideGamepadDirectional, lucideGripVertical }),
    provideTranslocoScope('hub'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'hub'"
      [class]="containerClass"
    >
      <!-- Page header: same composition as the list screens (e.g. app-list) so the
           title keeps the exact same position when navigating between screens -->
      <div class="mb-2 flex items-center justify-between">
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideGamepadDirectional"
              class="text-[1em]"
            />
            {{ t('hub.launchpad.Title') }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">{{ t('hub.launchpad.Subtitle') }}</p>
        </div>
      </div>

      <!-- Loading state -->
      @if (loading()) {
        <div class="flex items-center justify-center py-16">
          <hlm-spinner />
        </div>
      }

      <!-- Empty state -->
      @if (!loading() && sortedApps().length === 0) {
        <div class="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <ng-icon
            name="lucideGamepadDirectional"
            class="text-muted-foreground/40 text-5xl"
          />
          <p class="text-muted-foreground text-lg font-medium">{{ t('hub.launchpad.NoApps') }}</p>
          <p class="text-muted-foreground/70 max-w-sm text-sm">
            {{ t('hub.launchpad.NoAppsDescription') }}
          </p>
        </div>
      }

      <!-- Favorites group — single-row horizontal-scrolling gridstack dock -->
      @if (!loading() && favoriteApps().length > 0) {
        <section class="mb-8">
          <h2 class="text-muted-foreground mb-3 text-sm font-semibold tracking-widest uppercase">
            {{ t('hub.launchpad.Favorites') }}
          </h2>

          <!-- Scroll container: overflow-x-auto + edge-fade via auScrollFade.
               Height = tile (168px) + top margin (8px) + bottom margin (8px) = 184px. Gridstack
               subtracts the 2×8 margin from the 168 cellHeight, leaving a 152px card content area —
               matching an others-grid card with a visible one-line description (no double box).
               The dock grid itself gets an explicit width from initDock() so it physically overflows
               this container when there are more tiles than fit in the viewport. -->
          <div
            role="region"
            class="hub-favorites-dock overflow-x-auto"
            [attr.aria-label]="t('hub.launchpad.Favorites')"
            style="height: 184px"
            auScrollFade
          >
            <au-dashboard-grid
              class="h-full"
              [items]="favoriteDockItems()"
              [editMode]="true"
              [tileTemplate]="dockTile"
              mode="dock"
              (layoutChange)="onDockLayoutChange($event)"
            />
          </div>

          <!-- Dock tile — thin wrapper forwarding to the shared tile with isFavorite = true. -->
          <ng-template
            #dockTile
            let-item
          >
            <ng-container
              [ngTemplateOutlet]="sharedTile"
              [ngTemplateOutletContext]="{ $implicit: item, isFavorite: true }"
            />
          </ng-template>
        </section>
      }

      <!-- Other apps group — 2D wrapping gridstack grid (same tile size as the dock) -->
      @if (!loading() && otherApps().length > 0) {
        <section>
          @if (favoriteApps().length > 0) {
            <h2 class="text-muted-foreground mb-3 text-sm font-semibold tracking-widest uppercase">
              {{ t('hub.launchpad.AllApps') }}
            </h2>
          }
          <div
            role="region"
            [attr.aria-label]="t('hub.launchpad.Title')"
          >
            <au-dashboard-grid
              [items]="otherGridItems()"
              [editMode]="true"
              [tileTemplate]="otherTile"
              mode="grid-fixed"
              (layoutChange)="onOtherLayoutChange($event)"
            />
          </div>

          <!-- Other-apps tile — thin wrapper forwarding to the shared tile with isFavorite = false. -->
          <ng-template
            #otherTile
            let-item
          >
            <ng-container
              [ngTemplateOutlet]="sharedTile"
              [ngTemplateOutletContext]="{ $implicit: item, isFavorite: false }"
            />
          </ng-template>
        </section>
      }

      <!-- Shared tile — ONE copy of the card + grip markup, used by both grids. isFavorite arrives
           via ngTemplateOutletContext from the thin dock/other wrappers above. The grip is a purely
           visual, non-focusable pointer drag affordance (aria-hidden): it carries no keyboard
           handler, so making it focusable would be a WCAG 2.1.1 keyboard trap. Keyboard-accessible
           reordering is deferred to the upcoming persistence feature. -->
      <ng-template
        #sharedTile
        let-item
        let-isFavorite="isFavorite"
      >
        @if (appById(item.id); as app) {
          <div class="hub-dock-tile group relative h-full">
            <!-- App card — fills the whole tile so it matches the others-grid cards exactly.
                 h-full makes the card stretch to the tile height (the card's own inner h-full
                 chain then fills it), so the 1-line case sits flush with no gap. -->
            <hub-app-card
              class="block h-full"
              [app]="app"
              [isFavorite]="isFavorite"
              (favoriteToggle)="toggleFavorite($event)"
            />

            <!-- Drag grip — TOP-LEFT chip, offset below the 4px color accent bar so it never covers
                 the colored strip. The ONLY area gridstack drags from. Revealed on hover; always
                 visible on touch (see styles.css). Pointer-only: not focusable, aria-hidden. -->
            <div
              aria-hidden="true"
              class="au-widget-drag-handle bg-background/80 text-muted-foreground hover:text-foreground absolute top-2 left-2 z-20 flex size-6 cursor-grab items-center justify-center rounded-md opacity-0 shadow-sm backdrop-blur-sm transition group-hover:opacity-100 active:cursor-grabbing"
            >
              <ng-icon
                name="lucideGripVertical"
                class="text-base"
              />
            </div>
          </div>
        }
      </ng-template>
    </div>
  `,
})
export default class HubLaunchpadComponent implements OnInit {
  // injections
  private readonly injector = inject(Injector);
  private readonly apollo = inject(Apollo);

  // layout — same container as the list screens so headers align across navigation
  protected readonly containerClass = listContainerClass('standalone');

  // state
  readonly loading = signal(true);
  private readonly apps = signal<HubApp[]>([]);
  private readonly preferences = signal<HubAppPreference[]>([]);

  // preference lookup — O(1) access by appId
  private readonly prefMap = computed(() => new Map(this.preferences().map((p) => [p.appId, p])));

  // app lookup — O(1) access by appId (for the dock tile template)
  private readonly appMap = computed(() => new Map(this.apps().map((a) => [a.id, a])));

  // computed — full sorted list (favorites-first, personal sort, global fallback)
  readonly sortedApps = computed(() => sortAppsWithPreferences(this.apps(), this.preferences()));

  // computed — two groups
  readonly favoriteApps = computed(() =>
    this.sortedApps().filter((a) => this.prefMap().get(a.id)?.isFavorite === true),
  );
  readonly otherApps = computed(() =>
    this.sortedApps().filter((a) => this.prefMap().get(a.id)?.isFavorite !== true),
  );

  /**
   * Maps `favoriteApps()` to `DashboardGridItem[]` for the gridstack dock.
   *
   * Position is a placeholder (`x: 0, y: 0`): the dock engine OWNS tile positions — `repackDock`
   * overwrites every tile to `x = index, y = 0` on init, so any x/y supplied here would be dead.
   * All span constraints are 1 — dock tiles are fixed-size (no resize).
   */
  readonly favoriteDockItems = computed<DashboardGridItem[]>(() =>
    this.favoriteApps().map((app) => ({
      id: app.id,
      x: 0,
      y: 0,
      cols: 1,
      rows: 1,
      span: DOCK_SPAN,
    })),
  );

  /**
   * Maps `otherApps()` to `DashboardGridItem[]` for the `grid-fixed` 2D grid.
   *
   * Initial positions use sequential index flow (`x = index, y = 0`); the gridstack engine reflows
   * them into the correct 2D layout on init using its own (viewport-derived) column count, so no
   * column math is needed here — and reading `window.innerWidth` would be non-reactive anyway.
   * After a drag, the live engine layout (delivered via `layoutChange`) is the authoritative order;
   * this computed only drives the INITIAL placement and membership changes (add/remove on toggle).
   */
  readonly otherGridItems = computed<DashboardGridItem[]>(() =>
    this.otherApps().map((app, idx) => ({
      id: app.id,
      x: idx,
      y: 0,
      cols: 1,
      rows: 1,
      span: DOCK_SPAN,
    })),
  );

  // breadcrumbs
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.HubLaunchpad' }]);

  /** Looks up a `HubApp` by id for use inside the dock tile template. */
  appById(id: string): HubApp | undefined {
    return this.appMap().get(id);
  }

  /** Returns whether a given appId is currently marked as favorite. */
  isFavoriteFor(appId: string): boolean {
    return this.prefMap().get(appId)?.isFavorite === true;
  }

  ngOnInit(): void {
    this.fetchData();
  }

  private fetchData(): void {
    const { queryGet: gqlStatement, getKey, fields } = APP_LIST_CONFIG;

    runInInjectionContext(this.injector, () => {
      const apps$ = queryGet<HubApp>(gqlStatement, getKey, fields, {
        query: { where: { isActive: { [Operator.eq]: true } } },
      });

      const prefs$ = this.apollo
        .query<{ objects: HubAppPreference[] }>({
          query: myPreferencesQuery,
        })
        .pipe(catchError(() => of({ data: { objects: [] as HubAppPreference[] } })));

      forkJoin({ apps: apps$, prefs: prefs$ })
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({
          next: ({ apps, prefs }) => {
            this.apps.set(apps ?? []);
            // Apollo wraps in { data: { objects } } — unwrap if needed
            const rows =
              (prefs as { data?: { objects: HubAppPreference[] } }).data?.objects ??
              (prefs as unknown as HubAppPreference[]) ??
              [];
            this.preferences.set(rows);
          },
          error: () => {
            this.apps.set([]);
            this.preferences.set([]);
          },
        });
    });
  }

  /**
   * Handles the FULL settled dock layout from `au-dashboard-grid`'s `layoutChange`.
   *
   * `layoutChange` carries every dock tile's live `{ id, x, y }` read straight from the gridstack
   * engine after the drag settled — not just the moved tile. So we sort the complete layout
   * row-major (in the single-row dock, that is simply ascending `x`) to get the new left-to-right
   * order, map ids → apps, and delegate to `applyReorder`. No stale snapshot is involved.
   */
  onDockLayoutChange(layout: DashboardGridItemGeometry[]): void {
    this.applyReorder(this.appsFromLayout(layout), true);
  }

  /**
   * Handles the FULL settled layout from the `grid-fixed` others grid's `layoutChange`.
   *
   * The others grid is 2D, so reconstructing the order needs EVERY tile's final position, not just
   * the moved one. `layoutChange` provides exactly that — the live engine layout after gridstack
   * compacted the tiles — so `sortByRowMajor` (ascending `y`, then `x`) yields the correct
   * row-major reading order without depending on any pre-drag snapshot.
   */
  onOtherLayoutChange(layout: DashboardGridItemGeometry[]): void {
    this.applyReorder(this.appsFromLayout(layout), false);
  }

  /**
   * Converts a settled engine layout into the matching apps in row-major order.
   * Shared by both `layoutChange` handlers: sort row-major → ids → resolve to `HubApp`,
   * dropping any id no longer present in the current app map.
   */
  private appsFromLayout(layout: DashboardGridItemGeometry[]): HubApp[] {
    const orderedIds = sortByRowMajor(layout);
    const appMap = this.appMap();
    return orderedIds
      .map((id: string) => appMap.get(id))
      .filter((app): app is HubApp => app !== undefined);
  }

  /**
   * Optimistic favorite toggle.
   * Flips the in-memory preference immediately, calls the mutation,
   * and reverts to the prior state on error.
   */
  toggleFavorite(app: HubApp): void {
    const appId = app.id;
    const priorPrefs = this.preferences();
    const existing = this.prefMap().get(appId);
    const wasFavorite = existing?.isFavorite ?? false;

    // Optimistic update
    if (existing) {
      // FIX 4: reset sort to null when flipping isFavorite.
      // The app is moving to a new group (favorites ↔ others); its previous sort
      // position in the old group is meaningless in the new group. Setting sort: null
      // lets it fall back to the global HubApp.sort fallback (end of the group).
      this.preferences.set(
        priorPrefs.map((p) =>
          p.appId === appId ? { ...p, isFavorite: !wasFavorite, sort: null } : p,
        ),
      );
    } else {
      this.preferences.set([
        ...priorPrefs,
        { __typename: 'HubAppPreference', appId, isFavorite: true, sort: null },
      ]);
    }

    runInInjectionContext(this.injector, () => {
      this.apollo
        .mutate({ mutation: toggleFavoriteMutation, variables: { payload: { appId } } })
        .pipe(catchError(() => of(null)))
        .subscribe((result) => {
          if (result === null) {
            // Revert
            this.preferences.set(priorPrefs);
          }
        });
    });
  }

  /**
   * Optimistic reorder for a group.
   * @param reorderedApps  The apps in the new order (after the drag).
   * @param isFavoriteGroup  Whether this is the favorites group (true) or others (false).
   */
  applyReorder(reorderedApps: HubApp[], isFavoriteGroup: boolean): void {
    const priorPrefs = this.preferences();
    const appIds = reorderedApps.map((a) => a.id);

    // Build updated preferences: assign sort = index for the reordered group.
    const updatedPrefs = [...priorPrefs];
    appIds.forEach((appId, idx) => {
      const existing = updatedPrefs.find((p) => p.appId === appId);
      if (existing) {
        const i = updatedPrefs.indexOf(existing);
        updatedPrefs[i] = { ...existing, sort: idx };
      } else {
        updatedPrefs.push({
          __typename: 'HubAppPreference',
          appId,
          isFavorite: isFavoriteGroup,
          sort: idx,
        });
      }
    });

    this.preferences.set(updatedPrefs);

    runInInjectionContext(this.injector, () => {
      this.apollo
        .mutate({
          mutation: reorderAppsMutation,
          variables: { payload: { appIds } },
        })
        .pipe(catchError(() => of(null)))
        .subscribe((result) => {
          if (result === null) {
            // Revert
            this.preferences.set(priorPrefs);
          }
        });
    });
  }
}
