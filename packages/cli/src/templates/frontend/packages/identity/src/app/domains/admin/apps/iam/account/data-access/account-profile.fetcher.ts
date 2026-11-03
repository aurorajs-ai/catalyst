/**
 * Escape-hatch fetchers (`inject(Apollo)` directly) for the self-service operations of the
 * account profile dialog, which are not CRUD over an id: both act on the account of the token.
 * Bare functions, not a service, like the other `*.fetcher.ts` of the project.
 *
 * MUST be called from an Angular injection context — each function calls `inject(Apollo)`.
 */
import { inject } from '@angular/core';
import {
  type IamUpdateMeAccountInput,
  type IamUpdateMeAccountMutation,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import { changePasswordMeAccountMutation, updateMeAccountMutation } from './account.graphql';

/** `iamUpdateMeAccount`: writes the personal data of the token's account and returns it. */
export function mutateUpdateMeAccount(
  payload: IamUpdateMeAccountInput,
): Observable<IamUpdateMeAccountMutation['iamUpdateMeAccount'] | null> {
  return inject(Apollo)
    .mutate({ mutation: updateMeAccountMutation, variables: { payload } })
    .pipe(map((result) => result.data?.iamUpdateMeAccount ?? null));
}

/**
 * `iamChangePasswordMeAccount`: the server checks `currentPassword` and, on success, revokes every
 * session of the account, this one included.
 */
export function mutateChangePasswordMeAccount(
  currentPassword: string,
  newPassword: string,
): Observable<boolean> {
  return inject(Apollo)
    .mutate({
      mutation: changePasswordMeAccountMutation,
      variables: { currentPassword, newPassword },
    })
    .pipe(map((result) => result.data?.iamChangePasswordMeAccount ?? false));
}
