import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { TranslocoService } from '@jsverse/transloco';
import { navigationData } from '../../navigation-data';
import { filterNavItems } from './nav-filter';
import type { NavItem, NavSubItem } from './types';

/**
 * The translated, permission-filtered navigation tree. The sidebar and the command palette read it
 * from here, so they cannot diverge.
 */
@Service()
export class NavigationTreeService {
  private readonly transloco = inject(TranslocoService);
  private readonly currentAccount = inject(CurrentAccountService);

  private readonly data = navigationData();

  // Raw translated nav items (without permission filtering) — updated on language change.
  // Global and navigation scopes are loaded eagerly in provideAppInitializer.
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
    // Re-evaluate when navigation translations are ready (initial load + language change)
    this.transloco
      .selectTranslation('navigation')
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => {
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
