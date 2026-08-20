import { inject, type Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import type { NavItem, NavSubItem } from './types';

/**
 * Pure function: is `itemUrl` the current route, or an ancestor of it?
 *
 * The match respects segment boundaries. A plain `startsWith` treats
 * `/production-planning/product` as a prefix of
 * `/production-planning/production-order-header`, which expanded the "Maestros" group
 * on the "Campañas" route.
 *
 * @param currentUrl - `Router.url`, query string and fragment included.
 * @param itemUrl - The nav item url, without query string or fragment.
 */
export function isNavItemActive(currentUrl: string, itemUrl: string): boolean {
  const path = currentUrl.split(/[?#]/)[0];
  return path === itemUrl || path.startsWith(`${itemUrl}/`);
}

/**
 * Pure function: does the item itself, or any of its descendants, own the current route?
 *
 * A collapsible group uses this to expand only the branch that leads to the active
 * route: the active item and its ancestors, never a sibling.
 */
export function hasActiveNavDescendant(currentUrl: string, item: NavItem | NavSubItem): boolean {
  if (isNavItemActive(currentUrl, item.url)) return true;
  return item.items?.some((child) => hasActiveNavDescendant(currentUrl, child)) ?? false;
}

/**
 * The current router url as a signal, seeded with the url at construction time.
 *
 * Call it from an injection context (a component field initializer).
 */
export function injectCurrentUrl(): Signal<string> {
  const router = inject(Router);
  return toSignal(
    router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => router.url),
    ),
    { initialValue: router.url },
  );
}
