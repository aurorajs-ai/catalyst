// TDD — F3 Drizzle port of OAuthApplicationProvisionerAdapter
//   provision()    — original suite (transaction threading via repositoryOptions is
//                    engine-agnostic: F1's DrizzleRepositoryBase.getConnection() consumes
//                    options.transaction exactly like Sequelize did — design D6 preserved,
//                    BR-HUB-APP-014 provision atomicity unchanged)
//   deprovision()  — Sequelize `repository.destroy({ where, force, transaction })` becomes
//                    Drizzle `repo.delete({ queryStatement: { where(DSL) }, deleteOptions:
//                    { transaction } })`; Operator.in/Op.in become DSL `{ in: [...] }`
//                    (BR-HUB-APP-015 deprovision atomicity unchanged).
//
// NOTE: The o-auth module pulls in a heavy dependency graph (@aurorajs.dev/core-back and
// the sibling o-auth submodules). We use vi.mock (hoisted) to replace those modules with
// lightweight stubs before any real import loads, isolating the adapter under test.

// — vi.mock calls must come before imports (hoisted by Vitest) ————
vi.mock('@api/graphql.js', () => ({
  OAuthClientGrantTypeEnum: { AUTHORIZATION_CODE: 'AUTHORIZATION_CODE' },
  OAuthApplicationTokenEndpointAuthMethodEnum: { CLIENT_SECRET_BASIC: 'CLIENT_SECRET_BASIC' },
}));
// Each module mock includes both the handler/service AND the repository class,
// so the same file serves provision() tests (handlers) and deprovision() tests (repos).
vi.mock('@app/o-auth/application/index.js', () => ({
  OAuthCreateApplicationHandler: class OAuthCreateApplicationHandler {},
  OAuthFindApplicationByIdService: class OAuthFindApplicationByIdService {},
  OAuthDrizzleApplicationRepository: class OAuthDrizzleApplicationRepository {},
}));
vi.mock('@app/o-auth/client/index.js', () => ({
  OAuthCreateClientHandler: class OAuthCreateClientHandler {},
  OAuthDrizzleClientRepository: class OAuthDrizzleClientRepository {},
}));
vi.mock('@app/o-auth/application-client/index.js', () => ({
  OAuthCreateApplicationClientService: class OAuthCreateApplicationClientService {},
  OAuthDrizzleApplicationClientRepository: class OAuthDrizzleApplicationClientRepository {},
}));
vi.mock('@app/o-auth/access-token/index.js', () => ({
  OAuthDrizzleAccessTokenRepository: class OAuthDrizzleAccessTokenRepository {},
}));
vi.mock('@app/o-auth/refresh-token/index.js', () => ({
  OAuthDrizzleRefreshTokenRepository: class OAuthDrizzleRefreshTokenRepository {},
}));
vi.mock('@app/o-auth/shared/index.js', () => ({
  generateApplicationSecret: vi.fn(),
}));

// — imports (load after vi.mock hoisting resolves to stubs) ——————————————
import { OAuthClientGrantTypeEnum } from '@api/graphql.js';
import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/index.js';
import {
  OAuthCreateApplicationClientService,
  OAuthDrizzleApplicationClientRepository,
} from '@app/o-auth/application-client/index.js';
import {
  OAuthCreateApplicationHandler,
  OAuthDrizzleApplicationRepository,
} from '@app/o-auth/application/index.js';
import {
  OAuthCreateClientHandler,
  OAuthDrizzleClientRepository,
} from '@app/o-auth/client/index.js';
import { OAuthDrizzleRefreshTokenRepository } from '@app/o-auth/refresh-token/index.js';
import { generateApplicationSecret } from '@app/o-auth/shared/index.js';
import { InternalServerErrorException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { OAuthApplicationProvisionerAdapter } from './o-auth-application-provisioner.adapter.js';

describe('OAuthApplicationProvisionerAdapter', () => {
  let adapter: OAuthApplicationProvisionerAdapter;

  const mockCreateApplicationHandler = {
    main: vi.fn(),
  };
  const mockCreateClientHandler = {
    main: vi.fn(),
  };
  const mockCreateApplicationClientService = {
    main: vi.fn(),
  };

  const FIXED_SECRET = 'test-secret-hex-32chars-xxxxxxxxxxxx';
  const FIXED_APP_ID = 'aaaaaaaa-0000-4000-8000-aaaaaaaaaaaa';
  const FIXED_CLIENT_ID = 'bbbbbbbb-0000-4000-8000-bbbbbbbbbbbb';
  // D6 contract: provision() now requires an active transaction (fail-fast guard, symmetric
  // with deprovision()). Tests that are not about the guard itself must supply one.
  const FIXED_TX = { transaction: Symbol('provision-tx') as any };

  beforeEach(async () => {
    vi.clearAllMocks();
    (generateApplicationSecret as Mock).mockReturnValue(FIXED_SECRET);

    mockCreateApplicationHandler.main.mockImplementation(async (payload: any) => ({
      id: payload.id,
      code: payload.code,
      name: payload.name,
      secret: payload.secret,
    }));

    mockCreateClientHandler.main.mockImplementation(async (payload: any) => ({
      id: payload.id,
      grantType: payload.grantType,
    }));

    mockCreateApplicationClientService.main.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        OAuthApplicationProvisionerAdapter,
        {
          provide: OAuthCreateApplicationHandler,
          useValue: mockCreateApplicationHandler,
        },
        {
          provide: OAuthCreateClientHandler,
          useValue: mockCreateClientHandler,
        },
        {
          provide: OAuthCreateApplicationClientService,
          useValue: mockCreateApplicationClientService,
        },
        // Deprovision repositories — provided as no-ops so provision() tests compile
        {
          provide: OAuthDrizzleApplicationClientRepository,
          useValue: { get: vi.fn(), delete: vi.fn() },
        },
        {
          provide: OAuthDrizzleAccessTokenRepository,
          useValue: { get: vi.fn(), delete: vi.fn() },
        },
        {
          provide: OAuthDrizzleRefreshTokenRepository,
          useValue: { get: vi.fn(), delete: vi.fn() },
        },
        {
          provide: OAuthDrizzleClientRepository,
          useValue: { get: vi.fn(), delete: vi.fn() },
        },
        {
          provide: OAuthDrizzleApplicationRepository,
          useValue: { get: vi.fn(), delete: vi.fn() },
        },
      ],
    }).compile();

    adapter = moduleRef.get(OAuthApplicationProvisionerAdapter);
  });

  it('should call OAuthCreateApplicationHandler with the generated secret and correct payload', async () => {
    const result = await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        isActive: true,
        redirectUri: 'https://myapp.example.com/callback',
      },
      FIXED_TX,
    );

    expect(mockCreateApplicationHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: FIXED_APP_ID,
        code: 'myapp',
        name: 'My App',
        tokenEndpointAuthMethod: 'CLIENT_SECRET_BASIC',
        secret: FIXED_SECRET,
      }),
      expect.objectContaining({ repositoryOptions: expect.objectContaining({}) }),
    );
    expect(mockCreateApplicationHandler.main.mock.calls[0][0]).not.toHaveProperty('isMaster');
    expect(result.secret).toBe(FIXED_SECRET);
  });

  it('should call OAuthCreateClientHandler with AUTHORIZATION_CODE grant, empty scopeOptions, and redirectUri', async () => {
    await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        isActive: true,
        redirectUri: 'https://myapp.example.com/callback',
      },
      FIXED_TX,
    );

    expect(mockCreateClientHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: FIXED_CLIENT_ID,
        grantType: OAuthClientGrantTypeEnum.AUTHORIZATION_CODE,
        redirect: 'https://myapp.example.com/callback',
        scopeOptions: [],
        isMaster: false,
        isActive: true,
      }),
      expect.anything(),
    );
  });

  it('should call OAuthCreateApplicationClientService with the pivot linking app and client', async () => {
    await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        isActive: true,
        redirectUri: 'https://myapp.example.com/callback',
      },
      FIXED_TX,
    );

    expect(mockCreateApplicationClientService.main).toHaveBeenCalledWith(
      { applicationId: FIXED_APP_ID, clientId: FIXED_CLIENT_ID },
      expect.anything(),
    );
  });

  it('should thread the SAME transaction through all three calls (BR-HUB-APP-014 atomicity)', async () => {
    // With Drizzle the transaction value is the callback-scoped `tx` handle, but the
    // threading contract is IDENTICAL: it travels inside repositoryOptions.transaction
    // and DrizzleRepositoryBase.getConnection() picks it up (design D6 preserved).
    const transaction = Symbol('drizzle-tx') as any;
    const repositoryOptions = { transaction };

    await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        isActive: true,
        redirectUri: 'https://myapp.example.com/callback',
      },
      repositoryOptions,
    );

    expect(mockCreateApplicationHandler.main).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        repositoryOptions: expect.objectContaining({ transaction }),
      }),
    );
    expect(mockCreateClientHandler.main).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        repositoryOptions: expect.objectContaining({ transaction }),
      }),
    );
    expect(mockCreateApplicationClientService.main).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        repositoryOptions: expect.objectContaining({ transaction }),
      }),
    );
  });

  it('should return the bundle with applicationId, code, secret, and redirectUri', async () => {
    const result = await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        isActive: true,
        redirectUri: 'https://myapp.example.com/callback',
      },
      FIXED_TX,
    );

    expect(result).toEqual({
      applicationId: FIXED_APP_ID,
      code: 'myapp',
      secret: FIXED_SECRET,
      redirectUri: 'https://myapp.example.com/callback',
    });
  });

  // @rule BR-HUB-APP-018 — a HubApp registered inactive is born with inactive OAuth clients.
  it('creates the OAuthClient with isActive taken from the input (inactive app => inactive client)', async () => {
    await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        isActive: false,
        redirectUri: 'https://myapp.example.com/callback',
      },
      FIXED_TX,
    );

    expect(mockCreateClientHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: FIXED_CLIENT_ID, isActive: false }),
      expect.anything(),
    );
  });

  // Finding — transaction-required guard (D6 contract), symmetric with deprovision()'s guard.
  it('(guard) throws InternalServerErrorException when options.transaction is absent', async () => {
    await expect(
      adapter.provision(
        {
          applicationId: FIXED_APP_ID,
          clientId: FIXED_CLIENT_ID,
          code: 'myapp',
          name: 'My App',
          isActive: true,
          redirectUri: 'https://myapp.example.com/callback',
        },
        {},
      ),
    ).rejects.toThrow(InternalServerErrorException);

    expect(mockCreateApplicationHandler.main).not.toHaveBeenCalled();
  });

  it('should call the three handlers in order (application → client → pivot)', async () => {
    const callOrder: string[] = [];
    mockCreateApplicationHandler.main.mockImplementation(async (payload: any) => {
      callOrder.push('application');
      return { id: payload.id, code: payload.code, name: payload.name, secret: payload.secret };
    });
    mockCreateClientHandler.main.mockImplementation(async (payload: any) => {
      callOrder.push('client');
      return { id: payload.id };
    });
    mockCreateApplicationClientService.main.mockImplementation(async () => {
      callOrder.push('pivot');
    });

    await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        isActive: true,
        redirectUri: 'https://myapp.example.com/callback',
      },
      FIXED_TX,
    );

    expect(callOrder).toEqual(['application', 'client', 'pivot']);
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // deprovision() — Drizzle port (BR-HUB-APP-015 atomicity via tx threading)
  //
  // Repositories are injected as object literals that expose:
  //   - `.get({ queryStatement })` returning a list of rows
  //   - `.delete({ queryStatement, deleteOptions })` for physical hard-delete
  //     (Drizzle repositories hard-delete; the incumbent's `force: true` flag
  //     has no Drizzle counterpart — hard delete is the only mode)
  //
  // The criteria chain (D4):
  //   1. pivot.get where applicationId eq                → clientIds
  //   2. shared-client check (blast-radius guard)
  //   3. accessToken.get where clientId in ownedIds      → accessTokenIds
  //   4. refreshToken.delete where accessTokenId in ids  — REVOKE
  //   5. pivot.delete where applicationId eq             — clear pivot
  //   6. client.delete where id in ownedIds              — delete clients
  //   7. application.delete where id eq applicationId    — delete application
  //   ACCESS TOKENS: must NOT be deleted
  // ─────────────────────────────────────────────────────────────────────────────

  describe('deprovision()', () => {
    const APPLICATION_ID = 'app-uuid-1111';
    const CLIENT_ID_A = 'client-uuid-aaaa';
    const CLIENT_ID_B = 'client-uuid-bbbb';
    const ACCESS_TOKEN_ID_1 = 'at-uuid-1111';
    const ACCESS_TOKEN_ID_2 = 'at-uuid-2222';

    // Repository mocks — object literals with `.get` and `.delete`
    let mockPivotRepo: { get: Mock; delete: Mock };
    let mockAccessTokenRepo: { get: Mock; delete: Mock };
    let mockRefreshTokenRepo: { get: Mock; delete: Mock };
    let mockClientRepo: { get: Mock; delete: Mock };
    let mockApplicationRepo: { get: Mock; delete: Mock };

    let deprovisionAdapter: OAuthApplicationProvisionerAdapter;

    beforeEach(async () => {
      vi.clearAllMocks();

      mockPivotRepo = { get: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) };
      mockAccessTokenRepo = { get: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) };
      mockRefreshTokenRepo = { get: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) };
      mockClientRepo = { get: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) };
      mockApplicationRepo = { get: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) };

      const moduleRef = await Test.createTestingModule({
        providers: [
          OAuthApplicationProvisionerAdapter,
          { provide: OAuthCreateApplicationHandler, useValue: { main: vi.fn() } },
          { provide: OAuthCreateClientHandler, useValue: { main: vi.fn() } },
          { provide: OAuthCreateApplicationClientService, useValue: { main: vi.fn() } },
          { provide: OAuthDrizzleApplicationClientRepository, useValue: mockPivotRepo },
          { provide: OAuthDrizzleAccessTokenRepository, useValue: mockAccessTokenRepo },
          { provide: OAuthDrizzleRefreshTokenRepository, useValue: mockRefreshTokenRepo },
          { provide: OAuthDrizzleClientRepository, useValue: mockClientRepo },
          { provide: OAuthDrizzleApplicationRepository, useValue: mockApplicationRepo },
        ],
      }).compile();

      deprovisionAdapter = moduleRef.get(OAuthApplicationProvisionerAdapter);
    });

    it('(a) resolves clientIds via pivot get with DSL where.applicationId.eq', async () => {
      const transaction = Symbol('tx') as any;
      // 1st call: pivot for this app's clients; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }, { clientId: CLIENT_ID_B }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockPivotRepo.get).toHaveBeenCalledWith(
        expect.objectContaining({
          queryStatement: expect.objectContaining({
            where: { applicationId: { eq: APPLICATION_ID } },
          }),
        }),
      );
    });

    it('(b) resolves accessTokenIds via access-token get with DSL where.clientId.in', async () => {
      const transaction = Symbol('tx') as any;
      // 1st call: pivot; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }, { clientId: CLIENT_ID_B }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([
        { id: ACCESS_TOKEN_ID_1 },
        { id: ACCESS_TOKEN_ID_2 },
      ]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      // Aurora Query DSL: array membership is { in: [...] } — no Operator/Op keys.
      const call = mockAccessTokenRepo.get.mock.calls[0][0];
      const clientIdCondition = call.queryStatement.where.clientId;
      expect(clientIdCondition.in).toEqual(expect.arrayContaining([CLIENT_ID_A, CLIENT_ID_B]));
    });

    // Finding — reads must thread options.transaction too (asymmetric with the engine, which
    // honors handlerMeta.repositoryOptions.transaction on reads exactly like it does on writes).
    it('(reads) threads options.transaction into all three read steps (pivot x2 + access-token)', async () => {
      const transaction = Symbol('tx') as any;
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }, { clientId: CLIENT_ID_B }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([
        { id: ACCESS_TOKEN_ID_1 },
        { id: ACCESS_TOKEN_ID_2 },
      ]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      // Step 1 — resolve clientIds via pivot.
      expect(mockPivotRepo.get).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          handlerMeta: expect.objectContaining({
            repositoryOptions: expect.objectContaining({ transaction }),
          }),
        }),
      );
      // Step 2 — shared-client blast-radius check (also a pivot.get).
      expect(mockPivotRepo.get).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          handlerMeta: expect.objectContaining({
            repositoryOptions: expect.objectContaining({ transaction }),
          }),
        }),
      );
      // Step 3 — resolve accessTokenIds for the owned clients.
      expect(mockAccessTokenRepo.get).toHaveBeenCalledWith(
        expect.objectContaining({
          handlerMeta: expect.objectContaining({
            repositoryOptions: expect.objectContaining({ transaction }),
          }),
        }),
      );
    });

    it('(c) hard-deletes refresh tokens threading the SAME transaction via deleteOptions', async () => {
      const transaction = Symbol('tx') as any;
      // 1st call: pivot for clients; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([
        { id: ACCESS_TOKEN_ID_1 },
        { id: ACCESS_TOKEN_ID_2 },
      ]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockRefreshTokenRepo.delete).toHaveBeenCalledWith(
        expect.objectContaining({
          deleteOptions: expect.objectContaining({ transaction }),
        }),
      );
      // The accessTokenId condition must use DSL `in` and cover both token IDs.
      const call = mockRefreshTokenRepo.delete.mock.calls[0][0];
      const atCondition = call.queryStatement.where.accessTokenId;
      expect(atCondition.in).toEqual(
        expect.arrayContaining([ACCESS_TOKEN_ID_1, ACCESS_TOKEN_ID_2]),
      );
    });

    it('(d1) hard-deletes pivot with threaded transaction', async () => {
      const transaction = Symbol('tx') as any;
      // 1st call: pivot for clients; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockPivotRepo.delete).toHaveBeenCalledWith(
        expect.objectContaining({
          deleteOptions: expect.objectContaining({ transaction }),
          queryStatement: expect.objectContaining({
            where: { applicationId: { eq: APPLICATION_ID } },
          }),
        }),
      );
    });

    it('(d2) hard-deletes client(s) with threaded transaction', async () => {
      const transaction = Symbol('tx') as any;
      // 1st call: pivot for clients; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }, { clientId: CLIENT_ID_B }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockClientRepo.delete).toHaveBeenCalledWith(
        expect.objectContaining({
          deleteOptions: expect.objectContaining({ transaction }),
        }),
      );
      // The id condition must use DSL `in` and cover both client IDs.
      const call = mockClientRepo.delete.mock.calls[0][0];
      const idCondition = call.queryStatement.where.id;
      expect(idCondition.in).toEqual(expect.arrayContaining([CLIENT_ID_A, CLIENT_ID_B]));
    });

    it('(d3) hard-deletes application with threaded transaction', async () => {
      const transaction = Symbol('tx') as any;
      mockPivotRepo.get.mockResolvedValue([]); // empty pivot — no shared-client check needed
      mockAccessTokenRepo.get.mockResolvedValue([]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockApplicationRepo.delete).toHaveBeenCalledWith(
        expect.objectContaining({
          deleteOptions: expect.objectContaining({ transaction }),
          queryStatement: expect.objectContaining({
            where: { id: { eq: APPLICATION_ID } },
          }),
        }),
      );
    });

    it('(e) does NOT call access-token delete at any point', async () => {
      const transaction = Symbol('tx') as any;
      // 1st call: pivot for clients; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([{ id: ACCESS_TOKEN_ID_1 }]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockAccessTokenRepo.delete).not.toHaveBeenCalled();
    });

    it('(f1) no-ops cleanly when there are no clients (empty pivot)', async () => {
      const transaction = Symbol('tx') as any;
      mockPivotRepo.get.mockResolvedValue([]); // empty pivot — no shared-client check

      await expect(
        deprovisionAdapter.deprovision(APPLICATION_ID, { transaction }),
      ).resolves.toBeUndefined();

      // Refresh-token step and client step must not be called
      expect(mockRefreshTokenRepo.delete).not.toHaveBeenCalled();
      expect(mockClientRepo.delete).not.toHaveBeenCalled();
      // Access-token get must not be called (nothing to look up)
      expect(mockAccessTokenRepo.get).not.toHaveBeenCalled();
      // Application still hard-deleted
      expect(mockApplicationRepo.delete).toHaveBeenCalled();
    });

    it('(f2) no-ops refresh-token delete when clients exist but no access tokens', async () => {
      const transaction = Symbol('tx') as any;
      // 1st call: pivot for clients; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([]); // no access tokens

      await expect(
        deprovisionAdapter.deprovision(APPLICATION_ID, { transaction }),
      ).resolves.toBeUndefined();

      expect(mockRefreshTokenRepo.delete).not.toHaveBeenCalled();
      // But pivot, client, and application must still be deleted
      expect(mockPivotRepo.delete).toHaveBeenCalled();
      expect(mockClientRepo.delete).toHaveBeenCalled();
      expect(mockApplicationRepo.delete).toHaveBeenCalled();
    });

    it('each delete is mandatory — FAIL if pivot delete is removed', async () => {
      // This test proves the pivot delete cannot be skipped.
      // We verify its call with the correct applicationId scope.
      const transaction = Symbol('tx') as any;
      // 1st call: pivot; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockPivotRepo.delete).toHaveBeenCalledWith(
        expect.objectContaining({
          queryStatement: expect.objectContaining({
            where: { applicationId: { eq: APPLICATION_ID } },
          }),
        }),
      );
    });

    it('each delete is mandatory — FAIL if application delete is removed', async () => {
      const transaction = Symbol('tx') as any;
      mockPivotRepo.get.mockResolvedValue([]); // empty pivot

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockApplicationRepo.delete).toHaveBeenCalledTimes(1);
    });

    // Finding 4 — transaction-required guard (D6 contract)
    it('(guard) throws InternalServerErrorException when options.transaction is absent', async () => {
      // D6: deprovision() REQUIRES an active transaction. The handler always
      // provides one; a missing transaction indicates a bug in the caller.
      await expect(deprovisionAdapter.deprovision(APPLICATION_ID, {})).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    // Finding 2 — shared-client blast radius guard
    // A client referenced by MORE THAN ONE application must NOT be deleted, and its
    // tokens must NOT be collected/revoked. The app's own pivot rows are still removed.
    describe('shared-client blast radius guard', () => {
      const SHARED_CLIENT_ID = 'shared-client-uuid';
      const EXCLUSIVE_CLIENT_ID = 'exclusive-client-uuid';
      const OTHER_APP_ID = 'other-app-uuid';

      let sharedClientAdapter: OAuthApplicationProvisionerAdapter;
      let sharedPivotRepo: { get: Mock; delete: Mock };
      let sharedAccessTokenRepo: { get: Mock; delete: Mock };
      let sharedRefreshTokenRepo: { get: Mock; delete: Mock };
      let sharedClientRepo: { get: Mock; delete: Mock };
      let sharedApplicationRepo: { get: Mock; delete: Mock };

      beforeEach(async () => {
        vi.clearAllMocks();

        sharedPivotRepo = { get: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) };
        sharedAccessTokenRepo = { get: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) };
        sharedRefreshTokenRepo = { get: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) };
        sharedClientRepo = { get: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) };
        sharedApplicationRepo = { get: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) };

        // Pivot get is called twice:
        //   1st call: resolve this app's clientIds → [SHARED_CLIENT_ID, EXCLUSIVE_CLIENT_ID]
        //   2nd call: check cross-app references → SHARED_CLIENT_ID appears under OTHER_APP_ID
        sharedPivotRepo.get
          .mockResolvedValueOnce([
            { clientId: SHARED_CLIENT_ID },
            { clientId: EXCLUSIVE_CLIENT_ID },
          ])
          .mockResolvedValueOnce([{ clientId: SHARED_CLIENT_ID, applicationId: OTHER_APP_ID }]);

        sharedAccessTokenRepo.get.mockResolvedValue([]);

        const moduleRef = await Test.createTestingModule({
          providers: [
            OAuthApplicationProvisionerAdapter,
            { provide: OAuthCreateApplicationHandler, useValue: { main: vi.fn() } },
            { provide: OAuthCreateClientHandler, useValue: { main: vi.fn() } },
            { provide: OAuthCreateApplicationClientService, useValue: { main: vi.fn() } },
            { provide: OAuthDrizzleApplicationClientRepository, useValue: sharedPivotRepo },
            { provide: OAuthDrizzleAccessTokenRepository, useValue: sharedAccessTokenRepo },
            { provide: OAuthDrizzleRefreshTokenRepository, useValue: sharedRefreshTokenRepo },
            { provide: OAuthDrizzleClientRepository, useValue: sharedClientRepo },
            { provide: OAuthDrizzleApplicationRepository, useValue: sharedApplicationRepo },
          ],
        }).compile();

        sharedClientAdapter = moduleRef.get(OAuthApplicationProvisionerAdapter);
      });

      const TX = Symbol('tx') as any;

      it('shared client is NOT destroyed; exclusively-owned client IS destroyed', async () => {
        await sharedClientAdapter.deprovision(APPLICATION_ID, { transaction: TX });

        // clientRepo.delete must have been called
        expect(sharedClientRepo.delete).toHaveBeenCalled();
        const call = sharedClientRepo.delete.mock.calls[0][0];
        const destroyedIds = call.queryStatement.where.id.in as string[];

        // exclusive client is deleted
        expect(destroyedIds).toContain(EXCLUSIVE_CLIENT_ID);
        // shared client is NOT deleted
        expect(destroyedIds).not.toContain(SHARED_CLIENT_ID);
      });

      it('shared client tokens are NOT collected (accessToken.get excludes shared clientId)', async () => {
        await sharedClientAdapter.deprovision(APPLICATION_ID, { transaction: TX });

        // accessToken.get should only be called for the exclusive client
        const atGetCalls = sharedAccessTokenRepo.get.mock.calls;
        if (atGetCalls.length > 0) {
          const atCall = atGetCalls[0][0];
          const collectedClientIds = atCall.queryStatement.where.clientId.in as string[];
          expect(collectedClientIds).not.toContain(SHARED_CLIENT_ID);
        }
        // If no access tokens, refresh token delete must not be called
        expect(sharedRefreshTokenRepo.delete).not.toHaveBeenCalled();
      });

      it('pivot rows for this application are still deleted (the link dies; shared client survives)', async () => {
        await sharedClientAdapter.deprovision(APPLICATION_ID, { transaction: TX });

        expect(sharedPivotRepo.delete).toHaveBeenCalledWith(
          expect.objectContaining({
            deleteOptions: expect.objectContaining({ transaction: TX }),
            queryStatement: expect.objectContaining({
              where: { applicationId: { eq: APPLICATION_ID } },
            }),
          }),
        );
      });
    });
  });
  // @rule BR-HUB-APP-018
  describe('setActive()', () => {
    const APPLICATION_ID = 'app-uuid-1111';
    const OWNED_CLIENT_ID = 'owned-client-uuid';
    const SHARED_CLIENT_ID = 'shared-client-uuid';
    const OTHER_APP_ID = 'other-app-uuid';
    const TX = Symbol('tx') as any;

    let pivotRepo: { get: Mock };
    let clientRepo: { update: Mock };
    let setActiveAdapter: OAuthApplicationProvisionerAdapter;

    beforeEach(async () => {
      vi.clearAllMocks();
      pivotRepo = { get: vi.fn() };
      clientRepo = { update: vi.fn().mockResolvedValue(undefined) };

      const moduleRef = await Test.createTestingModule({
        providers: [
          OAuthApplicationProvisionerAdapter,
          { provide: OAuthCreateApplicationHandler, useValue: { main: vi.fn() } },
          { provide: OAuthCreateClientHandler, useValue: { main: vi.fn() } },
          { provide: OAuthCreateApplicationClientService, useValue: { main: vi.fn() } },
          { provide: OAuthDrizzleApplicationClientRepository, useValue: pivotRepo },
          { provide: OAuthDrizzleAccessTokenRepository, useValue: { get: vi.fn() } },
          { provide: OAuthDrizzleRefreshTokenRepository, useValue: { get: vi.fn() } },
          { provide: OAuthDrizzleClientRepository, useValue: clientRepo },
          { provide: OAuthDrizzleApplicationRepository, useValue: { get: vi.fn() } },
        ],
      }).compile();

      setActiveAdapter = moduleRef.get(OAuthApplicationProvisionerAdapter);
    });

    it('deactivates the exclusively-owned clients inside the caller transaction', async () => {
      // 1st pivot read: this app's clients; 2nd: cross-app references (none).
      pivotRepo.get
        .mockResolvedValueOnce([{ clientId: OWNED_CLIENT_ID }])
        .mockResolvedValueOnce([]);

      await setActiveAdapter.setActive(APPLICATION_ID, false, { transaction: TX });

      expect(clientRepo.update).toHaveBeenCalledTimes(1);
      const [payload, options] = clientRepo.update.mock.calls[0];
      expect(payload).toEqual({ isActive: false });
      expect(options.queryStatement).toEqual({ where: { id: { in: [OWNED_CLIENT_ID] } } });
      expect(options.updateOptions).toEqual(expect.objectContaining({ transaction: TX }));
    });

    it('reactivates with the requested value (isActive: true is propagated, not hardcoded)', async () => {
      pivotRepo.get
        .mockResolvedValueOnce([{ clientId: OWNED_CLIENT_ID }])
        .mockResolvedValueOnce([]);

      await setActiveAdapter.setActive(APPLICATION_ID, true, { transaction: TX });

      expect(clientRepo.update.mock.calls[0][0]).toEqual({ isActive: true });
    });

    it('never touches a client shared with another application', async () => {
      pivotRepo.get
        .mockResolvedValueOnce([{ clientId: SHARED_CLIENT_ID }, { clientId: OWNED_CLIENT_ID }])
        .mockResolvedValueOnce([{ clientId: SHARED_CLIENT_ID, applicationId: OTHER_APP_ID }]);

      await setActiveAdapter.setActive(APPLICATION_ID, false, { transaction: TX });

      const ids = clientRepo.update.mock.calls[0][1].queryStatement.where.id.in as string[];
      expect(ids).toEqual([OWNED_CLIENT_ID]);
      expect(ids).not.toContain(SHARED_CLIENT_ID);
    });

    it('does not update anything when every client is shared or there are none', async () => {
      pivotRepo.get
        .mockResolvedValueOnce([{ clientId: SHARED_CLIENT_ID }])
        .mockResolvedValueOnce([{ clientId: SHARED_CLIENT_ID, applicationId: OTHER_APP_ID }]);

      await setActiveAdapter.setActive(APPLICATION_ID, false, { transaction: TX });

      expect(clientRepo.update).not.toHaveBeenCalled();
    });

    it('threads the transaction into the pivot reads', async () => {
      pivotRepo.get
        .mockResolvedValueOnce([{ clientId: OWNED_CLIENT_ID }])
        .mockResolvedValueOnce([]);

      await setActiveAdapter.setActive(APPLICATION_ID, false, { transaction: TX });

      expect(pivotRepo.get).toHaveBeenCalledTimes(2);
      for (const [arg] of pivotRepo.get.mock.calls) {
        expect(arg.handlerMeta.repositoryOptions.transaction).toBe(TX);
      }
    });

    it('(guard) throws InternalServerErrorException when options.transaction is absent', async () => {
      await expect(setActiveAdapter.setActive(APPLICATION_ID, false, {})).rejects.toThrow(
        InternalServerErrorException,
      );

      expect(pivotRepo.get).not.toHaveBeenCalled();
      expect(clientRepo.update).not.toHaveBeenCalled();
    });
  });
});
