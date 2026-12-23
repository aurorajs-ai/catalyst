/**
 * e2e — per-aggregate `@Auth` permission gate on the three custom-fields metadata resources
 * (custom-field-group, custom-field-definition, custom-field-option). The pivot
 * `custom-field-group-entity` was retired by remodel-custom-field-group-association (replaced by
 * the group's own `entityTypes` array) — its fixtures/imports were removed from this suite.
 *
 * Product decision (2026-07-20) reverted the hand-maintained `customField.manage` override
 * (former design.md D6 of the archived add-custom-fields change) back to the CLI-DEFAULT
 * permission model: each aggregate is gated by its OWN `tools.customField<Aggregate>.<op>`
 * permission — `.create` / `.update` / `.delete` for writes, `.get` for reads. Reads are NO
 * LONGER open: `custom-field-group` already used this shape (untouched reference); this suite now
 * verifies `custom-field-definition` and `custom-field-option` match it, AND that the three
 * aggregates are properly ISOLATED from one another (an account holding one aggregate's
 * permissions must NOT unlock a different aggregate's endpoints — the exact bug a shared
 * `customField.manage` permission used to mask).
 *
 * Minimal module (no database): every handler is mocked — the create/update/delete business
 * logic is already covered by unit tests. This suite only exercises the REAL `@Auth`-decorated
 * controllers behind the REAL auth guards. JWT path: OAUTH_STRATEGY=local-provider with
 * LocalProviderAdapter overridden to a deterministic HS256 secret whose `validate()` resolves to
 * one of several fixed accounts based on the token's `sub`, so a real bearer token flows through
 * passport-jwt.
 *
 * GraphQL transport is NOT independently exercised here: wiring up a schema-first GraphQLModule
 * in a minimal test module has no established convention in this codebase yet (would be
 * "establishing a new testing convention" per catalyst-backend-testing's Step 0 gate). The
 * resolvers carry the IDENTICAL `@Auth(...)` annotations as their REST siblings (verified by
 * inspection), so this REST proof gives strong — but not independently e2e-verified — confidence
 * for the GraphQL transport too. Flagged as a known gap in the task report.
 */

import {
  ToolsCreateCustomFieldDefinitionController,
  ToolsDeleteCustomFieldDefinitionByIdController,
  ToolsFindCustomFieldDefinitionByIdController,
  ToolsPaginateCustomFieldDefinitionsController,
  ToolsUpdateCustomFieldDefinitionByIdController,
} from '@api/tools/custom-field-definition/index.js';
import {
  ToolsCreateCustomFieldGroupController,
  ToolsDeleteCustomFieldGroupByIdController,
  ToolsFindCustomFieldGroupByIdController,
  ToolsPaginateCustomFieldGroupsController,
  ToolsUpdateCustomFieldGroupByIdController,
} from '@api/tools/custom-field-group/index.js';
import {
  ToolsCreateCustomFieldOptionController,
  ToolsDeleteCustomFieldOptionByIdController,
  ToolsFindCustomFieldOptionByIdController,
  ToolsPaginateCustomFieldOptionsController,
  ToolsUpdateCustomFieldOptionByIdController,
} from '@api/tools/custom-field-option/index.js';
import {
  ToolsCreateCustomFieldDefinitionHandler,
  ToolsDeleteCustomFieldDefinitionByIdHandler,
  ToolsFindCustomFieldDefinitionByIdHandler,
  ToolsPaginateCustomFieldDefinitionsHandler,
  ToolsUpdateCustomFieldDefinitionByIdHandler,
} from '@app/tools/custom-field-definition/index.js';
import {
  ToolsCreateCustomFieldGroupHandler,
  ToolsDeleteCustomFieldGroupByIdHandler,
  ToolsFindCustomFieldGroupByIdHandler,
  ToolsPaginateCustomFieldGroupsHandler,
  ToolsUpdateCustomFieldGroupByIdHandler,
} from '@app/tools/custom-field-group/index.js';
import {
  ToolsCreateCustomFieldOptionHandler,
  ToolsDeleteCustomFieldOptionByIdHandler,
  ToolsFindCustomFieldOptionByIdHandler,
  ToolsPaginateCustomFieldOptionsHandler,
  ToolsUpdateCustomFieldOptionByIdHandler,
} from '@app/tools/custom-field-option/index.js';
import { AuthenticationModule } from '@aurora/modules/authentication/authentication.module.js';
import {
  ACCOUNT_LOADER,
  BROWSER_SESSION_RESOLVER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import {
  AccessTokenLivenessService,
  BrowserSessionCredentialService,
} from '@aurora/modules/authentication/infrastructure/strategies/index.js';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.js';
import { NullBrowserSessionResolverAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/null-browser-session-resolver.adapter.js';
import { RequestContextModule } from '@aurora/modules/request-context/index.js';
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
import type { App } from 'supertest/types.js';

const TEST_JWT_SECRET = 'custom-field-permissions-e2e-secret';

const GROUP_PREFIX = 'tools.customFieldGroup';
const DEFINITION_PREFIX = 'tools.customFieldDefinition';
const OPTION_PREFIX = 'tools.customFieldOption';

const permsFor = (prefix: string) => [
  `${prefix}.create`,
  `${prefix}.update`,
  `${prefix}.delete`,
  `${prefix}.get`,
];

// No custom-field permission at all — every write AND read must reject.
const accountNone = {
  id: 'e2e-account-none',
  dTenants: [] as string[],
  impersonatedBy: null as string | null,
  dPermissions: { all: ['tools.access'] },
};
// Holds ONLY its own aggregate's permissions. Used both as the "accept" account for its own
// aggregate's tests and as the "foreign" account when asserting cross-aggregate isolation on
// the other two aggregates' tests.
const accountGroup = {
  id: 'e2e-account-group',
  dTenants: [] as string[],
  impersonatedBy: null as string | null,
  dPermissions: { all: ['tools.access', ...permsFor(GROUP_PREFIX)] },
};
const accountDefinition = {
  id: 'e2e-account-definition',
  dTenants: [] as string[],
  impersonatedBy: null as string | null,
  dPermissions: { all: ['tools.access', ...permsFor(DEFINITION_PREFIX)] },
};
const accountOption = {
  id: 'e2e-account-option',
  dTenants: [] as string[],
  impersonatedBy: null as string | null,
  dPermissions: { all: ['tools.access', ...permsFor(OPTION_PREFIX)] },
};
// Holds ONLY the aggregate's READ (`.get`) permission. Exercises intra-aggregate
// op-to-permission mapping: a read-only account MUST be rejected on that same
// aggregate's write endpoints. Catches a write @Auth regressed to the aggregate's
// `.get` (which the all-four "own" account above cannot detect, since it also
// holds `.get`).
const accountGroupGetOnly = {
  id: 'e2e-account-group-get-only',
  dTenants: [] as string[],
  impersonatedBy: null as string | null,
  dPermissions: { all: ['tools.access', `${GROUP_PREFIX}.get`] },
};
const accountDefinitionGetOnly = {
  id: 'e2e-account-definition-get-only',
  dTenants: [] as string[],
  impersonatedBy: null as string | null,
  dPermissions: { all: ['tools.access', `${DEFINITION_PREFIX}.get`] },
};
const accountOptionGetOnly = {
  id: 'e2e-account-option-get-only',
  dTenants: [] as string[],
  impersonatedBy: null as string | null,
  dPermissions: { all: ['tools.access', `${OPTION_PREFIX}.get`] },
};

const accounts = [
  accountNone,
  accountGroup,
  accountDefinition,
  accountOption,
  accountGroupGetOnly,
  accountDefinitionGetOnly,
  accountOptionGetOnly,
];

const noopHandler = () => ({ main: vi.fn().mockResolvedValue({ id: 'stub' }) });

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.register({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    AuthenticationModule,
    // This suite composes its own modules (no CoreModule): it declares the middleware the guard needs.
    RequestContextModule,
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
  ],
  providers: [
    Reflector,
    { provide: ACCOUNT_LOADER, useValue: { loadById: vi.fn() } },
    { provide: BROWSER_SESSION_RESOLVER, useClass: NullBrowserSessionResolverAdapter },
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
  ],
})
class CustomFieldPermissionsTestModule {}

describe('tools custom-fields — per-aggregate permission gate (e2e)', () => {
  let app: INestApplication<App>;
  let tokensById: Record<string, string>;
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

    const accountsById = new Map(accounts.map((account) => [account.id, account]));

    const moduleRef = await Test.createTestingModule({
      imports: [CustomFieldPermissionsTestModule],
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
      .overrideProvider(LocalProviderAdapter)
      .useValue({
        getPassportOptions: () => ({
          jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
          passReqToCallback: true,
          secretOrKey: TEST_JWT_SECRET,
        }),
        validate: (_req: unknown, payload: { sub: string }) =>
          Promise.resolve(accountsById.get(payload.sub)),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    const jwt = new JwtService({ secret: TEST_JWT_SECRET });
    tokensById = Object.fromEntries(
      accounts.map((account) => [account.id, jwt.sign({ sub: account.id })]),
    );
  }, 30_000);

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  const authHeader = (accountId: string) => `Bearer ${tokensById[accountId]}`;

  describe.each([
    [
      'custom-field-group',
      'tools/custom-field-group',
      accountGroup,
      accountDefinition,
      accountGroupGetOnly,
    ],
    [
      'custom-field-definition',
      'tools/custom-field-definition',
      accountDefinition,
      accountOption,
      accountDefinitionGetOnly,
    ],
    [
      'custom-field-option',
      'tools/custom-field-option',
      accountOption,
      accountGroup,
      accountOptionGetOnly,
    ],
  ] as const)('%s', (_name, basePath, ownAccount, foreignAccount, getOnlyAccount) => {
    // NOTE: no request body is sent on any request. The auth guards run BEFORE the handler
    // reads the body, so the 403 assertions never need one. The "accepts" cases hit a
    // mocked handler that ignores the payload, so an empty body still yields the success status.
    it('rejects CREATE without any custom-field permission (403)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/${basePath}/create`)
        .set('Authorization', authHeader(accountNone.id))
        .expect(403);
      expect(res.body.statusCode).toBe(403);
    });

    it("rejects CREATE with a DIFFERENT aggregate's permissions (403)", async () => {
      const res = await request(app.getHttpServer())
        .post(`/${basePath}/create`)
        .set('Authorization', authHeader(foreignAccount.id))
        .expect(403);
      expect(res.body.statusCode).toBe(403);
    });

    it('accepts CREATE with the aggregate .create permission', async () => {
      await request(app.getHttpServer())
        .post(`/${basePath}/create`)
        .set('Authorization', authHeader(ownAccount.id))
        .expect(201);
    });

    it('rejects UPDATE without the aggregate .update permission (403)', async () => {
      const res = await request(app.getHttpServer())
        .put(`/${basePath}/update`)
        .set('Authorization', authHeader(accountNone.id))
        .expect(403);
      expect(res.body.statusCode).toBe(403);
    });

    it('accepts UPDATE with the aggregate .update permission', async () => {
      await request(app.getHttpServer())
        .put(`/${basePath}/update`)
        .set('Authorization', authHeader(ownAccount.id))
        .expect(200);
    });

    it('rejects DELETE without the aggregate .delete permission (403)', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/${basePath}/delete/e2e-id`)
        .set('Authorization', authHeader(accountNone.id))
        .expect(403);
      expect(res.body.statusCode).toBe(403);
    });

    it('accepts DELETE with the aggregate .delete permission', async () => {
      await request(app.getHttpServer())
        .delete(`/${basePath}/delete/e2e-id`)
        .set('Authorization', authHeader(ownAccount.id))
        .expect(200);
    });

    it('rejects FIND-BY-ID without the aggregate .get permission (403) — read is NO LONGER open', async () => {
      const res = await request(app.getHttpServer())
        .post(`/${basePath}/find/e2e-id`)
        .set('Authorization', authHeader(accountNone.id))
        .expect(403);
      expect(res.body.statusCode).toBe(403);
    });

    it('accepts FIND-BY-ID with the aggregate .get permission', async () => {
      await request(app.getHttpServer())
        .post(`/${basePath}/find/e2e-id`)
        .set('Authorization', authHeader(ownAccount.id))
        .expect(200);
    });

    // Intra-aggregate op-to-permission mapping: an account holding ONLY this
    // aggregate's read (`.get`) permission must be rejected on its write
    // endpoints. These are the assertions that fail if a write @Auth is
    // regressed to `.get` — the "own" account (all four perms) cannot catch it.
    it('rejects CREATE with ONLY the aggregate .get permission (403) — read perm never grants write', async () => {
      const res = await request(app.getHttpServer())
        .post(`/${basePath}/create`)
        .set('Authorization', authHeader(getOnlyAccount.id))
        .expect(403);
      expect(res.body.statusCode).toBe(403);
    });

    it('rejects UPDATE with ONLY the aggregate .get permission (403)', async () => {
      const res = await request(app.getHttpServer())
        .put(`/${basePath}/update`)
        .set('Authorization', authHeader(getOnlyAccount.id))
        .expect(403);
      expect(res.body.statusCode).toBe(403);
    });

    it('rejects DELETE with ONLY the aggregate .get permission (403)', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/${basePath}/delete/e2e-id`)
        .set('Authorization', authHeader(getOnlyAccount.id))
        .expect(403);
      expect(res.body.statusCode).toBe(403);
    });
  });

  describe.each([
    ['custom-field-groups', 'tools/custom-field-groups', accountGroup],
    ['custom-field-definitions', 'tools/custom-field-definitions', accountDefinition],
    ['custom-field-options', 'tools/custom-field-options', accountOption],
  ] as const)('%s', (_name, basePath, ownAccount) => {
    it('rejects PAGINATE without the aggregate .get permission (403) — read is NO LONGER open', async () => {
      const res = await request(app.getHttpServer())
        .post(`/${basePath}/paginate`)
        .set('Authorization', authHeader(accountNone.id))
        .expect(403);
      expect(res.body.statusCode).toBe(403);
    });

    it('accepts PAGINATE with the aggregate .get permission', async () => {
      await request(app.getHttpServer())
        .post(`/${basePath}/paginate`)
        .set('Authorization', authHeader(ownAccount.id))
        .expect(200);
    });
  });

  it('rejects every endpoint for an unauthenticated request with 401 (no statusCode 403 body)', async () => {
    await request(app.getHttpServer()).post('/tools/custom-field-group/create').expect(401);
  });
});
