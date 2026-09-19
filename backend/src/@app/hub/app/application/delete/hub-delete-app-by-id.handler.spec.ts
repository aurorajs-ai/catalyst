// TDD — RED→GREEN for HubDeleteAppByIdHandler (add-hub-app-deprovisioning, design D6)
//
// Strategy: test the HANDLER directly, NOT the @Auth-decorated resolver/controller.
// (Jest+@Auth ESM limitation — project memory reference_jest_auth_esm_limitation)
//
// The handler opens a Drizzle transaction (callback-scoped), resolves the app first (NotFound before TX),
// then inside the TX: deprovision → deleteById. Any throw rolls back.
//
// Decorator-fires-in-TestingModule gotcha:
//   @EmitEvent('hub.app.deleted') on main() reads this.eventEmitter — EventEmitter2 must
//   be provided. @Format(HubAppFieldSchema) also wraps main(); the return value is
//   serialized through the schema (fields not masked → no issue for HubApp identity fields).

// — vi.mock hoisting (dependency-isolation workarounds) —————————————————————
vi.mock('@api/graphql.js', () => ({}));
// The handler deep-imports its services (cycle-proofing — see the handler's
// import comment), so the DEEP paths carry the canonical stub classes; the
// barrel mock ALIASES them (same class identity) because the spec's DI
// providers reference the classes via the barrel — two distinct classes would
// break Nest's paramtype-token matching ("can't resolve dependencies").
vi.mock('@app/hub/app/application/delete/hub-delete-app-by-id.service.js', () => ({
  HubDeleteAppByIdService: class HubDeleteAppByIdService {},
}));
vi.mock('@app/hub/app/application/find/hub-find-app-by-id.service.js', () => ({
  HubFindAppByIdService: class HubFindAppByIdService {},
}));
vi.mock('@app/hub/app/index.js', async () => {
  const deleteMod = await vi.importMock<
    typeof import('@app/hub/app/application/delete/hub-delete-app-by-id.service.js')
  >('@app/hub/app/application/delete/hub-delete-app-by-id.service');
  const findMod = await vi.importMock<
    typeof import('@app/hub/app/application/find/hub-find-app-by-id.service.js')
  >('@app/hub/app/application/find/hub-find-app-by-id.service');
  return {
    HubDeleteAppByIdService: deleteMod.HubDeleteAppByIdService,
    HubFindAppByIdService: findMod.HubFindAppByIdService,
  };
});
vi.mock('@app/hub/app/domain/index.js', () => ({
  HubAppFieldSchema: [],
  hubAppAccessPermissionName: (code: string) => `hub.app.${code}.access`,
}));
vi.mock('@bridges/o-auth/application/index.js', () => ({
  IOAuthApplicationProvisioner: class IOAuthApplicationProvisioner {},
  OAUTH_APPLICATION_PROVISIONER: 'OAUTH_APPLICATION_PROVISIONER',
}));
vi.mock('@bridges/iam/permission/index.js', () => ({
  IAM_PERMISSION_WRITER: 'IAM_PERMISSION_WRITER',
}));
vi.mock('@bridges/iam/bounded-context/index.js', () => ({
  IAM_BOUNDED_CONTEXT_WRITER: 'IAM_BOUNDED_CONTEXT_WRITER',
}));

// — imports ——————————————————————————————————————————————————————————————————
import { HubDeleteAppByIdService, HubFindAppByIdService } from '@app/hub/app/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context/index.js';
import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission/index.js';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application/index.js';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { HubDeleteAppByIdHandler } from './hub-delete-app-by-id.handler.js';

// ─── helpers ────────────────────────────────────────────────────────────────

const APP_ID = 'hub-app-uuid-1111';
const APPLICATION_ID = 'oauth-app-uuid-2222';

function buildApp() {
  return {
    id: APP_ID,
    applicationId: APPLICATION_ID,
    code: 'myapp',
    name: 'My App',
    isActive: true,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
  };
}

function buildHandlerMeta() {
  return {
    timezone: 'UTC',
    repositoryOptions: { auditing: null },
  };
}

// ─── suite ──────────────────────────────────────────────────────────────────

describe('HubDeleteAppByIdHandler', () => {
  let handler: HubDeleteAppByIdHandler;

  // mocks
  const mockEventEmitter = { emit: vi.fn() };
  const mockFindByIdService = { main: vi.fn() };
  const mockDeleteByIdService = { main: vi.fn() };
  const mockProvisioner = { deprovision: vi.fn() };
  const mockPermissionWriter = {
    createForBoundedContext: vi.fn(),
    findIdByName: vi.fn(),
    deleteByName: vi.fn(),
    attachToRole: vi.fn(),
  };
  const mockBoundedContextWriter = {
    createForApp: vi.fn(),
    findIdByName: vi.fn(),
    deleteByName: vi.fn(),
  };

  // db.transaction mock (Drizzle callback-scoped tx): runs the callback synchronously
  const mockTransaction = Symbol('tx');
  const mockDb = {
    transaction: vi.fn().mockImplementation(async (cb: (t: any) => Promise<any>) => {
      return cb(mockTransaction);
    }),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    mockFindByIdService.main.mockResolvedValue(buildApp());
    mockDeleteByIdService.main.mockResolvedValue(undefined);
    mockProvisioner.deprovision.mockResolvedValue(undefined);
    mockPermissionWriter.deleteByName.mockResolvedValue(undefined);
    mockBoundedContextWriter.deleteByName.mockResolvedValue(undefined);

    mockDb.transaction.mockImplementation(async (cb: (t: any) => Promise<any>) => {
      return cb(mockTransaction);
    });

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        HubDeleteAppByIdHandler,
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: HubFindAppByIdService, useValue: mockFindByIdService },
        { provide: HubDeleteAppByIdService, useValue: mockDeleteByIdService },
        { provide: OAUTH_APPLICATION_PROVISIONER, useValue: mockProvisioner },
        { provide: DRIZZLE_CONNECTION, useValue: mockDb },
        { provide: IAM_PERMISSION_WRITER, useValue: mockPermissionWriter },
        { provide: IAM_BOUNDED_CONTEXT_WRITER, useValue: mockBoundedContextWriter },
      ],
    }).compile();

    handler = moduleRef.get(HubDeleteAppByIdHandler);
  });

  // ─── (sec) eager-load stripping on the WRITE path (security review F1) ─────
  // Same divergence the four hub/app READ paths already close. It stopped being harmless when
  // `HubApp.accounts` became resolvable: `IamAccount` declares no masked-type scalar, so an
  // eager load hands the whole row — `dPermissions` included — to a caller with `hub.app.delete`.
  //
  // EVERY service call, not just the first. Judgment Day round 2 measured the gap these
  // assertions used to leave: the handler sanitised the step-1 read and then forwarded the RAW
  // `constraint` to `deleteByIdService.main`, and a suite that only read
  // `mockFindByIdService.main.mock.calls` stayed green through it. Any NEW service call that
  // takes the constraint must be added to this collector, or it is unguarded.

  function constraintsPassedToEveryService(): unknown[] {
    return [
      ...mockFindByIdService.main.mock.calls.map((call: unknown[]) => call[1]),
      ...mockDeleteByIdService.main.mock.calls.map((call: unknown[]) => call[1]),
    ];
  }

  it('(sec-1) strips DSL `relations` from constraint on every service call', async () => {
    await handler.main(APP_ID, { relations: { accounts: true } } as never, buildHandlerMeta());

    const constraints = constraintsPassedToEveryService();
    expect(constraints).toHaveLength(2);
    for (const constraint of constraints) {
      expect(constraint).not.toHaveProperty('relations');
    }
  });

  it('(sec-2) strips legacy `include` from constraint on every service call', async () => {
    await handler.main(APP_ID, { include: ['accounts'] } as never, buildHandlerMeta());

    const constraints = constraintsPassedToEveryService();
    expect(constraints).toHaveLength(2);
    for (const constraint of constraints) {
      expect(constraint).not.toHaveProperty('include');
    }
  });

  it('(sec-3) preserves `where` after stripping the eager-load keys, on every service call', async () => {
    await handler.main(
      APP_ID,
      { relations: { accounts: true }, where: { isActive: true } } as never,
      buildHandlerMeta(),
    );

    const constraints = constraintsPassedToEveryService();
    expect(constraints).toHaveLength(2);
    for (const constraint of constraints) {
      expect(constraint).toEqual({ where: { isActive: true } });
    }
  });

  // ─── Security (close-hub-accounts-query-oracle): a reference to `accounts` is an
  //     EXISTS oracle over IamAccount — rejected with a 403 before ANY read, write, or
  //     transaction is opened. ────────────────────────────────────────────────

  it('(oracle-1) rejects an accounts reference in constraint with 403, opens no transaction, calls no service', async () => {
    const rejection = await handler
      .main(
        APP_ID,
        { where: { 'accounts.email': { eq: 'user@example.test' } } },
        buildHandlerMeta(),
      )
      .catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(ForbiddenException);
    expect((rejection as ForbiddenException).getResponse()).toMatchObject({
      statusCode: 403,
      params: { path: 'accounts.email', aggregate: 'HubApp' },
    });
    expect(mockFindByIdService.main).not.toHaveBeenCalled();
    expect(mockDb.transaction).not.toHaveBeenCalled();
    expect(mockProvisioner.deprovision).not.toHaveBeenCalled();
    expect(mockDeleteByIdService.main).not.toHaveBeenCalled();
    expect(mockPermissionWriter.deleteByName).not.toHaveBeenCalled();
    expect(mockBoundedContextWriter.deleteByName).not.toHaveBeenCalled();
  });

  // ─── (a) success path ──────────────────────────────────────────────────────

  it('(a) reads the app, calls deprovision then deleteByIdService inside ONE transaction', async () => {
    const meta = buildHandlerMeta();
    const callOrder: string[] = [];

    mockProvisioner.deprovision.mockImplementation(async () => {
      callOrder.push('deprovision');
    });
    mockDeleteByIdService.main.mockImplementation(async () => {
      callOrder.push('delete');
    });

    await handler.main(APP_ID, undefined, meta);

    // find is called before the transaction
    expect(mockFindByIdService.main).toHaveBeenCalledWith(APP_ID, undefined, meta);
    // transaction opened
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
    // deprovision called with the app's applicationId and the transaction
    expect(mockProvisioner.deprovision).toHaveBeenCalledWith(
      APPLICATION_ID,
      expect.objectContaining({ transaction: mockTransaction }),
    );
    // delete called inside the transaction
    expect(mockDeleteByIdService.main).toHaveBeenCalledWith(
      APP_ID,
      undefined,
      expect.objectContaining({
        repositoryOptions: expect.objectContaining({ transaction: mockTransaction }),
      }),
    );
    // ordering: deprovision before delete
    expect(callOrder).toEqual(['deprovision', 'delete']);
  });

  // Regression pin for the corrected header semantics: the Drizzle engine threads
  // repositoryOptions.transaction through reads, so deleteByIdService's INTERNAL
  // existence read joins the TX via txMeta; only the Step-1 read stays outside
  // (by design — it runs before the transaction opens).
  it('(a-tx) Step-1 read carries no tx; deleteByIdService meta preserves caller options AND carries the tx', async () => {
    const meta = buildHandlerMeta();

    await handler.main(APP_ID, undefined, meta);

    // Step-1 read runs pre-TX: caller meta forwarded untouched (no transaction).
    const [, , findMeta] = mockFindByIdService.main.mock.calls[0];
    expect(findMeta).toBe(meta);
    expect(findMeta.repositoryOptions.transaction).toBeUndefined();

    // deleteByIdService receives txMeta: caller repositoryOptions spread + tx handle
    // added — its internal existence read and the destroy both join the TX.
    const [, , deleteMeta] = mockDeleteByIdService.main.mock.calls[0];
    expect(deleteMeta.repositoryOptions).toEqual({
      auditing: null,
      transaction: mockTransaction,
    });
  });

  it('(a) returns the found app after the transaction commits', async () => {
    const app = buildApp();
    mockFindByIdService.main.mockResolvedValue(app);

    const result = await handler.main(APP_ID, undefined, buildHandlerMeta());

    expect(result).toMatchObject({ id: APP_ID });
  });

  // ─── (b) rollback: deprovision throws ─────────────────────────────────────

  it('(b) rejects when deprovision throws, and deleteByIdService is NOT called', async () => {
    mockProvisioner.deprovision.mockRejectedValue(new Error('OAuth teardown failed'));

    await expect(handler.main(APP_ID, undefined, buildHandlerMeta())).rejects.toThrow(
      'OAuth teardown failed',
    );

    expect(mockDeleteByIdService.main).not.toHaveBeenCalled();
    // transaction was still opened
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
  });

  it('(b) rejects when deleteByIdService throws (rollback from the DB side)', async () => {
    mockDeleteByIdService.main.mockRejectedValue(new Error('HubApp delete failed'));

    await expect(handler.main(APP_ID, undefined, buildHandlerMeta())).rejects.toThrow(
      'HubApp delete failed',
    );
  });

  // ─── (c) NotFound before transaction ──────────────────────────────────────

  it('(c) throws NotFoundException BEFORE opening the transaction when the app is missing', async () => {
    mockFindByIdService.main.mockResolvedValue(null);

    await expect(handler.main(APP_ID, undefined, buildHandlerMeta())).rejects.toThrow(
      NotFoundException,
    );

    // transaction must NOT have been opened
    expect(mockDb.transaction).not.toHaveBeenCalled();
    // deprovision must NOT have been called
    expect(mockProvisioner.deprovision).not.toHaveBeenCalled();
  });

  // ─── IAM writes (D4, H2.5 tasks 4.1/4.2) ────────────────────────────────

  describe('IAM permission + bounded-context removal inside deprovisioning TX (D4)', () => {
    it('(d) calls permissionWriter.deleteByName with hub.app.<code>.access inside the transaction', async () => {
      await handler.main(APP_ID, undefined, buildHandlerMeta());

      expect(mockPermissionWriter.deleteByName).toHaveBeenCalledWith(
        'hub.app.myapp.access',
        expect.objectContaining({ transaction: mockTransaction }),
      );
    });

    it('(d) calls boundedContextWriter.deleteByName with the app code inside the transaction', async () => {
      await handler.main(APP_ID, undefined, buildHandlerMeta());

      expect(mockBoundedContextWriter.deleteByName).toHaveBeenCalledWith(
        'myapp',
        expect.objectContaining({ transaction: mockTransaction }),
      );
    });

    it('(d) deletes permission BEFORE bounded-context (leaf-first order)', async () => {
      const callOrder: string[] = [];

      mockPermissionWriter.deleteByName.mockImplementation(async () => {
        callOrder.push('deletePermission');
      });
      mockBoundedContextWriter.deleteByName.mockImplementation(async () => {
        callOrder.push('deleteBC');
      });

      await handler.main(APP_ID, undefined, buildHandlerMeta());

      expect(callOrder).toEqual(['deletePermission', 'deleteBC']);
    });

    it('(d) IAM removals happen AFTER OAuth deprovision and HubApp delete', async () => {
      const callOrder: string[] = [];

      mockProvisioner.deprovision.mockImplementation(async () => {
        callOrder.push('deprovision');
      });
      mockDeleteByIdService.main.mockImplementation(async () => {
        callOrder.push('deleteHubApp');
      });
      mockPermissionWriter.deleteByName.mockImplementation(async () => {
        callOrder.push('deletePermission');
      });
      mockBoundedContextWriter.deleteByName.mockImplementation(async () => {
        callOrder.push('deleteBC');
      });

      await handler.main(APP_ID, undefined, buildHandlerMeta());

      // Order: deprovision → deleteHubApp → deletePermission → deleteBC
      const deprovisionIdx = callOrder.indexOf('deprovision');
      const deleteHubAppIdx = callOrder.indexOf('deleteHubApp');
      const deletePermIdx = callOrder.indexOf('deletePermission');
      const deleteBcIdx = callOrder.indexOf('deleteBC');

      expect(deprovisionIdx).toBeLessThan(deletePermIdx);
      expect(deleteHubAppIdx).toBeLessThan(deletePermIdx);
      expect(deletePermIdx).toBeLessThan(deleteBcIdx);
    });

    it('(d) rollback: permissionWriter.deleteByName throwing rolls back the whole TX', async () => {
      mockPermissionWriter.deleteByName.mockRejectedValue(new Error('Permission delete failed'));

      await expect(handler.main(APP_ID, undefined, buildHandlerMeta())).rejects.toThrow(
        'Permission delete failed',
      );

      // BC removal must NOT have been called (thrown before reaching it)
      expect(mockBoundedContextWriter.deleteByName).not.toHaveBeenCalled();
      // Transaction was opened
      expect(mockDb.transaction).toHaveBeenCalledTimes(1);
    });

    it('(d) rollback: boundedContextWriter.deleteByName throwing leaves HubApp + permission + BC intact', async () => {
      mockBoundedContextWriter.deleteByName.mockRejectedValue(new Error('BC delete failed'));

      await expect(handler.main(APP_ID, undefined, buildHandlerMeta())).rejects.toThrow(
        'BC delete failed',
      );

      expect(mockDb.transaction).toHaveBeenCalledTimes(1);
    });
  });
});
