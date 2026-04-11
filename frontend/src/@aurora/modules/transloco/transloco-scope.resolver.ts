import { inject } from '@angular/core';
import { type ResolveFn } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

/**
 * Creates a route resolver that pre-loads a Transloco scope before the component initializes.
 * This ensures synchronous `translate()` calls work correctly in column configs and other
 * code that runs during component construction.
 *
 * @example
 * ```typescript
 * {
 *   path: 'tag',
 *   resolve: { i18n: translocoScopeResolver('iam'), pagination: tagListResolver },
 *   loadComponent: () => import('./tag-list.component'),
 * }
 * ```
 */
export const translocoScopeResolver =
  (scope: string): ResolveFn<boolean> =>
  () => {
    const transloco = inject(TranslocoService);
    const lang = transloco.getActiveLang();
    return firstValueFrom(transloco.load(`${scope}/${lang}`)).then(() => true);
  };
