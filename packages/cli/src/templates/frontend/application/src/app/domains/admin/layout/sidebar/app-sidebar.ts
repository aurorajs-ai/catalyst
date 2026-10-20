import { NgOptimizedImage } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrentAccountService, HealthService, LandingResolverService } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCommand } from '@ng-icons/lucide';
import { HlmSidebarImports, HlmSidebarService } from '@spartan-ng/helm/sidebar';
import { environment } from 'environments/environment';
import { navigationData } from '../../navigation-data';
import { filterNavItems } from './nav-filter';
import { NavMain } from './nav-main';
import { NavSecondary } from './nav-secondary';
import { NavUser } from './nav-user';
import type { NavItem, NavSubItem } from './types';

@Component({
  selector: 'app-sidebar',
  imports: [HlmSidebarImports, NgIcon, NgOptimizedImage, NavMain, NavUser, NavSecondary],
  providers: [provideIcons({ lucideCommand })],
  template: `
    <div hlmSidebarWrapper>
      <hlm-sidebar variant="inset">
        <hlm-sidebar-header>
          <ul hlmSidebarMenu>
            <li hlmSidebarMenuItem>
              <a
                hlmSidebarMenuButton
                size="lg"
                href="/"
              >
                @if (brand?.logo; as logo) {
                  <div class="flex aspect-square size-8 items-center justify-center">
                    <img
                      alt=""
                      class="size-full object-contain"
                      [ngSrc]="logo"
                      width="32"
                      height="32"
                    />
                  </div>
                } @else {
                  <div
                    class="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg"
                  >
                    <ng-icon
                      name="lucideCommand"
                      class="text-base"
                    />
                  </div>
                }
                <div class="grid flex-1 text-left text-sm leading-tight">
                  <span class="truncate font-medium">{{ brand?.name }}</span>
                  @if (brand?.subtitle; as subtitle) {
                    <span class="truncate text-xs">{{ subtitle }}</span>
                  }
                </div>
              </a>
            </li>
          </ul>
        </hlm-sidebar-header>

        <hlm-sidebar-content>
          <app-nav-main
            [label]="projectsLabel()"
            [items]="projects()"
          />
          <app-nav-main
            [label]="platformLabel()"
            [items]="navMain()"
          />
          @if (navSecondary().length) {
            <app-nav-secondary
              class="mt-auto"
              [items]="navSecondary()"
            />
          }
        </hlm-sidebar-content>

        <hlm-sidebar-footer class="relative">
          <app-nav-user [user]="user()" />
          @if (version()) {
            <p
              class="text-muted-foreground absolute top-1/2 left-0 -translate-y-1/2 rotate-180 text-[10px] leading-none [writing-mode:vertical-rl]"
            >
              v{{ version() }}
            </p>
          }
        </hlm-sidebar-footer>
      </hlm-sidebar>
      <ng-content />
    </div>
  `,
})
export class AppSidebar {
  // injections
  private readonly transloco = inject(TranslocoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly currentAccount = inject(CurrentAccountService);
  private readonly healthService = inject(HealthService);
  private readonly landingResolver = inject(LandingResolverService);
  private readonly sidebarService = inject(HlmSidebarService);

  readonly data = navigationData();

  // Build-time brand declared per installation in the environment.
  readonly brand = environment.appearance?.brand;

  /** Application version string from the backend health endpoint, or null while pending/failed. */
  readonly version = this.healthService.version;

  // The logged-in user shown in the sidebar footer, loaded via `iamMeAccount`
  // (CurrentAccountService). Blank until it resolves — never the old hardcoded values.
  readonly user = computed(() => ({
    name: this.currentAccount.displayName(),
    email: this.currentAccount.email(),
  }));

  // Reactive translated data — updated on language change.
  // Global and navigation scopes are loaded eagerly in provideAppInitializer.
  // Cannot use *transloco directive here (blocks ng-content render).
  readonly platformLabel = signal(this.transloco.translate('navigation.Platform'));
  readonly projectsLabel = signal(this.transloco.translate('navigation.Projects'));

  // Raw translated nav items (without permission filtering) — updated on language change.
  private readonly translatedNavMain = signal(this.translateItems(this.data.navMain));
  private readonly translatedProjects = signal(this.translateItems(this.data.projects));
  readonly navSecondary = signal(this.translateItems(this.data.navSecondary));

  /**
   * Permission-filtered nav items, derived reactively from the translated items and the
   * current session permission state. Only recomputes when `permissions()`,
   * `permissionsLoaded()`, or the translated items change (design D4, D5).
   *
   * - While `permissionsLoaded()` is false, permission-gated entries are hidden (neutral state).
   * - Items WITHOUT a `permission` are always visible (backwards compatible).
   */
  readonly navMain = computed(() =>
    filterNavItems(
      this.translatedNavMain(),
      this.currentAccount.permissions(),
      this.currentAccount.permissionsLoaded(),
    ),
  );

  // The "Proyectos" group is permission-filtered too: it now hosts real bounded-context
  // entries (Northwind) that may declare permissions, unlike the old demo placeholders.
  readonly projects = computed(() =>
    filterNavItems(
      this.translatedProjects(),
      this.currentAccount.permissions(),
      this.currentAccount.permissionsLoaded(),
    ),
  );

  constructor() {
    // Applies the landing resolver's one-shot sidebar INTENT: `@aurora/modules/authentication`
    // stays free of any Spartan UI library import — `LandingResolverService` only raises a signal,
    // and this component (the sidebar itself, already inside the lazy-loaded admin layout) is
    // where `HlmSidebarService` is actually applied. Fires exactly once per materialization, even
    // though this component may be re-created after the navigation that triggered it (first
    // sign-in enters the shell only after `apply()` has already navigated).
    //
    // `collapse`: snapshot the CURRENT open state and report it back BEFORE forcing the sidebar
    // closed — the resolver needs the state from before THIS force, not after, so a later
    // materialization that does not ask for a collapse can hand the user's real preference back
    // (see the `restore` branch) instead of leaving a role-forced state in the 7-day cookie.
    // `restore`: apply the snapshotted state, then acknowledge (nothing to report back).
    effect(() => {
      const intent = this.landingResolver.sidebarIntent();
      if (!intent) return;
      if (intent.kind === 'collapse') {
        this.landingResolver.acknowledgeSidebarIntent({ previousOpen: this.sidebarService.open() });
        this.sidebarService.setOpen(false);
      } else {
        this.sidebarService.setOpen(intent.open);
        this.landingResolver.acknowledgeSidebarIntent();
      }
    });

    // Re-evaluate when navigation translations are ready (initial load + language change)
    this.transloco
      .selectTranslation('navigation')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.platformLabel.set(this.transloco.translate('navigation.Platform'));
        this.projectsLabel.set(this.transloco.translate('navigation.Projects'));
        this.translatedNavMain.set(this.translateItems(this.data.navMain));
        this.translatedProjects.set(this.translateItems(this.data.projects));
        this.navSecondary.set(this.translateItems(this.data.navSecondary));
      });
  }

  private translateItems(items: NavItem[]): NavItem[];
  private translateItems(items: NavSubItem[]): NavSubItem[];
  private translateItems(items: (NavItem | NavSubItem)[]): (NavItem | NavSubItem)[] {
    return items.map((item) => ({
      ...item,
      title: this.transloco.translate(item.translation),
      items: item.items ? this.translateItems(item.items) : undefined,
    }));
  }
}
