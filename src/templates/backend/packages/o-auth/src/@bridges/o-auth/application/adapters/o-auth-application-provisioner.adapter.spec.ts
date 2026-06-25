// TDD — GREEN phase for OAuthApplicationProvisionerAdapter
//   provision()    — original suite
//   deprovision()  — added in add-hub-app-deprovisioning
//     — shared-client blast radius guard added (Round-1 review finding 2)
//     — transaction-required guard (Round-1 review finding 4)
//
// NOTE: The o-auth module pulls in @aurorajs.dev/core-back which contains ESM
// modules that ts-jest cannot transform (the Jest+@Auth ESM limitation documented
// in project memory). We use jest.mock (hoisted) to replace those modules with
// lightweight stubs before any real import loads. TypeScript still sees the names
// from those import statements, but ts-jest evaluates the mocked factory first.

// — jest.mock calls must come before imports (hoisted by Babel/ts-jest) ————
jest.mock('@api/graphql', () => ({
  OAuthClientGrantTypeEnum: { AUTHORIZATION_CODE: 'AUTHORIZATION_CODE' },
}));
// Each module mock includes both the handler/service AND the repository class,
// so the same file serves provision() tests (handlers) and deprovision() tests (repos).
jest.mock('@app/o-auth/application', () => ({
  OAuthCreateApplicationHandler: class OAuthCreateApplicationHandler {},
  OAuthFindApplicationByIdService: class OAuthFindApplicationByIdService {},
  OAuthSequelizeApplicationRepository: class OAuthSequelizeApplicationRepository {},
}));
jest.mock('@app/o-auth/client', () => ({
  OAuthCreateClientHandler: class OAuthCreateClientHandler {},
  OAuthSequelizeClientRepository: class OAuthSequelizeClientRepository {},
}));
jest.mock('@app/o-auth/application-client', () => ({
  OAuthCreateApplicationClientService: class OAuthCreateApplicationClientService {},
  OAuthSequelizeApplicationClientRepository: class OAuthSequelizeApplicationClientRepository {},
}));
jest.mock('@app/o-auth/access-token', () => ({
  OAuthSequelizeAccessTokenRepository: class OAuthSequelizeAccessTokenRepository {},
}));
jest.mock('@app/o-auth/refresh-token', () => ({
  OAuthSequelizeRefreshTokenRepository: class OAuthSequelizeRefreshTokenRepository {},
}));
jest.mock('@app/o-auth/shared', () => ({
  generateApplicationSecret: jest.fn(),
}));

// — imports (load after jest.mock hoisting resolves to stubs) ——————————————
import { OAuthClientGrantTypeEnum } from '@api/graphql';
import { OAuthSequelizeAccessTokenRepository } from '@app/o-auth/access-token';
import {
  OAuthCreateApplicationHandler,
  OAuthSequelizeApplicationRepository,
} from '@app/o-auth/application';
import {
  OAuthCreateApplicationClientService,
  OAuthSequelizeApplicationClientRepository,
} from '@app/o-auth/application-client';
import { OAuthCreateClientHandler, OAuthSequelizeClientRepository } from '@app/o-auth/client';
import { OAuthSequelizeRefreshTokenRepository } from '@app/o-auth/refresh-token';
import { generateApplicationSecret } from '@app/o-auth/shared';
import { InternalServerErrorException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Op } from 'sequelize';
import { OAuthApplicationProvisionerAdapter } from './o-auth-application-provisioner.adapter';

describe('OAuthApplicationProvisionerAdapter', () => {
  let adapter: OAuthApplicationProvisionerAdapter;

  const mockCreateApplicationHandler = {
    main: jest.fn(),
  };
  const mockCreateClientHandler = {
    main: jest.fn(),
  };
  const mockCreateApplicationClientService = {
    main: jest.fn(),
  };

  const FIXED_SECRET = 'test-secret-hex-32chars-xxxxxxxxxxxx';
  const FIXED_APP_ID = 'aaaaaaaa-0000-4000-8000-aaaaaaaaaaaa';
  const FIXED_CLIENT_ID = 'bbbbbbbb-0000-4000-8000-bbbbbbbbbbbb';

  beforeEach(async () => {
    jest.clearAllMocks();
    (generateApplicationSecret as jest.Mock).mockReturnValue(FIXED_SECRET);

    mockCreateApplicationHandler.main.mockImplementation(async (payload: any) => ({
      id: payload.id,
      code: payload.code,
      name: payload.name,
      secret: payload.secret,
      isMaster: payload.isMaster,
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
          provide: OAuthSequelizeApplicationClientRepository,
          useValue: { get: jest.fn(), repository: { destroy: jest.fn() } },
        },
        {
          provide: OAuthSequelizeAccessTokenRepository,
          useValue: { get: jest.fn(), repository: { destroy: jest.fn() } },
        },
        {
          provide: OAuthSequelizeRefreshTokenRepository,
          useValue: { get: jest.fn(), repository: { destroy: jest.fn() } },
        },
        {
          provide: OAuthSequelizeClientRepository,
          useValue: { get: jest.fn(), repository: { destroy: jest.fn() } },
        },
        {
          provide: OAuthSequelizeApplicationRepository,
          useValue: { get: jest.fn(), repository: { destroy: jest.fn() } },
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
        redirectUri: 'https://myapp.example.com/callback',
      },
      {},
    );

    expect(mockCreateApplicationHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: FIXED_APP_ID,
        code: 'myapp',
        name: 'My App',
        secret: FIXED_SECRET,
        isMaster: false,
      }),
      expect.objectContaining({ repositoryOptions: expect.objectContaining({}) }),
    );
    expect(result.secret).toBe(FIXED_SECRET);
  });

  it('should call OAuthCreateClientHandler with AUTHORIZATION_CODE grant, empty scopeOptions, and redirectUri', async () => {
    await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        redirectUri: 'https://myapp.example.com/callback',
      },
      {},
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
        redirectUri: 'https://myapp.example.com/callback',
      },
      {},
    );

    expect(mockCreateApplicationClientService.main).toHaveBeenCalledWith(
      { applicationId: FIXED_APP_ID, clientId: FIXED_CLIENT_ID },
      expect.anything(),
    );
  });

  it('should thread the SAME transaction through all three calls', async () => {
    const transaction = Symbol('transaction') as any;
    const repositoryOptions = { transaction };

    await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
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
        redirectUri: 'https://myapp.example.com/callback',
      },
      {},
    );

    expect(result).toEqual({
      applicationId: FIXED_APP_ID,
      code: 'myapp',
      secret: FIXED_SECRET,
      redirectUri: 'https://myapp.example.com/callback',
    });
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
        redirectUri: 'https://myapp.example.com/callback',
      },
      {},
    );

    expect(callOrder).toEqual(['application', 'client', 'pivot']);
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // TDD — deprovision() (add-hub-app-deprovisioning, design D3/D4)
  //
  // Repositories are injected as object literals that expose:
  //   - `.get({ where })` returning a list of rows (pivot → clients; access-token → ids)
  //   - `.repository.destroy({ where, force, transaction })` for physical hard-delete
  //
  // The criteria chain (D4):
  //   1. pivot.get({ where: { applicationId } })           → clientIds
  //   2. accessToken.get({ where: { clientId: Op.in } })   → accessTokenIds
  //   3. refreshToken.repository.destroy (accessTokenId IN accessTokenIds)  — REVOKE
  //   4. pivot.repository.destroy (applicationId)          — clear pivot
  //   5. client.repository.destroy (id IN clientIds)       — delete clients
  //   6. application.repository.destroy (id = applicationId) — delete application
  //   ACCESS TOKENS: must NOT be deleted
  // ─────────────────────────────────────────────────────────────────────────────

  describe('deprovision()', () => {
    const APPLICATION_ID = 'app-uuid-1111';
    const CLIENT_ID_A = 'client-uuid-aaaa';
    const CLIENT_ID_B = 'client-uuid-bbbb';
    const ACCESS_TOKEN_ID_1 = 'at-uuid-1111';
    const ACCESS_TOKEN_ID_2 = 'at-uuid-2222';

    // Repository mocks — object literals with `.get` and `.repository.destroy`
    let mockPivotRepo: {
      get: jest.Mock;
      repository: { destroy: jest.Mock };
    };
    let mockAccessTokenRepo: {
      get: jest.Mock;
      repository: { destroy: jest.Mock };
    };
    let mockRefreshTokenRepo: {
      get: jest.Mock;
      repository: { destroy: jest.Mock };
    };
    let mockClientRepo: {
      get: jest.Mock;
      repository: { destroy: jest.Mock };
    };
    let mockApplicationRepo: {
      get: jest.Mock;
      repository: { destroy: jest.Mock };
    };

    let deprovisionAdapter: OAuthApplicationProvisionerAdapter;

    beforeEach(async () => {
      jest.clearAllMocks();

      mockPivotRepo = {
        get: jest.fn(),
        repository: { destroy: jest.fn().mockResolvedValue(undefined) },
      };
      mockAccessTokenRepo = {
        get: jest.fn(),
        repository: { destroy: jest.fn().mockResolvedValue(undefined) },
      };
      mockRefreshTokenRepo = {
        get: jest.fn(),
        repository: { destroy: jest.fn().mockResolvedValue(undefined) },
      };
      mockClientRepo = {
        get: jest.fn(),
        repository: { destroy: jest.fn().mockResolvedValue(undefined) },
      };
      mockApplicationRepo = {
        get: jest.fn(),
        repository: { destroy: jest.fn().mockResolvedValue(undefined) },
      };

      const moduleRef = await Test.createTestingModule({
        providers: [
          OAuthApplicationProvisionerAdapter,
          { provide: OAuthCreateApplicationHandler, useValue: { main: jest.fn() } },
          { provide: OAuthCreateClientHandler, useValue: { main: jest.fn() } },
          { provide: OAuthCreateApplicationClientService, useValue: { main: jest.fn() } },
          { provide: OAuthSequelizeApplicationClientRepository, useValue: mockPivotRepo },
          { provide: OAuthSequelizeAccessTokenRepository, useValue: mockAccessTokenRepo },
          { provide: OAuthSequelizeRefreshTokenRepository, useValue: mockRefreshTokenRepo },
          { provide: OAuthSequelizeClientRepository, useValue: mockClientRepo },
          { provide: OAuthSequelizeApplicationRepository, useValue: mockApplicationRepo },
        ],
      }).compile();

      deprovisionAdapter = moduleRef.get(OAuthApplicationProvisionerAdapter);
    });

    it('(a) resolves clientIds via pivot get({ queryStatement: { where: { applicationId } } })', async () => {
      const transaction = Symbol('tx') as any;
      // 1st call: pivot for this app's clients; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }, { clientId: CLIENT_ID_B }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockPivotRepo.get).toHaveBeenCalledWith(
        expect.objectContaining({
          queryStatement: expect.objectContaining({ where: { applicationId: APPLICATION_ID } }),
        }),
      );
    });

    it('(b) resolves accessTokenIds via access-token get({ queryStatement: { where: { clientId: Operator.in } } })', async () => {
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

      expect(mockAccessTokenRepo.get).toHaveBeenCalledWith(
        expect.objectContaining({
          queryStatement: expect.objectContaining({
            where: expect.objectContaining({
              clientId: expect.anything(),
            }),
          }),
        }),
      );
      // The `clientId` condition must reference both client IDs via Operator.in ('[in]' string key).
      // Using Operator.in (string) instead of Op.in (Symbol) so that criteria.implements()
      // can correctly convert it to Op.in via deepMapKeysOperators (which only processes
      // string keys — Symbol keys would be silently stripped, producing {} and throwing
      // Sequelize "Invalid value {}" at runtime).
      const call = mockAccessTokenRepo.get.mock.calls[0][0];
      const clientIdCondition = call.queryStatement.where.clientId;
      const values = clientIdCondition['[in]'] as string[];
      expect(values).toEqual(expect.arrayContaining([CLIENT_ID_A, CLIENT_ID_B]));
    });

    it('(c) hard-deletes refresh tokens with force:true and the SAME transaction from options', async () => {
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

      expect(mockRefreshTokenRepo.repository.destroy).toHaveBeenCalledWith(
        expect.objectContaining({
          force: true,
          transaction,
          where: expect.objectContaining({
            accessTokenId: expect.anything(),
          }),
        }),
      );
      // The accessTokenId condition must use Op.in (not Op.notIn or any other operator)
      // and cover both token IDs.
      const call = mockRefreshTokenRepo.repository.destroy.mock.calls[0][0];
      const atCondition = call.where.accessTokenId;
      expect(atCondition[Op.in]).toEqual(
        expect.arrayContaining([ACCESS_TOKEN_ID_1, ACCESS_TOKEN_ID_2]),
      );
    });

    it('(d1) hard-deletes pivot with force:true and threaded transaction', async () => {
      const transaction = Symbol('tx') as any;
      // 1st call: pivot for clients; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockPivotRepo.repository.destroy).toHaveBeenCalledWith(
        expect.objectContaining({
          force: true,
          transaction,
          where: { applicationId: APPLICATION_ID },
        }),
      );
    });

    it('(d2) hard-deletes client(s) with force:true and threaded transaction', async () => {
      const transaction = Symbol('tx') as any;
      // 1st call: pivot for clients; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }, { clientId: CLIENT_ID_B }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockClientRepo.repository.destroy).toHaveBeenCalledWith(
        expect.objectContaining({
          force: true,
          transaction,
          where: expect.objectContaining({
            id: expect.anything(),
          }),
        }),
      );
      // The id condition must use Op.in (not Op.notIn or any other operator)
      // and cover both client IDs.
      const call = mockClientRepo.repository.destroy.mock.calls[0][0];
      const idCondition = call.where.id;
      expect(idCondition[Op.in]).toEqual(expect.arrayContaining([CLIENT_ID_A, CLIENT_ID_B]));
    });

    it('(d3) hard-deletes application with force:true and threaded transaction', async () => {
      const transaction = Symbol('tx') as any;
      mockPivotRepo.get.mockResolvedValue([]); // empty pivot — no shared-client check needed
      mockAccessTokenRepo.get.mockResolvedValue([]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockApplicationRepo.repository.destroy).toHaveBeenCalledWith(
        expect.objectContaining({
          force: true,
          transaction,
          where: { id: APPLICATION_ID },
        }),
      );
    });

    it('(e) does NOT call access-token destroy at any point', async () => {
      const transaction = Symbol('tx') as any;
      // 1st call: pivot for clients; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([{ id: ACCESS_TOKEN_ID_1 }]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockAccessTokenRepo.repository.destroy).not.toHaveBeenCalled();
    });

    it('(f1) no-ops cleanly when there are no clients (empty pivot)', async () => {
      const transaction = Symbol('tx') as any;
      mockPivotRepo.get.mockResolvedValue([]); // empty pivot — no shared-client check

      await expect(
        deprovisionAdapter.deprovision(APPLICATION_ID, { transaction }),
      ).resolves.toBeUndefined();

      // Refresh-token step and client step must not be called
      expect(mockRefreshTokenRepo.repository.destroy).not.toHaveBeenCalled();
      expect(mockClientRepo.repository.destroy).not.toHaveBeenCalled();
      // Access-token get must not be called (nothing to look up)
      expect(mockAccessTokenRepo.get).not.toHaveBeenCalled();
      // Application still hard-deleted
      expect(mockApplicationRepo.repository.destroy).toHaveBeenCalled();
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

      expect(mockRefreshTokenRepo.repository.destroy).not.toHaveBeenCalled();
      // But pivot, client, and application must still be deleted
      expect(mockPivotRepo.repository.destroy).toHaveBeenCalled();
      expect(mockClientRepo.repository.destroy).toHaveBeenCalled();
      expect(mockApplicationRepo.repository.destroy).toHaveBeenCalled();
    });

    it('each delete is mandatory — FAIL if pivot destroy is removed', async () => {
      // This test proves the pivot destroy cannot be skipped.
      // We verify its call with the correct applicationId scope.
      const transaction = Symbol('tx') as any;
      // 1st call: pivot; 2nd call: shared-client check (no shared)
      mockPivotRepo.get
        .mockResolvedValueOnce([{ clientId: CLIENT_ID_A }])
        .mockResolvedValueOnce([]);
      mockAccessTokenRepo.get.mockResolvedValue([]);

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockPivotRepo.repository.destroy).toHaveBeenCalledWith(
        expect.objectContaining({ where: { applicationId: APPLICATION_ID } }),
      );
    });

    it('each delete is mandatory — FAIL if application destroy is removed', async () => {
      const transaction = Symbol('tx') as any;
      mockPivotRepo.get.mockResolvedValue([]); // empty pivot

      await deprovisionAdapter.deprovision(APPLICATION_ID, { transaction });

      expect(mockApplicationRepo.repository.destroy).toHaveBeenCalledTimes(1);
    });

    // Finding 4 — transaction-required guard (D6 contract)
    it('(guard) throws InternalServerErrorException when options.transaction is absent', async () => {
      // D6: deprovision() REQUIRES an active Sequelize transaction. The handler always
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
      let sharedPivotRepo: { get: jest.Mock; repository: { destroy: jest.Mock } };
      let sharedAccessTokenRepo: { get: jest.Mock; repository: { destroy: jest.Mock } };
      let sharedRefreshTokenRepo: { get: jest.Mock; repository: { destroy: jest.Mock } };
      let sharedClientRepo: { get: jest.Mock; repository: { destroy: jest.Mock } };
      let sharedApplicationRepo: { get: jest.Mock; repository: { destroy: jest.Mock } };

      beforeEach(async () => {
        jest.clearAllMocks();

        sharedPivotRepo = {
          get: jest.fn(),
          repository: { destroy: jest.fn().mockResolvedValue(undefined) },
        };
        sharedAccessTokenRepo = {
          get: jest.fn(),
          repository: { destroy: jest.fn().mockResolvedValue(undefined) },
        };
        sharedRefreshTokenRepo = {
          get: jest.fn(),
          repository: { destroy: jest.fn().mockResolvedValue(undefined) },
        };
        sharedClientRepo = {
          get: jest.fn(),
          repository: { destroy: jest.fn().mockResolvedValue(undefined) },
        };
        sharedApplicationRepo = {
          get: jest.fn(),
          repository: { destroy: jest.fn().mockResolvedValue(undefined) },
        };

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
            { provide: OAuthCreateApplicationHandler, useValue: { main: jest.fn() } },
            { provide: OAuthCreateClientHandler, useValue: { main: jest.fn() } },
            { provide: OAuthCreateApplicationClientService, useValue: { main: jest.fn() } },
            { provide: OAuthSequelizeApplicationClientRepository, useValue: sharedPivotRepo },
            { provide: OAuthSequelizeAccessTokenRepository, useValue: sharedAccessTokenRepo },
            { provide: OAuthSequelizeRefreshTokenRepository, useValue: sharedRefreshTokenRepo },
            { provide: OAuthSequelizeClientRepository, useValue: sharedClientRepo },
            { provide: OAuthSequelizeApplicationRepository, useValue: sharedApplicationRepo },
          ],
        }).compile();

        sharedClientAdapter = moduleRef.get(OAuthApplicationProvisionerAdapter);
      });

      const TX = Symbol('tx') as any;

      it('shared client is NOT destroyed; exclusively-owned client IS destroyed', async () => {
        await sharedClientAdapter.deprovision(APPLICATION_ID, { transaction: TX });

        // clientRepo.destroy must have been called
        expect(sharedClientRepo.repository.destroy).toHaveBeenCalled();
        const call = sharedClientRepo.repository.destroy.mock.calls[0][0];
        const destroyedIds = call.where.id[Op.in] as string[];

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
          const clientIdCondition = atCall.queryStatement.where.clientId;
          const collectedClientIds = clientIdCondition['[in]'] as string[];
          expect(collectedClientIds).not.toContain(SHARED_CLIENT_ID);
        }
        // If no access tokens, refresh token destroy must not be called
        expect(sharedRefreshTokenRepo.repository.destroy).not.toHaveBeenCalled();
      });

      it('pivot rows for this application are still deleted (the link dies; shared client survives)', async () => {
        await sharedClientAdapter.deprovision(APPLICATION_ID, { transaction: TX });

        expect(sharedPivotRepo.repository.destroy).toHaveBeenCalledWith(
          expect.objectContaining({
            force: true,
            transaction: TX,
            where: { applicationId: APPLICATION_ID },
          }),
        );
      });
    });
  });
});
