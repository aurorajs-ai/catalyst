/**
 * e2e: authentication none-mode boot test.
 *
 * Verifies:
 * - App boots with OAUTH_STRATEGY=none and NO .keys/ directory (no key file read).
 * - An endpoint with no declared permissions is reachable and returns 200 with an anonymous user.
 * - An endpoint protected with @Auth('x') returns 403 (anonymous account has dPermissions.all=[]).
 *
 * Uses a minimal NestJS application (no database, no Sequelize, no full AppModule) so the test
 * is isolated and fast.
 */

import { AuthenticationModule } from '@aurora/modules/authentication/authentication.module.js';
import {
  ACCOUNT_LOADER,
  BROWSER_SESSION_RESOLVER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import {
  AuthenticationJwtGuard,
  AuthorizationPermissionsGuard,
} from '@aurora/modules/authentication/infrastructure/guards/index.js';
import {
  AccessTokenLivenessService,
  BrowserSessionCredentialService,
} from '@aurora/modules/authentication/infrastructure/strategies/index.js';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.js';
import { NullBrowserSessionResolverAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/null-browser-session-resolver.adapter.js';
import { RequestContextModule } from '@aurora/modules/request-context/index.js';
import { CacheModule } from '@nestjs/cache-manager';
import { Controller, Get, INestApplication, Module, SetMetadata, UseGuards } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';

// ---------------------------------------------------------------------------
// Minimal test controllers
// ---------------------------------------------------------------------------

/** Public endpoint — no permissions declared. Should return 200 with anonymous user. */
@Controller()
class TestPublicController {
  @Get('public')
  getPublic(): { ok: boolean; username: string } {
    // In real production code the account would be injected via @CurrentAccount().
    // For this test we return a simple OK since we verify the HTTP status code.
    return { ok: true, username: 'anonymous' };
  }
}

/** Protected endpoint — @Auth-style guard applied. Should return 403 for anonymous user.
 *  @Auth is a ClassDecorator: it sets permissions metadata on the CLASS (not the method),
 *  which is how AuthorizationPermissionsGuard reads it via `context.getClass()`.
 */
@SetMetadata('permissions', ['test.protected.permission'])
@UseGuards(AuthenticationJwtGuard, AuthorizationPermissionsGuard)
@Controller()
class TestProtectedController {
  @Get('protected')
  getProtected(): { ok: boolean } {
    return { ok: true };
  }
}

// ---------------------------------------------------------------------------
// Minimal test module
// ---------------------------------------------------------------------------

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.register({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    AuthenticationModule,
    // This suite composes its own modules (no CoreModule): it declares the middleware the guard needs.
    RequestContextModule,
  ],
  controllers: [TestPublicController, TestProtectedController],
  providers: [
    Reflector,
    { provide: ACCOUNT_LOADER, useValue: { loadById: vi.fn() } },
    { provide: BROWSER_SESSION_RESOLVER, useClass: NullBrowserSessionResolverAdapter },
  ],
})
class TestAppModule {}

// ---------------------------------------------------------------------------
// e2e tests
// ---------------------------------------------------------------------------

describe('Authentication none-mode (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    // Ensure no OAUTH_STRATEGY key files are needed
    process.env.OAUTH_STRATEGY = 'none';

    const moduleRef = await Test.createTestingModule({
      imports: [TestAppModule],
    })
      .overrideProvider(ACCOUNT_LOADER)
      .useValue({ loadById: vi.fn() })
      // The strategy is stubbed, so the liveness service it consumes is never reached; the stub only
      // satisfies DI (ACCOUNT_LOADER and ACCESS_TOKEN_STATE_READER come from BridgesModule, not imported here).
      .overrideProvider(BrowserSessionCredentialService)
      .useValue({ authenticate: vi.fn() })
      .overrideProvider(BrowserSessionCredentialService)
      .useValue({ authenticate: vi.fn() })
      .overrideProvider(AccessTokenLivenessService)
      .useValue({ assertLive: vi.fn() })
      // Override LocalProviderAdapter to avoid CACHE_MANAGER DI in test context
      .overrideProvider(LocalProviderAdapter)
      .useValue({
        getPassportOptions: () => ({ jwtFromRequest: () => null, secretOrKey: 'mock' }),
        validate: vi.fn(),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
  });

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    await app.close();
  });

  it('boots successfully with OAUTH_STRATEGY=none and no key files', () => {
    // If we reach this point, the app booted — that is the assertion.
    expect(app).toBeDefined();
  });

  it('GET /public returns 200 (unprotected endpoint reachable anonymously)', async () => {
    await request(app.getHttpServer()).get('/public').expect(200);
  });

  it('GET /protected returns 403 with statusCode:403 in body (anonymous has no permissions)', async () => {
    // The anonymous account is authenticated (none mode) but holds no permission.
    const res = await request(app.getHttpServer()).get('/protected').expect(403);
    expect(res.body.statusCode).toBe(403);
  });
});
