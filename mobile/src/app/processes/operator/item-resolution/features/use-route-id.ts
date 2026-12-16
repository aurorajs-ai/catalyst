import { inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';

/**
 * The `:id` of the route as a signal. A page kept alive in the stack can be shown for another
 * record, so the identifier is never read once from the snapshot.
 */
export function useRouteId(): Signal<string | null> {
  const route = inject(ActivatedRoute);
  return toSignal(route.paramMap.pipe(map((params) => params.get('id'))), {
    initialValue: route.snapshot.paramMap.get('id'),
  });
}
