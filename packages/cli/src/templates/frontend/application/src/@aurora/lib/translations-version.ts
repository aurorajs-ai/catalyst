import { type Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { TranslocoService } from '@jsverse/transloco';
import { filter, merge, scan } from 'rxjs';

/**
 * A counter signal that changes whenever the active language changes or a translation file
 * finishes loading.
 *
 * `translate()` reads a plain `BehaviorSubject`, not a signal, so a function that only calls it
 * is invisible to the engine's `FlexRender`, which caches the content function in a `computed`
 * and re-runs it only when a signal it read changes. Reading this signal inside that function
 * makes it re-run: on the language switch, and again when the files of a scope arrive (the first
 * run can have rendered the raw key because the scope was not loaded yet).
 *
 * Must run inside an injection context (`toSignal`).
 */
export function deriveTranslationsVersionSignal(
  translator: Pick<TranslocoService, 'langChanges$' | 'events$'>,
): Signal<number> {
  const loaded$ = translator.events$.pipe(
    filter((event) => event.type === 'translationLoadSuccess'),
  );
  return toSignal(
    merge(translator.langChanges$, loaded$).pipe(scan((version) => version + 1, 0)),
    { initialValue: 0 },
  );
}
