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
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGamepadDirectional, lucideGripVertical } from '@ng-icons/lucide';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type HubApp,
  type HubAppPreference,
  type HubSaveMyLaunchpadLayoutItemInput,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import {
  AuDashboardGridImports,
  type DashboardGridItem,
  type DashboardGridItemGeometry,
  dockColsForViewport,
} from '../../../../../../../@aurora/modules/dashboard/components';
import { APP_LIST_CONFIG } from '../../app';
import {
  myPreferencesQuery,
  saveMyLaunchpadLayoutMutation,
  toggleFavoriteMutation,
} from '../data-access/launchpad.graphql';
import { HubAppCardComponent } from './hub-app-card.component';
import {
  applyKeyboardMove,
  type KeyboardMoveState,
  resolveKeyboardMoveIntent,
} from './hub-launchpad-keyboard.helpers';
import {
  buildSaveMyLaunchpadLayoutPayload,
  groupApps,
  placeAppsFromPreferences,
} from './hub-launchpad.helpers';

/**
 * HUB app-launcher launchpad — TWO INDEPENDENT GRIDS, no cross-grid drag.
 *
 * - Favorites grid (top): `mode="dock"` — a single horizontal row with horizontal scroll
 *   (`overflow-x-auto` + `auScrollFade` edge-fade). Drag REORDERS within the row only.
 * - All-apps grid (bottom): `mode="grid-fixed"`, 2D, `float:false` (gravity, NO empty space
 *   above a tile). Drag REORDERS within this grid only.
 *
 * Moving an app between zones is done EXCLUSIVELY by the card's star toggle (`toggleFavorite`) —
 * never by drag or keyboard. Persistence is ONE `saveMyLaunchpadLayout` call built from BOTH
 * grids' live layouts: favorites `isFavorite:true` (x, y=0), others `isFavorite:false` (x, y).
 *
 * Optimistic updates everywhere (toggle, reorder) with revert-on-error.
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
      <!-- aria-live region for keyboard move announcements (WCAG 2.1.1) -->
      <div
        aria-live="polite"
        aria-atomic="true"
        role="status"
        class="sr-only"
      >
        {{ announcement() }}
      </div>

      <!-- Page header -->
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

      <!-- Favorites grid — single-row horizontal-scrolling gridstack dock -->
      @if (!loading() && favoriteApps().length > 0) {
        <section class="mb-8">
          <h2 class="text-muted-foreground mb-3 text-sm font-semibold tracking-widest uppercase">
            {{ t('hub.launchpad.Favorites') }}
          </h2>

          <!-- Scroll container: overflow-x-auto + edge-fade via auScrollFade.
               Height = tile (168px) + top margin (8px) + bottom margin (8px) = 184px. -->
          <div
            role="region"
            class="hub-favorites-dock overflow-x-auto"
            [attr.aria-label]="t('hub.launchpad.Favorites')"
            style="height: 184px"
            auScrollFade
          >
            <au-dashboard-grid
              #dockGrid
              class="h-full"
              [items]="favoriteDockItems()"
              [editMode]="true"
              [tileTemplate]="dockTile"
              mode="dock"
              (layoutChange)="onDockLayoutChange($event)"
            />
          </div>

          <!-- Dock tile — forwards to the shared tile with isFavorite = true and singleRow = true. -->
          <ng-template
            #dockTile
            let-item
          >
            <ng-container
              [ngTemplateOutlet]="sharedTile"
              [ngTemplateOutletContext]="{ $implicit: item, isFavorite: true, singleRow: true }"
            />
          </ng-template>
        </section>
      }

      <!-- All-apps grid — 2D wrapping gridstack grid (float:false, no gaps) -->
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
              #othersGrid
              [items]="otherGridItems()"
              [editMode]="true"
              [tileTemplate]="otherTile"
              mode="grid-fixed"
              (layoutChange)="onOtherLayoutChange($event)"
            />
          </div>

          <!-- All-apps tile — forwards to the shared tile with isFavorite = false, singleRow = false. -->
          <ng-template
            #otherTile
            let-item
          >
            <ng-container
              [ngTemplateOutlet]="sharedTile"
              [ngTemplateOutletContext]="{ $implicit: item, isFavorite: false, singleRow: false }"
            />
          </ng-template>
        </section>
      }

      <!-- Shared tile — ONE copy of the card + grip markup, used by both grids. isFavorite and
           singleRow arrive via ngTemplateOutletContext. The grip is keyboard-operable
           (role="button" + tabindex="0") so reorder works without a pointer (WCAG 2.1.1). -->
      <ng-template
        #sharedTile
        let-item
        let-isFavorite="isFavorite"
        let-singleRow="singleRow"
      >
        @if (appById(item.id); as app) {
          <div class="hub-dock-tile group relative h-full">
            <hub-app-card
              class="block h-full"
              [app]="app"
              [isFavorite]="isFavorite"
              (favoriteToggle)="toggleFavorite($event)"
            />

            <!-- Drag grip — focusable keyboard control + pointer drag handle.
                 aria-pressed reflects the grabbed state. -->
            <div
              tabindex="0"
              role="button"
              class="au-widget-drag-handle bg-background/80 text-muted-foreground hover:text-foreground absolute top-2 left-2 z-20 flex size-6 cursor-grab items-center justify-center rounded-md opacity-0 shadow-sm backdrop-blur-sm transition group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 active:cursor-grabbing"
              [attr.aria-label]="t('hub.launchpad.DragHandle') + ': ' + app.name"
              [attr.aria-pressed]="grabbedAppId() === app.id"
              (keydown)="onGripKeydown($event, app, item, singleRow)"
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
  // ── DI ──────────────────────────────────────────────────────────────────────
  private readonly injector = inject(Injector);
  private readonly apollo = inject(Apollo);
  private readonly translocoService = inject(TranslocoService);

  // ── Layout ────────────────────────────────────────────────────────────────────
  protected readonly containerClass = listContainerClass('standalone');

  // ── State ─────────────────────────────────────────────────────────────────────
  readonly loading = signal(true);
  private readonly apps = signal<HubApp[]>([]);
  private readonly preferences = signal<HubAppPreference[]>([]);

  /** aria-live region text for keyboard move announcements. */
  readonly announcement = signal('');

  /** Currently grabbed app id for keyboard move mode (null = idle). */
  readonly grabbedAppId = signal<string | null>(null);

  // ── Live layout cache — last settled layout emitted by each grid ──────────────
  // Each grid emits its FULL settled layout via `layoutChange` on every drag. We cache the
  // latest per grid so a save can merge BOTH grids even when only one moved this gesture.
  // Null = that grid has never emitted yet → fall back to its placed items.
  private dockLayout: DashboardGridItemGeometry[] | null = null;
  private othersLayout: DashboardGridItemGeometry[] | null = null;

  // ── Keyboard move state (null when idle) ────────────────────────────────────
  private keyboardMoveState: KeyboardMoveState | null = null;

  // ── Lookups ─────────────────────────────────────────────────────────────────
  private readonly prefMap = computed(() => new Map(this.preferences().map((p) => [p.appId, p])));
  private readonly appMap = computed(() => new Map(this.apps().map((a) => [a.id, a])));

  // ── Derived groups ────────────────────────────────────────────────────────────
  readonly sortedApps = computed(() => this.apps());

  readonly favoriteApps = computed(() => groupApps(this.apps(), this.preferences()).favorites);
  readonly otherApps = computed(() => groupApps(this.apps(), this.preferences()).others);

  // ── Grid items — placed purely from preferences (NO side effects) ─────────────

  /** Favorites dock items: stored (x, y=0) order, flow fallback for unplaced tiles. */
  readonly favoriteDockItems = computed<DashboardGridItem[]>(() =>
    placeAppsFromPreferences(this.favoriteApps(), this.preferences(), 'favorites'),
  );

  /** All-apps grid items: stored 2D (x, y), flow fallback for unplaced tiles. */
  readonly otherGridItems = computed<DashboardGridItem[]>(() =>
    placeAppsFromPreferences(this.otherApps(), this.preferences(), 'others'),
  );

  // ── Template helpers ──────────────────────────────────────────────────────────

  appById(id: string): HubApp | undefined {
    return this.appMap().get(id);
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────────

  constructor() {
    // Side-effecting registration (sets breadcrumbs + cleanup on destroy). Called as a
    // statement, not stored, so there is no unused field.
    useBreadcrumbs([{ translation: 'navigation.HubLaunchpad' }]);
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

  // ── Pointer-drag terminal handlers — both persist BOTH grids ──────────────────

  /** Favorites dock settled after a pointer drag → cache its layout, persist both grids. */
  onDockLayoutChange(layout: DashboardGridItemGeometry[]): void {
    this.dockLayout = layout;
    this.persistBothGrids();
  }

  /** All-apps grid settled after a pointer drag → cache its layout, persist both grids. */
  onOtherLayoutChange(layout: DashboardGridItemGeometry[]): void {
    this.othersLayout = layout;
    this.persistBothGrids();
  }

  // ── Favorite toggle (star) — the ONLY zone transfer ───────────────────────────

  /**
   * Optimistic favorite toggle via the star button.
   * Flips isFavorite in-memory (resetting x/y so the tile flow-places in its new grid),
   * calls the mutation, reverts on error.
   */
  toggleFavorite(app: HubApp): void {
    const appId = app.id;
    const priorPrefs = this.preferences();
    const existing = this.prefMap().get(appId);
    const wasFavorite = existing?.isFavorite ?? false;

    if (existing !== undefined) {
      // Moving to the other grid — its old position is meaningless there; null → flow fallback.
      this.preferences.set(
        priorPrefs.map((p) =>
          p.appId === appId ? { ...p, isFavorite: !wasFavorite, x: null, y: null } : p,
        ),
      );
    } else {
      this.preferences.set([
        ...priorPrefs,
        { __typename: 'HubAppPreference', appId, isFavorite: true, x: null, y: null },
      ]);
    }

    runInInjectionContext(this.injector, () => {
      this.apollo
        .mutate({ mutation: toggleFavoriteMutation, variables: { payload: { appId } } })
        .pipe(catchError(() => of(null)))
        .subscribe((result) => {
          if (result === null) {
            this.preferences.set(priorPrefs);
          }
        });
    });
  }

  // ── Keyboard reorder WITHIN one grid (WCAG 2.1.1) ─────────────────────────────

  /**
   * Keyboard handler for the drag grip.
   *
   * State machine (reorder within ONE grid; no zone crossing):
   *   - Idle + Enter/Space → grab.
   *   - Grabbed + Arrow    → move the cursor one cell (clamped to this grid's bounds).
   *   - Grabbed + Enter/Space → commit (persist, exit move mode).
   *   - Grabbed + Escape  → cancel (exit move mode, announce).
   *
   * @param singleRow Whether this grip belongs to the single-row dock (vertical moves are no-ops).
   */
  onGripKeydown(
    event: KeyboardEvent,
    app: HubApp,
    item: { id: string; x: number; y: number },
    singleRow: boolean,
  ): void {
    const state = this.grabbedAppId() === app.id ? 'grabbed' : 'idle';
    const intent = resolveKeyboardMoveIntent(event.key, state);

    if (intent === null) return;
    event.preventDefault();

    switch (intent) {
      case 'grab':
        this.startKeyboardGrab(app, item, singleRow);
        break;
      case 'move-right':
      case 'move-left':
      case 'move-up':
      case 'move-down':
        this.moveKeyboardCursor(intent, app, singleRow);
        break;
      case 'commit':
        this.commitKeyboardMove(app, singleRow);
        break;
      case 'cancel':
        this.cancelKeyboardMove(app);
        break;
    }
  }

  /**
   * Column count of the grid the grip belongs to — the ACTUAL grid column count, not the
   * total app count: the dock has one tile per column (its item count); the all-apps grid
   * wraps at `dockColsForViewport`.
   */
  private gridCols(singleRow: boolean): number {
    if (singleRow) {
      return Math.max(this.favoriteDockItems().length, 1);
    }
    return Math.max(dockColsForViewport(this.viewportWidth()), 1);
  }

  /** SSR-safe viewport read for the responsive column count. */
  private viewportWidth(): number {
    return typeof window !== 'undefined' ? window.innerWidth : 0;
  }

  private startKeyboardGrab(
    app: HubApp,
    item: { id: string; x: number; y: number },
    singleRow: boolean,
  ): void {
    this.grabbedAppId.set(app.id);
    this.keyboardMoveState = {
      appId: app.id,
      x: item.x,
      y: item.y,
      originX: item.x,
      originY: item.y,
      cols: this.gridCols(singleRow),
      singleRow,
    };

    const text = this.translocoService.translate<string>('hub.launchpad.GrabAnnouncement');
    this.announcement.set(`${app.name} ${text}`);
  }

  private moveKeyboardCursor(
    intent: 'move-right' | 'move-left' | 'move-up' | 'move-down',
    app: HubApp,
    singleRow: boolean,
  ): void {
    if (this.keyboardMoveState === null) return;

    // Refresh cols from the live grid (viewport may have changed since grab).
    const stateWithCols = { ...this.keyboardMoveState, cols: this.gridCols(singleRow) };
    const nextState = applyKeyboardMove(stateWithCols, intent);
    this.keyboardMoveState = nextState;

    const group = singleRow
      ? this.translocoService.translate<string>('hub.launchpad.GroupFavorites')
      : this.translocoService.translate<string>('hub.launchpad.GroupAllApps');
    const text = this.translocoService.translate<string>('hub.launchpad.MoveAnnouncement', {
      col: nextState.x + 1,
      row: nextState.y + 1,
      group,
    });
    this.announcement.set(`${app.name} ${text}`);
  }

  private commitKeyboardMove(app: HubApp, singleRow: boolean): void {
    if (this.keyboardMoveState === null) return;

    const { x, y } = this.keyboardMoveState;
    const priorPrefs = this.preferences();
    const existing = this.prefMap().get(app.id);
    // Group membership does not change via keyboard — keep the current isFavorite.
    const isFavorite = existing?.isFavorite ?? singleRow;

    if (existing !== undefined) {
      this.preferences.set(priorPrefs.map((p) => (p.appId === app.id ? { ...p, x, y } : p)));
    } else {
      this.preferences.set([
        ...priorPrefs,
        { __typename: 'HubAppPreference', appId: app.id, isFavorite, x, y },
      ]);
    }

    const group = singleRow
      ? this.translocoService.translate<string>('hub.launchpad.GroupFavorites')
      : this.translocoService.translate<string>('hub.launchpad.GroupAllApps');
    const text = this.translocoService.translate<string>('hub.launchpad.CommitAnnouncement', {
      col: x + 1,
      row: y + 1,
      group,
    });
    this.announcement.set(`${app.name} ${text}`);

    this.grabbedAppId.set(null);
    this.keyboardMoveState = null;

    // A keyboard move is not seen by the gridstack engine, so the affected grid's cached
    // (drag-time) layout is now stale. Invalidate it so persistBothGrids rebuilds that grid's
    // geometry from the freshly-placed items (which reflect the new keyboard (x, y)).
    if (singleRow) {
      this.dockLayout = null;
    } else {
      this.othersLayout = null;
    }

    this.persistBothGrids(priorPrefs);
  }

  private cancelKeyboardMove(app: HubApp): void {
    this.grabbedAppId.set(null);
    this.keyboardMoveState = null;
    const text = this.translocoService.translate<string>('hub.launchpad.CancelAnnouncement');
    this.announcement.set(`${app.name} ${text}`);
  }

  // ── Persistence — ONE saveMyLaunchpadLayout from BOTH grids' live layouts ──────

  /**
   * Merges BOTH grids' layouts into ONE `saveMyLaunchpadLayout` call. Each grid's layout comes
   * from its last `layoutChange` emit (cached), falling back to the placed items when that grid
   * has not emitted yet this session. Optimistic: reverts the preferences signal to `priorPrefs`
   * on mutation error when provided.
   *
   * @param priorPrefs Snapshot to revert to on error (keyboard path passes its pre-commit prefs).
   */
  private persistBothGrids(priorPrefs?: HubAppPreference[]): void {
    const dockGeometry = this.dockLayout ?? this.geometryFrom(this.favoriteDockItems());
    const othersGeometry = this.othersLayout ?? this.geometryFrom(this.otherGridItems());

    const items: HubSaveMyLaunchpadLayoutItemInput[] = buildSaveMyLaunchpadLayoutPayload(
      dockGeometry,
      othersGeometry,
    );

    runInInjectionContext(this.injector, () => {
      this.apollo
        .mutate({
          mutation: saveMyLaunchpadLayoutMutation,
          variables: { payload: { items } },
        })
        .pipe(catchError(() => of(null)))
        .subscribe((result) => {
          if (result === null && priorPrefs !== undefined) {
            this.preferences.set(priorPrefs);
          }
        });
    });
  }

  /** Maps placed grid items to geometry (fallback when a grid has not emitted a layout yet). */
  private geometryFrom(items: readonly DashboardGridItem[]): DashboardGridItemGeometry[] {
    return items.map((i) => ({ id: i.id, x: i.x, y: i.y, cols: i.cols, rows: i.rows }));
  }
}
