/**
 * Integration smoke tests for AuthenticationModule via NestJS TestingModule.
 *
 * Goals:
 * - Verify that with OAUTH_STRATEGY=none the module compiles WITHOUT key files present.
 * - Verify that JWT_SIGNER resolves to JwtSignerAdapter (dormant in none mode).
 * - Verify that the module's imports: array remains unchanged (leaf — no OAuthModule/IamModule).
 * - Verify that the module's local ACCOUNT_LOADER / ACCESS_TOKEN_STATE_READER bindings are
 *   exactly the ones the `@config/authentication` composition point declares, and that when it
 *   declares any (no `identity`) the module boots by itself — no IAM module, no override needed.
 *
 */

import { authenticationLocalProviders } from '@config/authentication/index.js';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { AuthenticationModule } from './authentication.module.js';
import {
  ACCESS_TOKEN_STATE_READER,
  ACCOUNT_LOADER,
  BROWSER_SESSION_RESOLVER,
  HUB_SESSION_MANAGER,
  JWT_SIGNER,
} from './domain/ports/index.js';
import { AccessTokenLivenessService } from './infrastructure/strategies/access-token-liveness.service.js';
import { BrowserSessionCredentialService } from './infrastructure/strategies/browser-session-credential.service.js';
import { AnonymousAccountLoaderAdapter } from './infrastructure/strategies/local-provider/anonymous-account-loader.adapter.js';
import { JwtSignerAdapter } from './infrastructure/strategies/local-provider/jwt-signer.adapter.js';
import { LocalProviderAdapter } from './infrastructure/strategies/local-provider/local-provider.adapter.js';

// ── Source-repo tests (with explicit ACCOUNT_LOADER override) ─────────────────
// These represent the full-install (with IAM bridge) scenario.

describe('AuthenticationModule — none mode integration', () => {
  function buildModule(): ReturnType<typeof Test.createTestingModule> {
    return (
      Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({ isGlobal: true }),
          // CacheModule provides CACHE_MANAGER which LocalProviderAdapter injects
          CacheModule.register({ isGlobal: true }),
          PassportModule.register({ defaultStrategy: 'jwt' }),
          AuthenticationModule,
        ],
      })
        .overrideProvider(ACCOUNT_LOADER)
        .useValue({ loadById: vi.fn() })
        // Override LocalProviderAdapter and the credential checks so none needs CACHE_MANAGER, the
        // access-token state reader or the browser-session resolver from a non-global module
        .overrideProvider(BrowserSessionCredentialService)
        .useValue({ authenticate: vi.fn() })
        .overrideProvider(AccessTokenLivenessService)
        .useValue({ assertLive: vi.fn() })
        .overrideProvider(LocalProviderAdapter)
        .useValue({
          getPassportOptions: () => ({ jwtFromRequest: () => null, secretOrKey: 'mock' }),
          validate: vi.fn(),
        })
    );
  }

  it('compiles successfully with OAUTH_STRATEGY=none and no key files present', async () => {
    process.env.OAUTH_STRATEGY = 'none';

    const builder = buildModule();
    const module = await builder.compile();

    expect(module).toBeDefined();

    delete process.env.OAUTH_STRATEGY;
  });

  it('JWT_SIGNER resolves to JwtSignerAdapter (dormant signer) when mode is none', async () => {
    process.env.OAUTH_STRATEGY = 'none';

    const builder = buildModule();
    const module = await builder.compile();

    const signer = module.get(JWT_SIGNER);
    expect(signer).toBeInstanceOf(JwtSignerAdapter);

    delete process.env.OAUTH_STRATEGY;
  });

  it('HUB_SESSION_MANAGER resolves to JwtSignerAdapter (same adapter, separate token)', async () => {
    process.env.OAUTH_STRATEGY = 'none';

    const builder = buildModule();
    const module = await builder.compile();

    const hubManager = module.get(HUB_SESSION_MANAGER);
    expect(hubManager).toBeInstanceOf(JwtSignerAdapter);

    delete process.env.OAUTH_STRATEGY;
  });

  it('compiles successfully with OAUTH_STRATEGY=aurora-hub and no key files present', async () => {
    // Reproduces the production crash: a satellite app sets OAUTH_STRATEGY=aurora-hub and
    // provides no local RSA key files. The module MUST compile without ENOENT errors.
    process.env.OAUTH_STRATEGY = 'aurora-hub';
    // The aurora-hub adapter refuses to boot without an application code; set it here so the
    // test does not depend on the developer's untracked .env.
    const previousApplicationCode = process.env.OAUTH_APPLICATION_CODE;
    process.env.OAUTH_APPLICATION_CODE = 'test-application';
    // Point the key paths at guaranteed-missing files so this test stays discriminating even
    // in a dev env where ./.keys/ exists: reverting the dormant guard makes JwtSignerAdapter's
    // constructor readFileSync the private key → ENOENT, failing module compilation.
    process.env.OAUTH_PRIVATE_KEY_PATH = '/nonexistent/aurora-hub-test-private.key';
    process.env.OAUTH_PUBLIC_KEY_PATH = '/nonexistent/aurora-hub-test-public.key';

    const builder = buildModule();
    const module = await builder.compile();

    expect(module).toBeDefined();

    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    if (previousApplicationCode === undefined) {
      delete process.env.OAUTH_APPLICATION_CODE;
    } else {
      process.env.OAUTH_APPLICATION_CODE = previousApplicationCode;
    }
  });

  it('exports the two credential checks that the WebSocket gateways call', () => {
    const exported = Reflect.getMetadata('exports', AuthenticationModule) as unknown[];

    expect(exported).toEqual(
      expect.arrayContaining([AccessTokenLivenessService, BrowserSessionCredentialService]),
    );
  });

  it('AuthenticationModule imports only PassportModule (HR-MODGRAPH-001)', () => {
    const metadata = Reflect.getMetadata('imports', AuthenticationModule) as { module: unknown }[];

    expect(metadata).toHaveLength(1);
    expect(metadata[0].module).toBe(PassportModule);
  });
});

// ── Local defaults come from the composition point ─────────────────────────────
// `@config/authentication` selects them per project: the scaffold (no identity) declares an
// anonymous ACCOUNT_LOADER and null ACCESS_TOKEN_STATE_READER and BROWSER_SESSION_RESOLVER, a project with identity declares
// none. NestJS is MODULE-WINS (nestjs-provider-precedence.spec.ts): a binding inside this module
// shadows the @Global BridgesModule's IAM bridge, so with identity the module must carry none.

const BOUND_TOKENS = [ACCOUNT_LOADER, ACCESS_TOKEN_STATE_READER, BROWSER_SESSION_RESOLVER];

function boundTokens(providers: unknown[]): unknown[] {
  return providers
    .filter((p): p is { provide: unknown } => typeof p === 'object' && p !== null && 'provide' in p)
    .map((p) => p.provide)
    .filter((token) => BOUND_TOKENS.includes(token as symbol));
}

describe('AuthenticationModule — local defaults of the composition point', () => {
  const providers = Reflect.getMetadata('providers', AuthenticationModule) as unknown[];

  it('carries every local provider the composition point declares', () => {
    for (const provider of authenticationLocalProviders) {
      expect(providers).toContain(provider);
    }
  });

  it('binds the tokens with a local default only when the composition point does', () => {
    expect(boundTokens(providers)).toEqual(boundTokens(authenticationLocalProviders));
  });

  describe.skipIf(authenticationLocalProviders.length === 0)('scaffold (no identity)', () => {
    beforeEach(() => {
      process.env.OAUTH_STRATEGY = 'none';
    });

    afterEach(() => {
      delete process.env.OAUTH_STRATEGY;
    });

    async function buildRealModule() {
      return Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({ isGlobal: true }),
          CacheModule.register({ isGlobal: true }),
          AuthenticationModule,
        ],
      }).compile();
    }

    it('boots on its own, with no ACCOUNT_LOADER override', async () => {
      const moduleRef = await buildRealModule();

      expect(moduleRef.get(LocalProviderAdapter)).toBeInstanceOf(LocalProviderAdapter);
    });

    it('resolves ACCOUNT_LOADER to the anonymous adapter', async () => {
      const moduleRef = await buildRealModule();

      expect(moduleRef.get(ACCOUNT_LOADER)).toBeInstanceOf(AnonymousAccountLoaderAdapter);
    });
  });
});
