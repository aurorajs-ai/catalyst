/**
 * Escape-hatch fetchers (`inject(Apollo)` directly) for the `additionalApis` of
 * tools/file-storage, which the generic CRUD config does not cover: the secret template and the
 * connection tests (stored and unsaved). Bare functions, like the mailbox actions fetcher.
 *
 * MUST be called from an Angular injection context (component constructor, field initializer, or
 * `runInInjectionContext`) — each one calls `inject(Apollo)` internally.
 */
import { inject } from '@angular/core';
import {
  type ToolsFileStorageConnectionTestResult,
  type ToolsTestUnsavedConnectionFileStorageInput,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import {
  getSecretTemplateFileStorageQuery,
  testConnectionFileStorageMutation,
  testUnsavedConnectionFileStorageMutation,
} from './file-storage.graphql';

/**
 * Calls `toolsGetSecretTemplateFileStorage`: the JSON template of the secret of one provider.
 * Network-only, because the template is a server-side fact, not cache state.
 */
export function queryGetSecretTemplateFileStorage(provider: string): Observable<string | null> {
  const apollo = inject(Apollo);
  return apollo
    .query({
      query: getSecretTemplateFileStorageQuery,
      variables: { provider },
      fetchPolicy: 'network-only',
    })
    .pipe(map((result) => result.data?.toolsGetSecretTemplateFileStorage?.template ?? null));
}

/**
 * Calls `toolsTestConnectionFileStorage`. The backend tests the PERSISTED secret, so the payload
 * carries only the id. A refused credential is a result (`success: false` plus `errorCode`).
 */
export function mutateTestConnectionFileStorage(
  id: string,
): Observable<ToolsFileStorageConnectionTestResult | null> {
  const apollo = inject(Apollo);
  return apollo
    .mutate({
      mutation: testConnectionFileStorageMutation,
      variables: { payload: { id } },
    })
    .pipe(map((result) => result.data?.toolsTestConnectionFileStorage ?? null));
}

/**
 * Calls `toolsTestUnsavedConnectionFileStorage`: tests the secret typed in the form, BEFORE it is
 * saved. Stateless: the backend reads and writes no row, so the status of a stored file storage
 * never changes. A refused credential is a result (`success: false` plus `errorCode`).
 */
export function mutateTestUnsavedConnectionFileStorage(
  payload: ToolsTestUnsavedConnectionFileStorageInput,
): Observable<ToolsFileStorageConnectionTestResult | null> {
  const apollo = inject(Apollo);
  return apollo
    .mutate({
      mutation: testUnsavedConnectionFileStorageMutation,
      variables: { payload },
    })
    .pipe(map((result) => result.data?.toolsTestUnsavedConnectionFileStorage ?? null));
}
