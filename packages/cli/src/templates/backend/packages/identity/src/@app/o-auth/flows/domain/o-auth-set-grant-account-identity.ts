import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';

/**
 * Makes the account a token grant has just authenticated the actor of the request context.
 * `POST /o-auth/token` is public, so no guard does it, and the `dPermissions` refresh that
 * issuance triggers would otherwise be audited with no actor.
 *
 * Call it only AFTER the grant's credential is fully validated (refresh token, or code + PKCE +
 * single-use consume) and with the account id the credential names, never one taken from the
 * request. Tenants stay empty: they are not known before the account is loaded.
 *
 * @rule BR-IAM-ACCOUNT-007
 */
export function oAuthSetGrantAccountIdentity(accountId: string): void {
  RequestContext.setIdentity({
    actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, id: accountId },
    impersonatedBy: null,
    tenants: [],
  });
}
