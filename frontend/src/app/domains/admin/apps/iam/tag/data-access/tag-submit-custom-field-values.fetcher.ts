// #region customizations — custom-field capture form wiring (custom-field capture form pilot)
import { inject } from '@angular/core';
import type { DefaultContext } from '@apollo/client/core';
import type { IamSubmitCustomFieldValuesTagInput } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import { submitCustomFieldValuesMutation } from './tag.graphql';

/**
 * Fetcher for the hand-written `iamSubmitCustomFieldValuesTag` additionalApi
 * (backend: `@app/iam/tag/application/submit-custom-field-values`). Returns
 * the mutation's bare `Boolean` — no entity shape to project, so this
 * bypasses `mutateCreate`/`mutateUpdate` (both assume an entity response)
 * per catalyst-data-layer's escape hatch: `inject(Apollo)` directly.
 */
export function mutateSubmitCustomFieldValuesTag(
  payload: IamSubmitCustomFieldValuesTagInput,
  headers?: Record<string, string>,
): Observable<boolean> {
  const apollo = inject(Apollo);
  return apollo
    .mutate<{ iamSubmitCustomFieldValuesTag: boolean }>({
      mutation: submitCustomFieldValuesMutation,
      variables: { payload },
      context: { headers } as DefaultContext,
    })
    .pipe(map((result) => result.data?.iamSubmitCustomFieldValuesTag ?? false));
}
// #endregion
