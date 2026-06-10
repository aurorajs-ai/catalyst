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
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLayoutGrid } from '@ng-icons/lucide';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type HubApp } from '@src/src/app/aurora.types';
import { queryGet, useBreadcrumbs } from '@aurora';
import { Operator } from '@aurorajs.dev/core-common';
import { APP_LIST_CONFIG } from '../../app/data-access/app.list-config';
import { HubAppCardComponent } from './hub-app-card.component';
import { sortAppsBySort } from './hub-dashboard.helpers';

/**
 * HUB app-launcher dashboard.
 * This is the POST-LOGIN LANDING route for authenticated users (H0 decision).
 *
 * Fetches all active HubApp records, sorts them by `sort` ascending (nulls last),
 * and renders them as a responsive grid of app cards.
 */
@Component({
  selector: 'hub-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective, NgIcon, HlmSpinnerImports, HubAppCardComponent],
  providers: [
    provideIcons({ lucideLayoutGrid }),
    provideTranslocoScope('hub'),
  ],
  host: { class: 'block' },
  template: `
    <div *transloco="let t; scope: 'hub'" class="px-6 pb-6">
      <!-- Page header -->
      <div class="mb-6">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon name="lucideLayoutGrid" class="text-[1em]" />
          {{ t('hub.dashboard.Title') }}
        </h1>
        <p class="text-muted-foreground mt-1 text-sm">{{ t('hub.dashboard.Subtitle') }}</p>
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
          <ng-icon name="lucideLayoutGrid" class="text-muted-foreground/40 text-5xl" />
          <p class="text-muted-foreground text-lg font-medium">{{ t('hub.dashboard.NoApps') }}</p>
          <p class="text-muted-foreground/70 max-w-sm text-sm">
            {{ t('hub.dashboard.NoAppsDescription') }}
          </p>
        </div>
      }

      <!-- App grid -->
      @if (!loading() && sortedApps().length > 0) {
        <ul
          class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          role="list"
          [attr.aria-label]="t('hub.dashboard.Title')"
        >
          @for (app of sortedApps(); track app.id) {
            <li>
              <hub-app-card [app]="app" />
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export default class HubDashboardComponent implements OnInit {
  // injections
  private readonly injector = inject(Injector);

  // state
  readonly loading = signal(true);
  private readonly apps = signal<HubApp[]>([]);

  // computed — sorted apps (nulls last)
  readonly sortedApps = computed(() => sortAppsBySort(this.apps()));

  // breadcrumbs
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Dashboard' }]);

  ngOnInit(): void {
    this.fetchActiveApps();
  }

  private fetchActiveApps(): void {
    const { queryGet: gqlStatement, getKey, fields } = APP_LIST_CONFIG;

    runInInjectionContext(this.injector, () => {
      queryGet<HubApp>(gqlStatement, getKey, fields, {
        query: {
          where: {
            isActive: { [Operator.eq]: true },
          },
        },
      }).subscribe({
        next: (result) => {
          this.apps.set(result ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.apps.set([]);
          this.loading.set(false);
        },
      });
    });
  }
}
