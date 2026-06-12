import { CdkDrag, CdkDragDrop, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injector,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { listContainerClass, queryGet, useBreadcrumbs } from '@aurora';
import { Operator } from '@aurorajs.dev/core-common';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGamepadDirectional } from '@ng-icons/lucide';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type HubApp, type HubAppPreference } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { APP_LIST_CONFIG } from '../../app';
import {
  myPreferencesQuery,
  reorderAppsMutation,
  toggleFavoriteMutation,
} from '../data-access/launchpad.graphql';
import { HubAppCardComponent } from './hub-app-card.component';
import { sortAppsWithPreferences } from './hub-launchpad.helpers';

/**
 * HUB app-launcher launchpad (H2 — per-user favorites + drag & drop ordering).
 *
 * Fetches all active HubApp records AND the current account's preference rows in
 * parallel, merges them client-side using `sortAppsWithPreferences` (favorites-first,
 * personal pivot.sort, global HubApp.sort as fallback), and renders two CDK drop
 * lists (favorites / others) that support drag & drop reordering.
 *
 * Optimistic updates:
 *   - Toggle: flips the in-memory preference immediately; reverts on mutation error.
 *   - Reorder: moves the item in-memory immediately; reverts on mutation error.
 */
@Component({
  selector: 'hub-launchpad',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmSpinnerImports,
    HubAppCardComponent,
    CdkDropList,
    CdkDrag,
  ],
  providers: [provideIcons({ lucideGamepadDirectional }), provideTranslocoScope('hub')],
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

      <!-- Favorites group -->
      @if (!loading() && favoriteApps().length > 0) {
        <section class="mb-8">
          <h2 class="text-muted-foreground mb-3 text-sm font-semibold tracking-widest uppercase">
            {{ t('hub.launchpad.Favorites') }}
          </h2>
          <ul
            role="list"
            class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            [attr.aria-label]="t('hub.launchpad.Favorites')"
            [cdkDropListData]="favoriteApps()"
            cdkDropList
            (cdkDropListDropped)="onDrop($event, true)"
          >
            @for (app of favoriteApps(); track app.id) {
              <li cdkDrag>
                <hub-app-card
                  [app]="app"
                  [isFavorite]="true"
                  (favoriteToggle)="toggleFavorite($event)"
                />
              </li>
            }
          </ul>
        </section>
      }

      <!-- Other apps group -->
      @if (!loading() && otherApps().length > 0) {
        <section>
          @if (favoriteApps().length > 0) {
            <h2 class="text-muted-foreground mb-3 text-sm font-semibold tracking-widest uppercase">
              {{ t('hub.launchpad.AllApps') }}
            </h2>
          }
          <ul
            role="list"
            class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            [attr.aria-label]="t('hub.launchpad.Title')"
            [cdkDropListData]="otherApps()"
            cdkDropList
            (cdkDropListDropped)="onDrop($event, false)"
          >
            @for (app of otherApps(); track app.id) {
              <li cdkDrag>
                <hub-app-card
                  [app]="app"
                  [isFavorite]="false"
                  (favoriteToggle)="toggleFavorite($event)"
                />
              </li>
            }
          </ul>
        </section>
      }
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

  // computed — full sorted list (favorites-first, personal sort, global fallback)
  readonly sortedApps = computed(() => sortAppsWithPreferences(this.apps(), this.preferences()));

  // computed — two groups
  readonly favoriteApps = computed(() =>
    this.sortedApps().filter((a) => this.prefMap().get(a.id)?.isFavorite === true),
  );
  readonly otherApps = computed(() =>
    this.sortedApps().filter((a) => this.prefMap().get(a.id)?.isFavorite !== true),
  );

  // breadcrumbs
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.HubLaunchpad' }]);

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

  /** CDK DragDrop event handler. */
  onDrop(event: CdkDragDrop<HubApp[]>, isFavoriteGroup: boolean): void {
    const group = isFavoriteGroup ? [...this.favoriteApps()] : [...this.otherApps()];
    moveItemInArray(group, event.previousIndex, event.currentIndex);
    this.applyReorder(group, isFavoriteGroup);
  }
}
