/**
 * Escape-hatch fetchers (`inject(Apollo)` directly) for two-factor authentication: the self-service
 * operations act on the account of the token (no id travels), the reset is the administrator's and
 * names the account. Bare functions, like the other `*.fetcher.ts` of the project.
 *
 * MUST be called from an Angular injection context — each function calls `inject(Apollo)`.
 */
import { inject } from '@angular/core';
import type { IamMeTwoFactorAccountQuery } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import {
  activateTwoFactorMeAccountMutation,
  disableTwoFactorMeAccountMutation,
  enrollTwoFactorMeAccountMutation,
  meTwoFactorAccountQuery,
  regenerateTwoFactorRecoveryCodesMeAccountMutation,
  resetTwoFactorAccountMutation,
} from './account.graphql';

export type TwoFactorStatus = IamMeTwoFactorAccountQuery['iamMeTwoFactorAccount'];

/** Exactly one proof, like the sign-in's second step: the authenticator code or a recovery code. */
export type TwoFactorProofInput = { code: string } | { recoveryCode: string };

/** `iamMeTwoFactorAccount`: availability, policy and state of the token's account. */
export function queryTwoFactorStatus(): Observable<TwoFactorStatus | null> {
  return inject(Apollo)
    .query({ query: meTwoFactorAccountQuery })
    .pipe(map((result) => result.data?.iamMeTwoFactorAccount ?? null));
}

/** Starts an enrollment: a fresh pending secret, returned here and never again. */
export function mutateEnrollTwoFactor(): Observable<{ otpauthUri: string; secret: string } | null> {
  return inject(Apollo)
    .mutate({ mutation: enrollTwoFactorMeAccountMutation })
    .pipe(
      map((result) => {
        const enrollment = result.data?.iamEnrollTwoFactorMeAccount;
        return enrollment ? { otpauthUri: enrollment.otpauthUri, secret: enrollment.secret } : null;
      }),
    );
}

/** Confirms the pending enrollment with the first code; answers the recovery codes, shown once. */
export function mutateActivateTwoFactor(code: string): Observable<string[] | null> {
  return inject(Apollo)
    .mutate({ mutation: activateTwoFactorMeAccountMutation, variables: { code } })
    .pipe(map((result) => result.data?.iamActivateTwoFactorMeAccount.recoveryCodes ?? null));
}

/** Replaces the recovery codes; asks for a TOTP code and answers the new ones, shown once. */
export function mutateRegenerateTwoFactorRecoveryCodes(code: string): Observable<string[] | null> {
  return inject(Apollo)
    .mutate({
      mutation: regenerateTwoFactorRecoveryCodesMeAccountMutation,
      variables: { code },
    })
    .pipe(
      map(
        (result) => result.data?.iamRegenerateTwoFactorRecoveryCodesMeAccount.recoveryCodes ?? null,
      ),
    );
}

export function mutateDisableTwoFactor(proof: TwoFactorProofInput): Observable<boolean> {
  return inject(Apollo)
    .mutate({ mutation: disableTwoFactorMeAccountMutation, variables: proof })
    .pipe(map((result) => result.data?.iamDisableTwoFactorMeAccount ?? false));
}

/** Administrator reset: clears the account's 2FA state so the user enrols again. */
export function mutateResetTwoFactorAccount(id: string): Observable<boolean> {
  return inject(Apollo)
    .mutate({ mutation: resetTwoFactorAccountMutation, variables: { id } })
    .pipe(map((result) => result.data?.iamResetTwoFactorAccount ?? false));
}
