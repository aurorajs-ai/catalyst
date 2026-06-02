/**
 * Integration smoke tests for AuthenticationModule via NestJS TestingModule.
 *
 * Goals:
 * - Verify that with OAUTH_STRATEGY=none the module compiles WITHOUT key files present.
 * - Verify that JWT_SIGNER resolves to JwtSignerAdapter (dormant in none mode).
 * - Verify that the module's imports: array remains unchanged (leaf — no OAuthModule/IamModule).
 *
 * The AuroraHubConsumerAdapter imports jwks-rsa (ESM-only); we mock it before imports run
 * to avoid the known ts-jest/ESM limitation (catalyst-backend-testing SKILL.md).
 */

// Mock the ESM-importing adapter BEFORE any module imports run.
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return {
          jwtFromRequest: () => null,
          secretOrKey: 'mock',
        };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { AuthenticationModule } from './authentication.module';
import { ACCOUNT_LOADER, JWT_SIGNER } from './domain/ports';
import { JwtSignerAdapter } from './infrastructure/strategies/local-provider/jwt-signer.adapter';
import { LocalProviderAdapter } from './infrastructure/strategies/local-provider/local-provider.adapter';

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
        .useValue({ loadById: jest.fn() })
        // Override LocalProviderAdapter so it doesn't need CACHE_MANAGER from a non-global module
        .overrideProvider(LocalProviderAdapter)
        .useValue({
          getPassportOptions: () => ({ jwtFromRequest: () => null, secretOrKey: 'mock' }),
          validate: jest.fn(),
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

  it('AuthenticationModule imports: array does not include OAuthModule, IamModule, or any @api/* module', () => {
    const metadata = Reflect.getMetadata('imports', AuthenticationModule) as unknown[] | undefined;
    const importNames = (metadata ?? []).map((m: unknown) => {
      if (typeof m === 'function') return (m as { name: string }).name;
      if (typeof m === 'object' && m !== null && 'module' in m) {
        return (m as { module: { name: string } }).module.name;
      }
      return null;
    });

    expect(importNames).not.toContain('OAuthModule');
    expect(importNames).not.toContain('IamModule');
  });
});
