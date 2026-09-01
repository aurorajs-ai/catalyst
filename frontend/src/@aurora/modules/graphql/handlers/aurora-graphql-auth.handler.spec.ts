/**
 * `aurora-graphql-auth.handler.ts` now owns ONLY the Basic-credentials header (design.md
 * Decision 2 / task 5.6): `tryRefresh`, `handleUnauthorized` and `handleImpersonationExpiry` moved
 * to `SessionRecoveryCoordinatorService`. That coordinator's single-flight / decision / notice
 * behavior is tested in `session-recovery-coordinator.service.spec.ts`; the coordinator's wiring
 * into the REAL Apollo link chain (lazy `Injector` resolution, generation stamping, retry vs
 * terminate) is tested in `apollo.factory.spec.ts`.
 */
import '@angular/compiler';
import {
  auroraGraphqlAuthHandler,
  auroraGraphqlAuthHandlerFactory,
} from './aurora-graphql-auth.handler';

describe('auroraGraphqlAuthHandler — getAuthorizationHeader', () => {
  it('returns a Basic header for client-authenticated operations', async () => {
    expect(await auroraGraphqlAuthHandler.getAuthorizationHeader('oAuthCreateToken')).toMatch(
      /^Basic /,
    );
    expect(await auroraGraphqlAuthHandler.getAuthorizationHeader('oAuthRevokeToken')).toMatch(
      /^Basic /,
    );
  });

  it('returns null for user/Bearer operations', async () => {
    expect(await auroraGraphqlAuthHandler.getAuthorizationHeader('iamPaginateUsers')).toBeNull();
    expect(await auroraGraphqlAuthHandler.getAuthorizationHeader(null)).toBeNull();
  });
});

describe('auroraGraphqlAuthHandlerFactory', () => {
  it('returns the same Basic-credentials-only handler, without requiring DI', async () => {
    const handler = auroraGraphqlAuthHandlerFactory();
    expect(await handler.getAuthorizationHeader('oAuthCreateToken')).toMatch(/^Basic /);
    expect(await handler.getAuthorizationHeader('iamPaginateUsers')).toBeNull();
  });
});
