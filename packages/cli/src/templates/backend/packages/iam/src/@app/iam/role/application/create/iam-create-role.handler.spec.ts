import { IamAccount, IamCreateRoleInput } from '@api/graphql.js';
import { IamGetPermissionsService } from '@app/iam/permission/index.js';
import { IamCreateRoleService, IamFindRoleByIdService } from '@app/iam/role/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamCreateRoleHandler } from './iam-create-role.handler.js';

const ROLE_ID = 'a1111111-a111-4111-8111-111111111111';
const PERMISSION_ID_A = 'b1111111-b111-4111-8111-111111111111';
const PERMISSION_ID_DANGLING = 'b3333333-b333-4333-8333-333333333333';
const ACCOUNT_ID_A = 'c1111111-c111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildPayload = (overrides: Partial<IamCreateRoleInput> = {}): IamCreateRoleInput => ({
  id: ROLE_ID,
  name: 'Editor',
  code: null,
  defaultRedirection: null,
  hasHiddenVerticalNavigation: false,
  isMaster: false,
  permissionIds: [],
  accountIds: [],
  ...overrides,
});

const buildCurrentAccount = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1', 'p2'] },
    ...overrides,
  }) as unknown as IamAccount;

describe('IamCreateRoleHandler', () => {
  let handler: IamCreateRoleHandler;
  let createService: { main: Mock };
  let findByIdService: { main: Mock };
  let getPermissionsService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue({ id: ROLE_ID }) };
    getPermissionsService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCreateRoleHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamCreateRoleService, useValue: createService },
        { provide: IamFindRoleByIdService, useValue: findByIdService },
        { provide: IamGetPermissionsService, useValue: getPermissionsService },
      ],
    }).compile();

    handler = module.get<IamCreateRoleHandler>(IamCreateRoleHandler);
  });

  it('creates a role with no permissionIds without checking permissions', async () => {
    await handler.main(buildPayload(), buildCurrentAccount());

    expect(createService.main).toHaveBeenCalledTimes(1);
    expect(getPermissionsService.main).not.toHaveBeenCalled();
  });

  it('rejects when a caller without SUDO grants a permission they do not hold', async () => {
    getPermissionsService.main.mockResolvedValueOnce([{ id: PERMISSION_ID_A, name: 'forbidden' }]);

    const payload = buildPayload({ permissionIds: [PERMISSION_ID_A] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientRolePermissions' },
    });
    expect(createService.main).not.toHaveBeenCalled();

    // Aurora Query DSL: the lookup targets the exact requested id set via `in`, not a broader
    // unbounded read — proves the guard queries by id rather than scanning all permissions.
    expect(getPermissionsService.main).toHaveBeenCalledWith({
      where: { id: { in: [PERMISSION_ID_A] } },
    });
  });

  it('allows a caller with the permission to grant it', async () => {
    getPermissionsService.main.mockResolvedValueOnce([{ id: PERMISSION_ID_A, name: 'p1' }]);

    const payload = buildPayload({ permissionIds: [PERMISSION_ID_A] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to grant any permission, skipping the permission lookup', async () => {
    const payload = buildPayload({ permissionIds: [PERMISSION_ID_A] });
    const caller = buildCurrentAccount({ dPermissions: { all: [IamPermissions.SUDO] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(getPermissionsService.main).not.toHaveBeenCalled();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  // --- A1: fail closed on a dangling permission id --------------------------------------------
  it('rejects when a permission id does not resolve to any permission, even if the caller holds SUDO-adjacent names', async () => {
    // Only PERMISSION_ID_A resolves; PERMISSION_ID_DANGLING does not — the lookup returns fewer
    // rows than the distinct requested ids. `iam_permission_role` has no FK on `permission_id`
    // and seed ids are deterministic uuidv5, so a dangling id today becomes a real grant the
    // moment that permission is seeded later.
    getPermissionsService.main.mockResolvedValueOnce([{ id: PERMISSION_ID_A, name: 'p1' }]);

    const payload = buildPayload({
      permissionIds: [PERMISSION_ID_A, PERMISSION_ID_DANGLING],
    });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientRolePermissions' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  // --- B4: accountIds and the "resulting permissions" rule -----------------------------------
  // On create, the resulting permission set of the new role is EXACTLY `payload.permissionIds`
  // — there is no prior state to diff against, so attaching an account (`accountIds`) can only
  // ever hand it a permission that `permissionIds` itself is granting IN THE SAME REQUEST. That
  // makes the permissionIds guard above (which fires whenever a non-SUDO caller requests a
  // permission it does not hold) already a COMPLETE guard against this vector on create: no
  // payload can pass the permissionIds guard and still grant an account a permission the caller
  // lacks, because both checks compare the identical `resultingPermissionNames` against the
  // identical `callerPermissions`. Measured directly: a naive standalone accountIds guard here
  // (reject/allow/SUDO-allow) turned out to be UNREACHABLE — it never independently altered the
  // outcome, so those tests passed even with no accountIds guard wired in, which is exactly the
  // tautological-test smell this codebase's testing conventions warn against. No extra guard is
  // added here; this test documents the coverage instead of asserting on dead code. The
  // update-by-id handler DOES need its own accountIds guard, because there permissions can
  // already exist on the role from an earlier request (see its specs).
  it('accountIds cannot escalate past the permissionIds guard on create (no independent guard needed)', async () => {
    getPermissionsService.main.mockResolvedValueOnce([{ id: PERMISSION_ID_A, name: 'forbidden' }]);

    const payload = buildPayload({
      permissionIds: [PERMISSION_ID_A],
      accountIds: [ACCOUNT_ID_A],
    });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientRolePermissions' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });
});
