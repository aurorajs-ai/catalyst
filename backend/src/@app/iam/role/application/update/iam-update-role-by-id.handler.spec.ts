import { IamAccount, IamPermission, IamRole, IamUpdateRoleByIdInput } from '@api/graphql.js';
import { IamGetPermissionsService } from '@app/iam/permission/index.js';
import { IamFindRoleByIdService, IamUpdateRoleByIdService } from '@app/iam/role/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamUpdateRoleByIdHandler } from './iam-update-role-by-id.handler.js';

const ROLE_ID = 'a1111111-a111-4111-8111-111111111111';
const PERMISSION_ID_HELD = 'b1111111-b111-4111-8111-111111111111';
const PERMISSION_ID_FORBIDDEN = 'b2222222-b222-4222-8222-222222222222';
const PERMISSION_ID_DANGLING = 'b3333333-b333-4333-8333-333333333333';
const ACCOUNT_ID_A = 'c1111111-c111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

// `permissions`/`accounts` overrides only the fields the guards read (id/name) — the fixture
// stays close to the real read-handler shape without forcing every test to fill in unrelated
// IamPermission/IamAccount columns the guards never touch.
type ExistingRoleOverrides = Partial<Omit<IamRole, 'permissions' | 'accounts'>> & {
  permissions?: Array<Pick<IamPermission, 'id' | 'name'>>;
  accounts?: Array<Pick<IamAccount, 'id'>>;
};

const buildExisting = (overrides: ExistingRoleOverrides = {}): IamRole =>
  ({
    id: ROLE_ID,
    name: 'Editor',
    isMaster: false,
    permissions: [],
    accounts: [],
    ...overrides,
  }) as unknown as IamRole;

const buildPayload = (overrides: Partial<IamUpdateRoleByIdInput> = {}): IamUpdateRoleByIdInput => ({
  id: ROLE_ID,
  ...overrides,
});

const buildCurrentAccount = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1', 'p2'] },
    ...overrides,
  }) as unknown as IamAccount;

describe('IamUpdateRoleByIdHandler', () => {
  let handler: IamUpdateRoleByIdHandler;
  let updateByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let getPermissionsService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildExisting()) };
    getPermissionsService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateRoleByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateRoleByIdService, useValue: updateByIdService },
        { provide: IamFindRoleByIdService, useValue: findByIdService },
        { provide: IamGetPermissionsService, useValue: getPermissionsService },
      ],
    }).compile();

    handler = module.get<IamUpdateRoleByIdHandler>(IamUpdateRoleByIdHandler);
  });

  // --- permissionIds delta guard (round 1, unchanged behavior) --------------------------------

  it('updates a role with no permissionIds in the payload without checking permissions', async () => {
    await handler.main(buildPayload({ name: 'Renamed' }), buildCurrentAccount());

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    expect(getPermissionsService.main).not.toHaveBeenCalled();
  });

  it('rejects when a caller without SUDO adds a permission they do not hold', async () => {
    findByIdService.main.mockResolvedValueOnce(buildExisting({ permissions: [] }));
    getPermissionsService.main.mockResolvedValueOnce([
      { id: PERMISSION_ID_FORBIDDEN, name: 'forbidden' },
    ]);

    const payload = buildPayload({ permissionIds: [PERMISSION_ID_FORBIDDEN] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientRolePermissions' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows removing permissions (an empty permissionIds never adds anything)', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ permissions: [{ id: PERMISSION_ID_HELD, name: 'p1' }] }),
    );

    const payload = buildPayload({ permissionIds: [] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(getPermissionsService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows keeping a pre-existing permission the caller does not hold while adding one it does', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ permissions: [{ id: PERMISSION_ID_FORBIDDEN, name: 'forbidden' }] }),
    );
    getPermissionsService.main.mockResolvedValueOnce([
      { id: PERMISSION_ID_FORBIDDEN, name: 'forbidden' },
      { id: PERMISSION_ID_HELD, name: 'p1' },
    ]);

    // Payload keeps the pre-existing forbidden permission AND adds one the caller holds — the
    // fetch resolves the FULL next set (needed for the accountIds guard's "resulting
    // permissions" too), but the ADDED-only comparison against the caller must still isolate
    // just PERMISSION_ID_HELD.
    const payload = buildPayload({
      permissionIds: [PERMISSION_ID_FORBIDDEN, PERMISSION_ID_HELD],
    });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(getPermissionsService.main).toHaveBeenCalledTimes(1);
    const [queryStatement] = getPermissionsService.main.mock.calls[0];
    expect(queryStatement.where).toEqual({
      id: { in: [PERMISSION_ID_FORBIDDEN, PERMISSION_ID_HELD] },
    });
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to add any permission, skipping the permission lookup', async () => {
    findByIdService.main.mockResolvedValueOnce(buildExisting({ permissions: [] }));

    const payload = buildPayload({ permissionIds: [PERMISSION_ID_FORBIDDEN] });
    const caller = buildCurrentAccount({ dPermissions: { all: [IamPermissions.SUDO] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(getPermissionsService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  // --- A3: strengthened merge assertion ---------------------------------------------------------
  it('loads the role with permissions+accounts relations merged onto the caller-supplied constraint, never overwriting it', async () => {
    // `accountIds` must be present for the `accounts` relation to be requested at all (see the
    // "plain rename" test below) — this test proves the MERGE, not the conditional load.
    await handler.main(buildPayload({ permissionIds: [], accountIds: [] }), buildCurrentAccount(), {
      where: { deletedAt: { eq: null } },
      relations: { someUnrelatedRelation: true },
    });

    const [, fetchConstraint] = findByIdService.main.mock.calls[0];
    // The handler's own mandatory relations AND the caller's own relation must all survive —
    // this fails if the code replaced `constraint.relations` instead of merging into it.
    expect(fetchConstraint.relations).toEqual({
      someUnrelatedRelation: true,
      permissions: true,
      accounts: true,
    });
    expect(fetchConstraint.where).toEqual({ deletedAt: { eq: null } });
  });

  // --- A1: fail closed on a dangling permission id ---------------------------------------------
  it('rejects when an added permission id does not resolve to any permission', async () => {
    findByIdService.main.mockResolvedValueOnce(buildExisting({ permissions: [] }));
    // Only PERMISSION_ID_HELD resolves; PERMISSION_ID_DANGLING does not — the lookup returns
    // fewer rows than the distinct ADDED ids. `iam_permission_role` has no FK on `permission_id`
    // and seed ids are deterministic uuidv5, so a dangling id today becomes a real grant the
    // moment that permission is seeded later.
    getPermissionsService.main.mockResolvedValueOnce([{ id: PERMISSION_ID_HELD, name: 'p1' }]);

    const payload = buildPayload({
      permissionIds: [PERMISSION_ID_HELD, PERMISSION_ID_DANGLING],
    });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientRolePermissions' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  // --- B4: accountIds guard — attaching an account hands it every RESULTING permission ---------
  it('rejects attaching an account that would inherit a pre-existing permission the caller does not hold', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ permissions: [{ id: PERMISSION_ID_FORBIDDEN, name: 'forbidden' }] }),
    );

    // permissionIds absent — resulting permissions fall back to the role's CURRENT permissions.
    const payload = buildPayload({ accountIds: [ACCOUNT_ID_A] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      // Shares the account guard's own key ("Insufficient permissions to assign these roles") —
      // `insufficientRolePermissions` reads "grant these permissions to the role", the wrong
      // shape for attaching an ACCOUNT.
      response: { statusCode: 401, translation: 'iam.error.insufficientPermissions' },
    });
    expect(getPermissionsService.main).not.toHaveBeenCalled(); // no fetch needed — names came from the loaded relation
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows attaching an account when the caller holds every permission the role currently has', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ permissions: [{ id: PERMISSION_ID_HELD, name: 'p1' }] }),
    );

    const payload = buildPayload({ accountIds: [ACCOUNT_ID_A] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to attach any account regardless of the role permissions', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ permissions: [{ id: PERMISSION_ID_FORBIDDEN, name: 'forbidden' }] }),
    );

    const payload = buildPayload({ accountIds: [ACCOUNT_ID_A] });
    const caller = buildCurrentAccount({ dPermissions: { all: [IamPermissions.SUDO] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(getPermissionsService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a removal-only accountIds update regardless of the role permissions', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({
        permissions: [{ id: PERMISSION_ID_FORBIDDEN, name: 'forbidden' }],
        accounts: [{ id: ACCOUNT_ID_A }],
      }),
    );

    // accountIds narrower than the role's current accounts — nothing is ADDED, so the guard
    // must never fire even though the role carries a permission the caller does not hold.
    const payload = buildPayload({ accountIds: [] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(getPermissionsService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('skips the accountIds guard and never loads the accounts relation for a plain rename (accountIds absent)', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ permissions: [{ id: PERMISSION_ID_FORBIDDEN, name: 'forbidden' }] }),
    );

    const payload = buildPayload({ name: 'Renamed' });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();

    const [, fetchConstraint] = findByIdService.main.mock.calls[0];
    // A plain rename has no reason to load every account already attached to the role.
    expect(fetchConstraint.relations).toEqual({ permissions: true });
    expect(getPermissionsService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('resolves resulting permissions from payload.permissionIds (not the stale relation) when both are sent together', async () => {
    // REPLACE case: the role's CURRENT permission is FORBIDDEN (a name the caller lacks), but
    // payload.permissionIds REMOVES it and adds HELD (a name the caller holds) in the same
    // request. If the accountIds guard used the stale `existingPermissions` relation instead of
    // the freshly resolved `payload.permissionIds`, it would see FORBIDDEN and reject — this
    // must instead RESOLVE, proving the guard reads the NEW set, not the old one.
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ permissions: [{ id: PERMISSION_ID_FORBIDDEN, name: 'forbidden' }] }),
    );
    getPermissionsService.main.mockResolvedValueOnce([{ id: PERMISSION_ID_HELD, name: 'p1' }]);

    const payload = buildPayload({
      permissionIds: [PERMISSION_ID_HELD],
      accountIds: [ACCOUNT_ID_A],
    });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(getPermissionsService.main).toHaveBeenCalledTimes(1);
    const [queryStatement] = getPermissionsService.main.mock.calls[0];
    expect(queryStatement.where).toEqual({ id: { in: [PERMISSION_ID_HELD] } });
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });
});
