/**
 * e2e smoke — gap-finder engine compute endpoint auth chain (add-gap-finder-engine, 7.4).
 *
 * Verifies the REAL `GapFinderComputeStudyController` behind the REAL auth guards:
 *   - POST /gap-finder/engine/compute without a token       → 401 (authentication).
 *   - POST with a valid token but WITHOUT gapFinder.engine.create
 *       → HTTP 401 with body statusCode 403 (permission denial — the project's documented
 *         mapping: AuthorizationPermissionsGuard throws UnauthorizedException carrying
 *         statusCode 403; see test/acceptance/authentication/authentication-none-mode.e2e-spec.ts).
 *
 * Minimal module (no database, no full AppModule): the composite ComputeStudyHandler is
 * mocked — the compute flow itself was already proven by unit tests (block 7.1); this suite
 * only exercises the NEW permission. JWT path: OAUTH_STRATEGY=local-provider with the adapter
 * overridden to a deterministic HS256 secret, so a real bearer token flows through passport-jwt
 * (same pattern as test/acceptance/gap-finder/ingestion.e2e-spec.ts).
 */

// Mock ESM-importing module BEFORE imports (jwks-rsa ESM blocker — project memory).
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import { GapFinderComputeStudyController } from '@api/gap-finder/engine';
import { ComputeStudyHandler } from '@app/gap-finder/engine';
import { AuthenticationModule } from '@aurora/modules/authentication/authentication.module';
import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter';
import { CacheModule } from '@nestjs/cache-manager';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import { App } from 'supertest/types';

const TEST_JWT_SECRET = 'gap-finder-engine-e2e-secret';

/** Account WITHOUT gapFinder.engine.create — drives the 403 branch. */
const accountWithoutPermission = {
  id: 'e2e-account-no-perms',
  dPermissions: { all: ['gapFinder.company.get'] },
};

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.register({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    AuthenticationModule,
  ],
  controllers: [GapFinderComputeStudyController],
  providers: [
    Reflector,
    { provide: ACCOUNT_LOADER, useValue: { loadById: jest.fn() } },
    { provide: ComputeStudyHandler, useValue: { main: jest.fn() } },
  ],
})
class EngineTestModule {}

describe('gap-finder engine compute endpoint auth (e2e)', () => {
  let app: INestApplication<App>;
  let tokenWithoutPermission: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    const moduleRef = await Test.createTestingModule({
      imports: [EngineTestModule],
    })
      .overrideProvider(ACCOUNT_LOADER)
      .useValue({ loadById: jest.fn() })
      .overrideProvider(LocalProviderAdapter)
      .useValue({
        getPassportOptions: () => ({
          jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
          passReqToCallback: true,
          secretOrKey: TEST_JWT_SECRET,
        }),
        validate: () => Promise.resolve(accountWithoutPermission),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    tokenWithoutPermission = new JwtService({ secret: TEST_JWT_SECRET }).sign({
      sub: accountWithoutPermission.id,
    });
  });

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    await app.close();
  });

  // NOTE: no request body is sent — the guards reject before the handler reads it, and the
  // e2e harness's `mime` mock (jest-e2e moduleNameMapper) breaks superagent JSON serialization.

  it('rejects an unauthenticated request with 401', async () => {
    await request(app.getHttpServer()).post('/gap-finder/engine/compute').expect(401);
  });

  it('rejects an authenticated account lacking gapFinder.engine.create with statusCode 403', async () => {
    const res = await request(app.getHttpServer())
      .post('/gap-finder/engine/compute')
      .set('Authorization', `Bearer ${tokenWithoutPermission}`)
      .expect(401); // NestJS maps UnauthorizedException → 401; the body carries the 403 semantics.

    expect(res.body.statusCode).toBe(403);
  });
});
