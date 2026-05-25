import type { Provider } from '@nestjs/common';
import { AUTHENTICATION_STRATEGY, type IAuthenticationStrategy } from '../../domain/ports';
import { AuroraHubConsumerAdapter } from '../strategies/aurora-hub/aurora-hub-consumer.adapter';
import { LocalProviderAdapter } from '../strategies/local-provider/local-provider.adapter';

/**
 * Authentication strategy registry. To add a new strategy (e.g. an OIDC external consumer
 * for Phase 3 — Keycloak, Auth0, Azure AD), follow these four steps:
 *
 *   1. Create the adapter under `infrastructure/strategies/<name>/<name>.adapter.ts`
 *      implementing `IAuthenticationStrategy`. The adapter's `getPassportOptions()` is
 *      called once at boot when this strategy is selected; `validate(req, payload)` runs
 *      per request and must return the same `AuthenticatedAccount` shape that
 *      `AuroraHubConsumerAdapter` produces (downstream guards expect it).
 *   2. Add the adapter class to the `inject` array below.
 *   3. Add a new `if (requested === '<name>')` branch in `useFactory` before the throw.
 *   4. Add the value to `VALID_STRATEGIES` (this controls the error message and any future
 *      runtime validation).
 *
 * The adapter MUST be registered as a provider in `AuthenticationModule` (see the
 * `providers` array there). If the new adapter has cross-BC dependencies (e.g. an IAM
 * service), follow the `catalyst-cross-bounded-context-ports` skill: declare a port in
 * `domain/ports/`, an adapter under `@bridges/<supplier-bc>/`, and a bridge provider in
 * `BridgesModule`.
 */

const DEFAULT_STRATEGY = 'aurora-hub';

const VALID_STRATEGIES = ['aurora-hub', 'local-provider'] as const;

export const authenticationStrategyProvider: Provider = {
  provide: AUTHENTICATION_STRATEGY,
  useFactory: (
    auroraHubAdapter: AuroraHubConsumerAdapter,
    localProviderAdapter: LocalProviderAdapter,
  ): IAuthenticationStrategy => {
    const requested = process.env.OAUTH_STRATEGY?.trim() || DEFAULT_STRATEGY;

    if (requested === 'aurora-hub') {
      return auroraHubAdapter;
    }

    if (requested === 'local-provider') {
      return localProviderAdapter;
    }

    throw new Error(
      `Invalid OAUTH_STRATEGY="${requested}". Valid values: ${VALID_STRATEGIES.join(', ')}.`,
    );
  },
  inject: [AuroraHubConsumerAdapter, LocalProviderAdapter],
};
