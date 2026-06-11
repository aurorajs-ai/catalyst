// TDD — RED→GREEN for HubDeleteAppByIdHandler (add-hub-app-deprovisioning, design D6)
//
// Strategy: test the HANDLER directly, NOT the @Auth-decorated resolver/controller.
// (Jest+@Auth ESM limitation — project memory reference_jest_auth_esm_limitation)
//
// The handler opens a Sequelize transaction, resolves the app first (NotFound before TX),
// then inside the TX: deprovision → deleteById. Any throw rolls back.
//
// Decorator-fires-in-TestingModule gotcha:
//   @EmitEvent('hub.app.deleted') on main() reads this.eventEmitter — EventEmitter2 must
//   be provided. @Format(HubAppFieldSchema) also wraps main(); the return value is
//   serialized through the schema (fields not masked → no issue for HubApp identity fields).

// — jest.mock hoisting (ESM workarounds) ————————————————————————————————————
jest.mock('@api/graphql', () => ({}));
jest.mock('@app/hub/app', () => ({
  HubDeleteAppByIdService: class HubDeleteAppByIdService {},
  HubFindAppByIdService: class HubFindAppByIdService {},
}));
jest.mock('@app/hub/app/domain', () => ({
  HubAppFieldSchema: [],
}));
jest.mock('@bridges/o-auth/application/ports', () => ({
  IOAuthApplicationProvisioner: class IOAuthApplicationProvisioner {},
}));
jest.mock('@bridges/o-auth/application/ports/o-auth-application-provisioner.token', () => ({
  OAUTH_APPLICATION_PROVISIONER: 'OAUTH_APPLICATION_PROVISIONER',
}));
jest.mock('@bridges/iam/permission/ports/iam-permission-writer.token', () => ({
  IAM_PERMISSION_WRITER: 'IAM_PERMISSION_WRITER',
}));
jest.mock('@bridges/iam/bounded-context/ports/iam-bounded-context-writer.token', () => ({
  IAM_BOUNDED_CONTEXT_WRITER: 'IAM_BOUNDED_CONTEXT_WRITER',
}));
jest.mock('sequelize-typescript', () => ({
  Sequelize: class Sequelize {},
}));

// — imports ——————————————————————————————————————————————————————————————————
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { HubDeleteAppByIdService, HubFindAppByIdService } from '@app/hub/app';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application/ports/o-auth-application-provisioner.token';
import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission/ports/iam-permission-writer.token';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context/ports/iam-bounded-context-writer.token';
import { Sequelize } from 'sequelize-typescript';
import { HubDeleteAppByIdHandler } from './hub-delete-app-by-id.handler';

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
  const mockEventEmitter = { emit: jest.fn() };
  const mockFindByIdService = { main: jest.fn() };
  const mockDeleteByIdService = { main: jest.fn() };
  const mockProvisioner = { deprovision: jest.fn() };
  const mockPermissionWriter = {
    createForBoundedContext: jest.fn(),
    findIdByName: jest.fn(),
    deleteByName: jest.fn(),
    attachToRole: jest.fn(),
  };
  const mockBoundedContextWriter = {
    createForApp: jest.fn(),
    findIdByName: jest.fn(),
    deleteByName: jest.fn(),
  };

  // Sequelize.transaction mock: runs the callback synchronously
  const mockTransaction = Symbol('tx');
  const mockSequelize = {
    transaction: jest.fn().mockImplementation(async (cb: (t: any) => Promise<any>) => {
      return cb(mockTransaction);
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    mockFindByIdService.main.mockResolvedValue(buildApp());
    mockDeleteByIdService.main.mockResolvedValue(undefined);
    mockProvisioner.deprovision.mockResolvedValue(undefined);
    mockPermissionWriter.deleteByName.mockResolvedValue(undefined);
    mockBoundedContextWriter.deleteByName.mockResolvedValue(undefined);

    mockSequelize.transaction.mockImplementation(async (cb: (t: any) => Promise<any>) => {
      return cb(mockTransaction);
    });

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        HubDeleteAppByIdHandler,
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: HubFindAppByIdService, useValue: mockFindByIdService },
        { provide: HubDeleteAppByIdService, useValue: mockDeleteByIdService },
        { provide: OAUTH_APPLICATION_PROVISIONER, useValue: mockProvisioner },
        { provide: Sequelize, useValue: mockSequelize },
        { provide: IAM_PERMISSION_WRITER, useValue: mockPermissionWriter },
        { provide: IAM_BOUNDED_CONTEXT_WRITER, useValue: mockBoundedContextWriter },
      ],
    }).compile();

    handler = moduleRef.get(HubDeleteAppByIdHandler);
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
    expect(mockSequelize.transaction).toHaveBeenCalledTimes(1);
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
    expect(mockSequelize.transaction).toHaveBeenCalledTimes(1);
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
    expect(mockSequelize.transaction).not.toHaveBeenCalled();
    // deprovision must NOT have been called
    expect(mockProvisioner.deprovision).not.toHaveBeenCalled();
  });

  // ─── IAM writes (D4, H2.5 tasks 4.1/4.2) ────────────────────────────────

  describe('IAM permission + bounded-context removal inside deprovisioning TX (D4)', () => {
    it('(d) calls permissionWriter.deleteByName with code.access inside the transaction', async () => {
      await handler.main(APP_ID, undefined, buildHandlerMeta());

      expect(mockPermissionWriter.deleteByName).toHaveBeenCalledWith(
        'myapp.access',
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
      expect(mockSequelize.transaction).toHaveBeenCalledTimes(1);
    });

    it('(d) rollback: boundedContextWriter.deleteByName throwing leaves HubApp + permission + BC intact', async () => {
      mockBoundedContextWriter.deleteByName.mockRejectedValue(new Error('BC delete failed'));

      await expect(handler.main(APP_ID, undefined, buildHandlerMeta())).rejects.toThrow(
        'BC delete failed',
      );

      expect(mockSequelize.transaction).toHaveBeenCalledTimes(1);
    });
  });
});
