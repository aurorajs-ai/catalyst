import { DestroyRef, inject, Injectable, Signal, signal } from '@angular/core';

export interface Breadcrumb {
  label: string;
  link?: string;
}

@Injectable({ providedIn: 'root' })
export class BreadcrumbService {
  readonly items = signal<Breadcrumb[]>([]);

  set(breadcrumbs: Breadcrumb[]) {
    this.items.set(breadcrumbs);
  }

  clear() {
    this.items.set([]);
  }
}

/**
 * Sets the breadcrumb for the current component.
 * Pass already-translated labels. Clears automatically on destroy.
 * Must be called in an injection context (constructor or field initializer).
 *
 * @example
 * ```ts
 * export default class TagListComponent {
 *   private readonly breadcrumb = useBreadcrumbs([
 *     { label: 'Tags', link: '/iam/tag' },
 *   ]);
 * }
 * ```
 */
export function useBreadcrumbs(breadcrumbs: Breadcrumb[]): Signal<Breadcrumb[]> {
  const service = inject(BreadcrumbService);
  const destroyRef = inject(DestroyRef);

  service.set(breadcrumbs);
  destroyRef.onDestroy(() => service.clear());

  return service.items.asReadonly();
}
