import { DestroyRef, inject, Injectable, Signal, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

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
 * Accepts a factory that returns breadcrumbs with already-translated labels.
 * Re-evaluates the factory when translations are loaded or language changes.
 * Clears automatically when the component is destroyed.
 * Must be called in an injection context (constructor or field initializer).
 *
 * @example
 * ```ts
 * export default class TagListComponent {
 *   private readonly transloco = inject(TranslocoService);
 *
 *   private readonly breadcrumb = useBreadcrumbs(() => [
 *     { label: this.transloco.translate('iam.tag.Title'), link: '/iam/tag' },
 *     { label: this.transloco.translate('Create') },
 *   ]);
 * }
 * ```
 */
export function useBreadcrumbs(factory: () => Breadcrumb[]): Signal<Breadcrumb[]> {
  const service = inject(BreadcrumbService);
  const destroyRef = inject(DestroyRef);
  const transloco = inject(TranslocoService);

  service.set(factory());

  const sub = transloco.events$.subscribe(() => {
    service.set(factory());
  });

  destroyRef.onDestroy(() => {
    sub.unsubscribe();
    service.clear();
  });

  return service.items.asReadonly();
}
