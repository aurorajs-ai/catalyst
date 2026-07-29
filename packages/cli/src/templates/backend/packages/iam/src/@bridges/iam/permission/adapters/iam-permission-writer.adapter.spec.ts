// TDD — RED phase for IamPermissionWriterAdapter
//
// Tests that each method on the adapter calls the correct iam services with the
// threaded RepositoryOptions (including transaction). Mock all iam services with
// object literals — the port is the contract, not the service internals.
//
// Per the cross-BC ports skill: mock the iam services directly (not the port)
// since we ARE testing the adapter (the supplier-side implementation).
//
// ESM workarounds: mock @api/graphql and all @aurorajs.dev packages to avoid
// pulling in ESM chains.

jest.mock('@api/graphql', () => ({}));
jest.mock('@aurorajs.dev/core-back', () => ({
  Operator: { eq: 'eq', in: 'in' },
}));
jest.mock('@app/iam/shared', () => ({
  BOOTSTRAP_ADMIN_ROLE_ID: 'a0000000-0000-4000-8000-000000000003',
}));
jest.mock('@app/iam/permission', () => ({
  IamCreatePermissionsService: class IamCreatePermissionsService {},
  IamFindPermissionService: class IamFindPermissionService {},
  IamDeletePermissionByIdService: class IamDeletePermissionByIdService {},
}));
jest.mock('@app/iam/permission-role', () => ({
  IamCreatePermissionsRolesService: class IamCreatePermissionsRolesService {},
  IamDeletePermissionsRolesService: class IamDeletePermissionsRolesService {},
  IamGetPermissionsRolesService: class IamGetPermissionsRolesService {},
}));
jest.mock('@app/iam/role', () => ({
  IamFindRoleByIdService: class IamFindRoleByIdService {},
}));
jest.mock('@bridges/iam/permission/ports', () => ({}));

import {
  IamCreatePermissionsService,
  IamDeletePermissionByIdService,
  IamFindPermissionService,
} from '@app/iam/permission';
import {
  IamCreatePermissionsRolesService,
  IamDeletePermissionsRolesService,
  IamGetPermissionsRolesService,
} from '@app/iam/permission-role';
import { IamFindRoleByIdService } from '@app/iam/role';
import { Test, TestingModule } from '@nestjs/testing';
import { IamPermissionWriterAdapter } from './iam-permission-writer.adapter';

// ─── Test data ───────────────────────────────────────────────────────────────

const PERM_ID = 'perm-uuid-1111';
const BC_ID = 'bc-uuid-2222';
const ROLE_ID = 'role-uuid-3333';
const PERM_NAME = 'my-app.access';
const FAKE_TX = Symbol('tx') as any;

const txOptions = {
  transaction: FAKE_TX,
  auditing: null,
};

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('IamPermissionWriterAdapter', () => {
  let adapter: IamPermissionWriterAdapter;

  const createService = { main: jest.fn() };
  const findService = { main: jest.fn() };
  const deleteByIdService = { main: jest.fn() };
  const createPermissionsRolesService = { main: jest.fn() };
  const deletePermissionsRolesService = { main: jest.fn() };
  const getPermissionsRolesService = { main: jest.fn() };
  const findRoleByIdService = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamPermissionWriterAdapter,
        { provide: IamCreatePermissionsService, useValue: createService },
        { provide: IamFindPermissionService, useValue: findService },
        { provide: IamDeletePermissionByIdService, useValue: deleteByIdService },
        { provide: IamCreatePermissionsRolesService, useValue: createPermissionsRolesService },
        { provide: IamDeletePermissionsRolesService, useValue: deletePermissionsRolesService },
        { provide: IamGetPermissionsRolesService, useValue: getPermissionsRolesService },
        { provide: IamFindRoleByIdService, useValue: findRoleByIdService },
      ],
    }).compile();

    adapter = module.get(IamPermissionWriterAdapter);
  });

  // ─── createForBoundedContext ────────────────────────────────────────────────

  describe('createForBoundedContext', () => {
    it('calls IamCreatePermissionsService.main with a single-item array and the repositoryOptions', async () => {
      createService.main.mockResolvedValue(undefined);

      await adapter.createForBoundedContext(
        { id: PERM_ID, name: PERM_NAME, boundedContextId: BC_ID },
        txOptions,
      );

      expect(createService.main).toHaveBeenCalledTimes(1);
      expect(createService.main).toHaveBeenCalledWith(
        [expect.objectContaining({ id: PERM_ID, name: PERM_NAME, boundedContextId: BC_ID })],
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: FAKE_TX }),
        }),
      );
    });
  });

  // ─── findIdByName ──────────────────────────────────────────────────────────

  describe('findIdByName', () => {
    it('calls IamFindPermissionService.main with a where:name query and returns the id when found', async () => {
      findService.main.mockResolvedValue({ id: PERM_ID, name: PERM_NAME });

      const result = await adapter.findIdByName(PERM_NAME, txOptions);

      expect(findService.main).toHaveBeenCalledWith(
        { where: { name: { eq: PERM_NAME } } },
        undefined,
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: FAKE_TX }),
        }),
      );
      expect(result).toBe(PERM_ID);
    });

    it('returns null when the permission is not found', async () => {
      findService.main.mockResolvedValue(null);

      const result = await adapter.findIdByName('nonexistent.access', txOptions);

      expect(result).toBeNull();
    });
  });

  // ─── deleteByName ──────────────────────────────────────────────────────────

  describe('deleteByName', () => {
    it('first deletes permission_role pivot rows then the permission — in that order', async () => {
      const callOrder: string[] = [];

      findService.main.mockResolvedValue({ id: PERM_ID, name: PERM_NAME });
      deletePermissionsRolesService.main.mockImplementation(async () => {
        callOrder.push('deletePermissionsRoles');
      });
      deleteByIdService.main.mockImplementation(async () => {
        callOrder.push('deletePermissionById');
      });

      await adapter.deleteByName(PERM_NAME, txOptions);

      expect(callOrder).toEqual(['deletePermissionsRoles', 'deletePermissionById']);
    });

    it('deletes permission_role rows by permissionId and threads the transaction', async () => {
      findService.main.mockResolvedValue({ id: PERM_ID, name: PERM_NAME });
      deletePermissionsRolesService.main.mockResolvedValue(undefined);
      deleteByIdService.main.mockResolvedValue(undefined);

      await adapter.deleteByName(PERM_NAME, txOptions);

      expect(deletePermissionsRolesService.main).toHaveBeenCalledWith(
        { where: { permissionId: { eq: PERM_ID } } },
        undefined,
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: FAKE_TX }),
        }),
      );
    });

    it('deletes the permission by id and threads the transaction', async () => {
      findService.main.mockResolvedValue({ id: PERM_ID, name: PERM_NAME });
      deletePermissionsRolesService.main.mockResolvedValue(undefined);
      deleteByIdService.main.mockResolvedValue(undefined);

      await adapter.deleteByName(PERM_NAME, txOptions);

      expect(deleteByIdService.main).toHaveBeenCalledWith(
        PERM_ID,
        undefined,
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: FAKE_TX }),
        }),
      );
    });

    it('is a no-op when the permission does not exist (findIdByName returns null)', async () => {
      findService.main.mockResolvedValue(null);

      await adapter.deleteByName('nonexistent.access', txOptions);

      expect(deletePermissionsRolesService.main).not.toHaveBeenCalled();
      expect(deleteByIdService.main).not.toHaveBeenCalled();
    });
  });

  // ─── attachToRole ──────────────────────────────────────────────────────────

  describe('attachToRole', () => {
    it('inserts the permission_role pivot and threads the transaction when not already attached', async () => {
      findRoleByIdService.main.mockResolvedValue({ id: ROLE_ID, name: 'Administrator' });
      getPermissionsRolesService.main.mockResolvedValue([]);
      createPermissionsRolesService.main.mockResolvedValue(undefined);

      await adapter.attachToRole(PERM_ID, ROLE_ID, txOptions);

      // Role lookup uses a fresh (non-transaction) handlerMeta
      expect(findRoleByIdService.main).toHaveBeenCalledWith(
        ROLE_ID,
        undefined,
        expect.objectContaining({
          repositoryOptions: expect.not.objectContaining({ transaction: FAKE_TX }),
        }),
      );
      expect(getPermissionsRolesService.main).toHaveBeenCalledWith(
        { where: { permissionId: { eq: PERM_ID }, roleId: { eq: ROLE_ID } } },
        undefined,
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: FAKE_TX }),
        }),
      );
      expect(createPermissionsRolesService.main).toHaveBeenCalledWith(
        [expect.objectContaining({ permissionId: PERM_ID, roleId: ROLE_ID })],
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: FAKE_TX }),
        }),
      );
    });

    it('is a no-op when the pivot already exists (idempotent)', async () => {
      findRoleByIdService.main.mockResolvedValue({ id: ROLE_ID, name: 'Administrator' });
      getPermissionsRolesService.main.mockResolvedValue([
        { permissionId: PERM_ID, roleId: ROLE_ID },
      ]);

      await adapter.attachToRole(PERM_ID, ROLE_ID, txOptions);

      expect(createPermissionsRolesService.main).not.toHaveBeenCalled();
    });

    it('(FIX 4) does NOT insert pivot when the role does not exist — logs + returns without throwing', async () => {
      // Role lookup returns null → role does not exist
      findRoleByIdService.main.mockResolvedValue(null);
      // pivot check and create should NOT be reached
      getPermissionsRolesService.main.mockResolvedValue([]);

      await expect(adapter.attachToRole(PERM_ID, ROLE_ID, txOptions)).resolves.toBeUndefined();

      // Pivot must NOT be inserted
      expect(createPermissionsRolesService.main).not.toHaveBeenCalled();
    });
  });

  // ─── attachToBootstrapAdminRole ─────────────────────────────────────────────
  //
  // Intent method on top of attachToRole: hardcodes the target role to
  // BOOTSTRAP_ADMIN_ROLE_ID so consumers (e.g. HubCreateAppHandler) no longer
  // need to import that iam constant across the BC boundary (HR-BRIDGES-001).

  describe('attachToBootstrapAdminRole', () => {
    const BOOTSTRAP_ADMIN_ROLE_ID = 'a0000000-0000-4000-8000-000000000003';

    it('attaches the permission to the bootstrap Administrator role', async () => {
      findRoleByIdService.main.mockResolvedValue({
        id: BOOTSTRAP_ADMIN_ROLE_ID,
        name: 'Administrator',
      });
      getPermissionsRolesService.main.mockResolvedValue([]);
      createPermissionsRolesService.main.mockResolvedValue(undefined);

      await adapter.attachToBootstrapAdminRole(PERM_ID, txOptions);

      expect(findRoleByIdService.main).toHaveBeenCalledWith(
        BOOTSTRAP_ADMIN_ROLE_ID,
        undefined,
        expect.anything(),
      );
      expect(createPermissionsRolesService.main).toHaveBeenCalledWith(
        [expect.objectContaining({ permissionId: PERM_ID, roleId: BOOTSTRAP_ADMIN_ROLE_ID })],
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: FAKE_TX }),
        }),
      );
    });

    it('is a no-op when the bootstrap Administrator role does not exist (self-heals on next boot)', async () => {
      findRoleByIdService.main.mockResolvedValue(null);
      getPermissionsRolesService.main.mockResolvedValue([]);

      await expect(adapter.attachToBootstrapAdminRole(PERM_ID, txOptions)).resolves.toBeUndefined();

      expect(createPermissionsRolesService.main).not.toHaveBeenCalled();
    });

    it('is idempotent — no-op when the pivot already exists', async () => {
      findRoleByIdService.main.mockResolvedValue({
        id: BOOTSTRAP_ADMIN_ROLE_ID,
        name: 'Administrator',
      });
      getPermissionsRolesService.main.mockResolvedValue([
        { permissionId: PERM_ID, roleId: BOOTSTRAP_ADMIN_ROLE_ID },
      ]);

      await adapter.attachToBootstrapAdminRole(PERM_ID, txOptions);

      expect(createPermissionsRolesService.main).not.toHaveBeenCalled();
    });
  });
});
