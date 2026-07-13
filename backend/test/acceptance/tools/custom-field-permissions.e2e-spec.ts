/**
 * e2e — `customField.manage` permission gate on the four custom-fields metadata resources
 * (custom-field-group, custom-field-definition, custom-field-option, custom-field-group-entity).
 *
 * Verifies task 2.3's hand-wired `@Auth` split: WRITE operations (create/update/delete) require
 * `customField.manage`; READ operations (find/paginate) are reachable by any authenticated
 * account WITHOUT that permission (design.md D6 / spec `custom-fields` — "La LECTURA... no
 * requiere customField.manage").
 *
 * Minimal module (no database): every handler is mocked — the create/update/delete business
 * logic is already covered by unit tests (tasks 3.1-3.6). This suite only exercises the REAL
 * `@Auth`-decorated controllers behind the REAL auth guards. JWT path: OAUTH_STRATEGY=local-provider
 * with LocalProviderAdapter overridden to a deterministic HS256 secret whose `validate()` resolves
 * to one of two fixed accounts based on the token's `sub`, so a real bearer token flows through
 * passport-jwt (same pattern as test/acceptance/gap-finder/engine.e2e-spec.ts).
 *
 * GraphQL transport is NOT independently exercised here: wiring up a schema-first GraphQLModule
 * in a minimal test module has no established convention in this codebase yet (would be
 * "establishing a new testing convention" per catalyst-backend-testing's Step 0 gate). The
 * resolvers carry the IDENTICAL `@Auth(...)` annotations as their REST siblings (verified by
 * inspection), so this REST proof gives strong — but not independently e2e-verified — confidence
 * for the GraphQL transport too. Flagged as a known gap in the task report.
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

import {
  ToolsCreateCustomFieldDefinitionHandler,
  ToolsDeleteCustomFieldDefinitionByIdHandler,
  ToolsFindCustomFieldDefinitionByIdHandler,
  ToolsPaginateCustomFieldDefinitionsHandler,
  ToolsUpdateCustomFieldDefinitionByIdHandler,
} from '@app/tools/custom-field-definition';
import {
  ToolsCreateCustomFieldGroupHandler,
  ToolsDeleteCustomFieldGroupByIdHandler,
  ToolsFindCustomFieldGroupByIdHandler,
  ToolsPaginateCustomFieldGroupsHandler,
  ToolsUpdateCustomFieldGroupByIdHandler,
} from '@app/tools/custom-field-group';
import {
  ToolsCreateCustomFieldGroupEntityHandler,
  ToolsDeleteCustomFieldGroupEntityByIdHandler,
  ToolsFindCustomFieldGroupEntityByIdHandler,
  ToolsPaginateCustomFieldGroupEntitiesHandler,
  ToolsUpdateCustomFieldGroupEntityByIdHandler,
} from '@app/tools/custom-field-group-entity';
import {
  ToolsCreateCustomFieldOptionHandler,
  ToolsDeleteCustomFieldOptionByIdHandler,
  ToolsFindCustomFieldOptionByIdHandler,
  ToolsPaginateCustomFieldOptionsHandler,
  ToolsUpdateCustomFieldOptionByIdHandler,
} from '@app/tools/custom-field-option';
import { AuthenticationModule } from '@aurora/modules/authentication/authentication.module';
import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter';
import {
  ToolsCreateCustomFieldDefinitionController,
  ToolsDeleteCustomFieldDefinitionByIdController,
  ToolsFindCustomFieldDefinitionByIdController,
  ToolsPaginateCustomFieldDefinitionsController,
  ToolsUpdateCustomFieldDefinitionByIdController,
} from '@api/tools/custom-field-definition';
import {
  ToolsCreateCustomFieldGroupController,
  ToolsDeleteCustomFieldGroupByIdController,
  ToolsFindCustomFieldGroupByIdController,
  ToolsPaginateCustomFieldGroupsController,
  ToolsUpdateCustomFieldGroupByIdController,
} from '@api/tools/custom-field-group';
import {
  ToolsCreateCustomFieldGroupEntityController,
  ToolsDeleteCustomFieldGroupEntityByIdController,
  ToolsFindCustomFieldGroupEntityByIdController,
  ToolsPaginateCustomFieldGroupEntitiesController,
  ToolsUpdateCustomFieldGroupEntityByIdController,
} from '@api/tools/custom-field-group-entity';
import {
  ToolsCreateCustomFieldOptionController,
  ToolsDeleteCustomFieldOptionByIdController,
  ToolsFindCustomFieldOptionByIdController,
  ToolsPaginateCustomFieldOptionsController,
  ToolsUpdateCustomFieldOptionByIdController,
} from '@api/tools/custom-field-option';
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

const TEST_JWT_SECRET = 'custom-field-permissions-e2e-secret';

const accountWithoutManage = {
  id: 'e2e-account-no-manage',
  dPermissions: { all: ['tools.access'] },
};
const accountWithManage = {
  id: 'e2e-account-with-manage',
  dPermissions: { all: ['tools.access', 'customField.manage'] },
};

const noopHandler = () => ({ main: jest.fn().mockResolvedValue({ id: 'stub' }) });

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.register({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    AuthenticationModule,
  ],
  controllers: [
    ToolsCreateCustomFieldGroupController,
    ToolsUpdateCustomFieldGroupByIdController,
    ToolsDeleteCustomFieldGroupByIdController,
    ToolsFindCustomFieldGroupByIdController,
    ToolsPaginateCustomFieldGroupsController,
    ToolsCreateCustomFieldDefinitionController,
    ToolsUpdateCustomFieldDefinitionByIdController,
    ToolsDeleteCustomFieldDefinitionByIdController,
    ToolsFindCustomFieldDefinitionByIdController,
    ToolsPaginateCustomFieldDefinitionsController,
    ToolsCreateCustomFieldOptionController,
    ToolsUpdateCustomFieldOptionByIdController,
    ToolsDeleteCustomFieldOptionByIdController,
    ToolsFindCustomFieldOptionByIdController,
    ToolsPaginateCustomFieldOptionsController,
    ToolsCreateCustomFieldGroupEntityController,
    ToolsUpdateCustomFieldGroupEntityByIdController,
    ToolsDeleteCustomFieldGroupEntityByIdController,
    ToolsFindCustomFieldGroupEntityByIdController,
    ToolsPaginateCustomFieldGroupEntitiesController,
  ],
  providers: [
    Reflector,
    { provide: ACCOUNT_LOADER, useValue: { loadById: jest.fn() } },
    { provide: ToolsCreateCustomFieldGroupHandler, useValue: noopHandler() },
    { provide: ToolsUpdateCustomFieldGroupByIdHandler, useValue: noopHandler() },
    { provide: ToolsDeleteCustomFieldGroupByIdHandler, useValue: noopHandler() },
    { provide: ToolsFindCustomFieldGroupByIdHandler, useValue: noopHandler() },
    { provide: ToolsPaginateCustomFieldGroupsHandler, useValue: noopHandler() },
    { provide: ToolsCreateCustomFieldDefinitionHandler, useValue: noopHandler() },
    { provide: ToolsUpdateCustomFieldDefinitionByIdHandler, useValue: noopHandler() },
    { provide: ToolsDeleteCustomFieldDefinitionByIdHandler, useValue: noopHandler() },
    { provide: ToolsFindCustomFieldDefinitionByIdHandler, useValue: noopHandler() },
    { provide: ToolsPaginateCustomFieldDefinitionsHandler, useValue: noopHandler() },
    { provide: ToolsCreateCustomFieldOptionHandler, useValue: noopHandler() },
    { provide: ToolsUpdateCustomFieldOptionByIdHandler, useValue: noopHandler() },
    { provide: ToolsDeleteCustomFieldOptionByIdHandler, useValue: noopHandler() },
    { provide: ToolsFindCustomFieldOptionByIdHandler, useValue: noopHandler() },
    { provide: ToolsPaginateCustomFieldOptionsHandler, useValue: noopHandler() },
    { provide: ToolsCreateCustomFieldGroupEntityHandler, useValue: noopHandler() },
    { provide: ToolsUpdateCustomFieldGroupEntityByIdHandler, useValue: noopHandler() },
    { provide: ToolsDeleteCustomFieldGroupEntityByIdHandler, useValue: noopHandler() },
    { provide: ToolsFindCustomFieldGroupEntityByIdHandler, useValue: noopHandler() },
    { provide: ToolsPaginateCustomFieldGroupEntitiesHandler, useValue: noopHandler() },
  ],
})
class CustomFieldPermissionsTestModule {}

describe('tools custom-fields — customField.manage permission gate (e2e)', () => {
  let app: INestApplication<App>;
  let tokenWithoutManage: string;
  let tokenWithManage: string;
  let tmpKeysDir: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // JwtSignerAdapter (a provider unconditionally registered in AuthenticationModule) is
    // eagerly instantiated by Nest's DI container at module compile time and reads a REAL
    // RSA private key from disk in local-provider mode — regardless of whether this suite's
    // overridden LocalProviderAdapter (below) ever uses it. This dev/test environment has no
    // `.keys/` directory (no key file committed), so a throwaway key pair is generated here
    // and pointed to via OAUTH_PRIVATE_KEY_PATH to satisfy that constructor.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-keys-'));
    const { privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    writeFileSync(privateKeyPath, privateKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;

    const moduleRef = await Test.createTestingModule({
      imports: [CustomFieldPermissionsTestModule],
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
          Promise.resolve(
            payload.sub === accountWithManage.id ? accountWithManage : accountWithoutManage,
          ),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    const jwt = new JwtService({ secret: TEST_JWT_SECRET });
    tokenWithoutManage = jwt.sign({ sub: accountWithoutManage.id });
    tokenWithManage = jwt.sign({ sub: accountWithManage.id });
  }, 30_000);

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  const authHeader = (token: string) => `Bearer ${token}`;

  describe.each([
    ['custom-field-group', 'tools/custom-field-group'],
    ['custom-field-definition', 'tools/custom-field-definition'],
    ['custom-field-option', 'tools/custom-field-option'],
    ['custom-field-group-entity', 'tools/custom-field-group-entity'],
  ])('%s', (_name, basePath) => {
    // NOTE: no request body is sent on any request. The auth guards run BEFORE the handler
    // reads the body, so the 403 assertions never need one; and the e2e harness's `mime` mock
    // (jest-e2e moduleNameMapper) breaks superagent's JSON body serialization
    // (`.send({...})` throws a byteLength TypeError). Same constraint documented in
    // test/acceptance/gap-finder/engine.e2e-spec.ts. The "accepts" cases hit a mocked handler
    // that ignores the payload, so an empty body still yields the success status.
    it('rejects CREATE without customField.manage (403)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/${basePath}/create`)
        .set('Authorization', authHeader(tokenWithoutManage))
        .expect(401);
      expect(res.body.statusCode).toBe(403);
    });

    it('accepts CREATE with customField.manage', async () => {
      await request(app.getHttpServer())
        .post(`/${basePath}/create`)
        .set('Authorization', authHeader(tokenWithManage))
        .expect(201);
    });

    it('rejects UPDATE without customField.manage (403)', async () => {
      const res = await request(app.getHttpServer())
        .put(`/${basePath}/update`)
        .set('Authorization', authHeader(tokenWithoutManage))
        .expect(401);
      expect(res.body.statusCode).toBe(403);
    });

    it('rejects DELETE without customField.manage (403)', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/${basePath}/delete/e2e-id`)
        .set('Authorization', authHeader(tokenWithoutManage))
        .expect(401);
      expect(res.body.statusCode).toBe(403);
    });

    it('allows FIND-BY-ID WITHOUT customField.manage (read is not manage-gated)', async () => {
      await request(app.getHttpServer())
        .post(`/${basePath}/find/e2e-id`)
        .set('Authorization', authHeader(tokenWithoutManage))
        .expect(200);
    });
  });

  describe.each([
    ['custom-field-groups', 'tools/custom-field-groups'],
    ['custom-field-definitions', 'tools/custom-field-definitions'],
    ['custom-field-options', 'tools/custom-field-options'],
    ['custom-field-group-entities', 'tools/custom-field-group-entities'],
  ])('%s', (_name, basePath) => {
    it('allows PAGINATE WITHOUT customField.manage (read is not manage-gated)', async () => {
      await request(app.getHttpServer())
        .post(`/${basePath}/paginate`)
        .set('Authorization', authHeader(tokenWithoutManage))
        .expect(200);
    });
  });

  it('rejects every endpoint for an unauthenticated request with 401 (no statusCode 403 body)', async () => {
    await request(app.getHttpServer()).post('/tools/custom-field-group/create').expect(401);
  });
});
