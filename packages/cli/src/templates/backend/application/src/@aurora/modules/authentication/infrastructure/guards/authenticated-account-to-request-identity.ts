import { REQUEST_CONTEXT_ACTOR_KIND, type RequestContextIdentity } from '@aurorajs.dev/core-back';
import type { AuthenticatedAccount } from '../../domain/ports/account-loader.port.js';

/**
 * Builds the request-context identity of an authenticated account: the account is the actor, its
 * `impersonatedBy` the impersonator and its `dTenants` the tenants. Shared by the authentication
 * guard and the voice gateway so both write the same shape.
 */
export function authenticatedAccountToRequestIdentity(
  account: Pick<AuthenticatedAccount, 'id' | 'impersonatedBy' | 'dTenants'>,
): RequestContextIdentity {
  return {
    actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, id: account.id },
    impersonatedBy: account.impersonatedBy,
    tenants: [...account.dTenants],
  };
}
