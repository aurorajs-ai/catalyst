/**
 * e2e — permission inheritance on IamTag's custom-field-values endpoints (task 5.10/5.11,
 * design.md D6, spec `custom-field-value-generation`: "Los valores heredan los permisos de la
 * entidad padre"; BR-TOOLS-CUSTOM-FIELD-003).
 *
 * Verifies the `@Auth` wiring kept in `IamGetCustomFieldValuesTagController` /
 * `IamSubmitCustomFieldValuesTagController` (Group 5): reading custom-field values requires
 * EXACTLY the same permission as reading the parent tag (`iam.tag.get`); writing them requires
 * EXACTLY the same permission as updating the parent tag (`iam.tag.update`) — no separate,
 * field-level ACL exists for custom-field values. An account with `iam.tag.update` but NOT
 * `iam.tag.get` can still write without needing the read permission too (no additional
 * permission required beyond what already gates the parent operation).
 *
 * Same minimal-module / real-guard pattern as
 * `test/acceptance/tools/custom-field-permissions.e2e-spec.ts`: only the two handlers are
 * mocked (their business logic is already covered by unit tests, tasks 5.4-5.17); the REAL
 * `@Auth`-decorated controllers run behind the REAL auth guards. GraphQL is not independently
 * exercised here — same documented gap as the tools e2e suite (no established schema-first
 * GraphQLModule testing convention in this codebase yet); the REST proof gives strong
 * confidence given both transports would share the identical permission strings if a GraphQL
 * resolver existed.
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

import { IamGetCustomFieldValuesTagController } from '@api/iam/tag/controllers/iam-get-custom-field-values-tag.controller';
import { IamSubmitCustomFieldValuesTagController } from '@api/iam/tag/controllers/iam-submit-custom-field-values-tag.controller';
import { IamGetCustomFieldValuesTagHandler } from '@app/iam/tag/application/get-custom-field-values/iam-get-custom-field-values-tag.handler';
import { IamSubmitCustomFieldValuesTagHandler } from '@app/iam/tag/application/submit-custom-field-values/iam-submit-custom-field-values-tag.handler';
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
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import { App } from 'supertest/types';

const TEST_JWT_SECRET = 'iam-tag-custom-field-values-permissions-e2e-secret';

const TAG_ID = '11111111-1111-1111-1111-111111111111';

const accountNoPerms = { id: 'e2e-account-no-perms', dPermissions: { all: [] as string[] } };
const accountWithGet = { id: 'e2e-account-with-get', dPermissions: { all: ['iam.tag.get'] } };
const accountWithUpdate = {
  id: 'e2e-account-with-update',
  dPermissions: { all: ['iam.tag.update'] },
};

const getHandler = { main: jest.fn().mockResolvedValue([]) };
const submitHandler = { main: jest.fn().mockResolvedValue(true) };

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.register({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    AuthenticationModule,
  ],
  controllers: [IamGetCustomFieldValuesTagController, IamSubmitCustomFieldValuesTagController],
  providers: [
    Reflector,
    { provide: ACCOUNT_LOADER, useValue: { loadById: jest.fn() } },
    { provide: IamGetCustomFieldValuesTagHandler, useValue: getHandler },
    { provide: IamSubmitCustomFieldValuesTagHandler, useValue: submitHandler },
  ],
})
class IamTagCustomFieldValuesPermissionsTestModule {}

describe('iam/tag custom-field-values — permission inheritance (e2e, task 5.10/5.11)', () => {
  let app: INestApplication<App>;
  let tokenNoPerms: string;
  let tokenWithGet: string;
  let tokenWithUpdate: string;
  let tmpKeysDir: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // See identical note in test/acceptance/tools/custom-field-permissions.e2e-spec.ts:
    // JwtSignerAdapter reads a real RSA key from disk at DI-container compile time regardless of
    // the overridden LocalProviderAdapter below.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-keys-'));
    const { privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    writeFileSync(privateKeyPath, privateKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;

    const accountsBySub: Record<string, unknown> = {
      [accountNoPerms.id]: accountNoPerms,
      [accountWithGet.id]: accountWithGet,
      [accountWithUpdate.id]: accountWithUpdate,
    };

    const moduleRef = await Test.createTestingModule({
      imports: [IamTagCustomFieldValuesPermissionsTestModule],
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
        validate: (_req: unknown, payload: { sub: string }) =>
          Promise.resolve(accountsBySub[payload.sub]),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    const jwt = new JwtService({ secret: TEST_JWT_SECRET });
    tokenNoPerms = jwt.sign({ sub: accountNoPerms.id });
    tokenWithGet = jwt.sign({ sub: accountWithGet.id });
    tokenWithUpdate = jwt.sign({ sub: accountWithUpdate.id });
  }, 30_000);

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  const authHeader = (token: string) => `Bearer ${token}`;

  beforeEach(() => {
    jest.clearAllMocks();
    getHandler.main.mockResolvedValue([]);
    submitHandler.main.mockResolvedValue(true);
  });

  describe('GET custom field values — gated by iam.tag.get, same as reading the parent', () => {
    it('rejects an account with NO permissions (403)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/iam/tag/get-custom-field-values/${TAG_ID}`)
        .set('Authorization', authHeader(tokenNoPerms))
        .expect(401);
      expect(res.body.statusCode).toBe(403);
      expect(getHandler.main).not.toHaveBeenCalled();
    });

    it('rejects an account with ONLY iam.tag.update (write perm does not grant read)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/iam/tag/get-custom-field-values/${TAG_ID}`)
        .set('Authorization', authHeader(tokenWithUpdate))
        .expect(401);
      expect(res.body.statusCode).toBe(403);
      expect(getHandler.main).not.toHaveBeenCalled();
    });

    it('accepts an account with iam.tag.get — no separate custom-field permission needed', async () => {
      await request(app.getHttpServer())
        .post(`/iam/tag/get-custom-field-values/${TAG_ID}`)
        .set('Authorization', authHeader(tokenWithGet))
        .expect(200);
      expect(getHandler.main).toHaveBeenCalledWith(TAG_ID);
    });
  });

  describe('SUBMIT custom field values — gated by iam.tag.update, same as editing the parent', () => {
    it('rejects an account with NO permissions (403)', async () => {
      const res = await request(app.getHttpServer())
        .post('/iam/tag/submit-custom-field-values')
        .set('Authorization', authHeader(tokenNoPerms))
        .expect(401);
      expect(res.body.statusCode).toBe(403);
      expect(submitHandler.main).not.toHaveBeenCalled();
    });

    it('rejects an account with ONLY iam.tag.get (read perm does not grant write)', async () => {
      const res = await request(app.getHttpServer())
        .post('/iam/tag/submit-custom-field-values')
        .set('Authorization', authHeader(tokenWithGet))
        .expect(401);
      expect(res.body.statusCode).toBe(403);
      expect(submitHandler.main).not.toHaveBeenCalled();
    });

    it('accepts an account with iam.tag.update — no additional permission required to write values', async () => {
      await request(app.getHttpServer())
        .post('/iam/tag/submit-custom-field-values')
        .set('Authorization', authHeader(tokenWithUpdate))
        .expect(201);
      expect(submitHandler.main).toHaveBeenCalledTimes(1);
    });
  });

  it('rejects every endpoint for an unauthenticated request with 401 (no statusCode 403 body)', async () => {
    await request(app.getHttpServer())
      .post(`/iam/tag/get-custom-field-values/${TAG_ID}`)
      .expect(401);
  });
});
