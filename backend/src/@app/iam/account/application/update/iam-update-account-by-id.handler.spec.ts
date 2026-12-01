import {
  IamAccount,
  IamAccountTypeEnum,
  IamRole,
  IamUpdateAccountByIdInput,
} from '@api/graphql.js';
import {
  IamFindAccountByIdService,
  IamGetAccountsService,
  IamUpdateAccountByIdService,
} from '@app/iam/account/index.js';
import { IamGetRolesService } from '@app/iam/role/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { IamGetTenantsService } from '@app/iam/tenant/index.js';
import { IamUpdateUserByIdService } from '@app/iam/user/index.js';
import { IAM_ACCOUNT_SESSION_REVOKER } from '@bridges/iam/account-session/index.js';
import { mapToAuthenticatedAccount } from '@bridges/iam/account/adapters/iam-account-loader.adapter.js';
import { IAM_CLIENT_READER } from '@bridges/iam/client/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamUpdateAccountByIdHandler } from './iam-update-account-by-id.handler.js';

const ACCOUNT_ID = 'a1111111-a111-4111-8111-111111111111';
const CLIENT_OLD = 'c0000000-c000-4000-8000-000000000001';
const CLIENT_NEW = 'c1111111-c111-4111-8111-111111111111';
const ROLE_NEW = 'b1111111-b111-4111-8111-111111111111';
const ROLE_KEPT = 'b2222222-b222-4222-8222-222222222222';
const ROLE_GONE = 'b3333333-b333-4333-8333-333333333333';
const USER_ID = 'e1111111-e111-4111-8111-111111111111';
const COLLIDER_ID = 'f0000000-f000-4000-8000-000000000000';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';
const T_ROOT = '11111111-1111-4111-8111-111111111111';
const T_CHILD_1 = '11111111-1111-4111-8111-111111111112';
const T_CHILD_2 = '11111111-1111-4111-8111-111111111113';
const T_OTHER = '22222222-2222-4222-8222-222222222222';
const T_OTHER_CHILD = '22222222-2222-4222-8222-222222222223';

/**
 * A rejection driven by `readonly: true` (in `sanitize-record.function.ts`) is not the ONLY way
 * `@ApplySchema` can throw a BadRequestException — e.g. ArrayTypeHandler's null-element rule
 * (in `array.type-handler.ts`) throws one too, with a DIFFERENT message. Asserting only
 * `rejects.toThrow(BadRequestException)` would still pass if the readonly enforcement were
 * reverted and the null-element rule alone kept firing — matching the exact
 * `buildReadonlyFieldRejectedMessage` shape (in `type-handler.types.ts`) is what makes the
 * test fail for the RIGHT reason.
 */
const readonlyRejection = (field: string) => ({
  response: {
    message: expect.arrayContaining([
      expect.stringMatching(new RegExp(`^${field}: property is readonly`)),
    ]),
  },
});

const roleRef = (id: string): IamRole => ({ id }) as IamRole;

const buildExisting = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: ACCOUNT_ID,
    type: IamAccountTypeEnum.USER,
    code: 'CODE-OLD',
    email: 'old@example.com',
    username: 'old-user',
    isActive: true,
    clientId: CLIENT_OLD,
    tags: [],
    scopes: [],
    dApplicationCodes: ['APP_OLD'],
    dPermissions: { all: ['p_old'] },
    dTenants: [],
    user: { id: USER_ID, name: 'Old' },
    ...overrides,
  }) as unknown as IamAccount;

const buildPayload = (
  overrides: Partial<IamUpdateAccountByIdInput> = {},
): IamUpdateAccountByIdInput => ({
  id: ACCOUNT_ID,
  ...overrides,
});

// Routed through the real `mapToAuthenticatedAccount` (not a hand-fabricated cast literal) so a
// field the mapper forgets to carry — e.g. `hasAddChildTenants` — fails the tests that depend on
// it instead of silently defaulting to `undefined` only in production.
const buildCaller = (overrides: Partial<IamAccount> = {}): IamAccount =>
  mapToAuthenticatedAccount({
    id: CALLER_ID,
    dPermissions: { all: ['p1', 'p2', 'p3', IamPermissions.SUDO] },
    ...overrides,
  } as unknown as IamAccount) as unknown as IamAccount;

describe('IamUpdateAccountByIdHandler', () => {
  let handler: IamUpdateAccountByIdHandler;
  let updateByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let getAccountsService: { main: Mock };
  let getRolesService: { main: Mock };
  let getTenantsService: { main: Mock };
  let clientReader: { findByIdWithApplications: Mock };
  let userUpdateByIdService: { main: Mock };
  let eventEmitter: { emit: Mock };
  let sessionRevoker: { revokeAllForAccounts: Mock };

  beforeEach(async () => {
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildExisting()) };
    getAccountsService = { main: vi.fn().mockResolvedValue([]) };
    getRolesService = { main: vi.fn().mockResolvedValue([]) };
    getTenantsService = { main: vi.fn().mockResolvedValue([]) };
    clientReader = {
      findByIdWithApplications: vi.fn().mockResolvedValue({ id: CLIENT_OLD, applicationCodes: [] }),
    };
    userUpdateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    eventEmitter = { emit: vi.fn() };
    sessionRevoker = { revokeAllForAccounts: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateAccountByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateAccountByIdService, useValue: updateByIdService },
        { provide: IamFindAccountByIdService, useValue: findByIdService },
        { provide: IamGetAccountsService, useValue: getAccountsService },
        { provide: IamGetRolesService, useValue: getRolesService },
        { provide: IamGetTenantsService, useValue: getTenantsService },
        { provide: IAM_CLIENT_READER, useValue: clientReader },
        { provide: IamUpdateUserByIdService, useValue: userUpdateByIdService },
        { provide: IAM_ACCOUNT_SESSION_REVOKER, useValue: sessionRevoker },
      ],
    }).compile();

    handler = module.get<IamUpdateAccountByIdHandler>(IamUpdateAccountByIdHandler);
  });

  it('does not refetch client/roles when only email changes', async () => {
    await handler.main(buildPayload({ email: 'new@example.com' }), buildCaller());

    expect(clientReader.findByIdWithApplications).not.toHaveBeenCalled();
    expect(getRolesService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    const persisted = updateByIdService.main.mock.calls[0][0];
    expect(persisted).not.toHaveProperty('dApplicationCodes');
    expect(persisted).not.toHaveProperty('dPermissions');
  });

  it('fetches the existing account via the Aurora Query DSL — relations.user (not Sequelize include)', async () => {
    await handler.main(buildPayload({ email: 'new@example.com' }), buildCaller());

    expect(findByIdService.main).toHaveBeenCalledTimes(2); // fetch existing + final re-fetch
    const [, constraintArg] = findByIdService.main.mock.calls[0];
    expect(constraintArg).not.toHaveProperty('include');
    expect(constraintArg.relations).toEqual({ user: true, tenants: true, roles: true });
  });

  it('queries roles via the Aurora Query DSL — relations.permissions (not Sequelize include)', async () => {
    getRolesService.main.mockResolvedValueOnce([
      { id: ROLE_NEW, permissions: [{ name: 'p_new' }] },
    ]);

    await handler.main(buildPayload({ roleIds: [ROLE_NEW] }), buildCaller());

    const [queryStatement] = getRolesService.main.mock.calls[0];
    expect(queryStatement).not.toHaveProperty('include');
    expect(queryStatement.relations).toEqual({ permissions: true });
    expect(queryStatement.where).toEqual({ id: { in: [ROLE_NEW] } });
  });

  it('recomputes dApplicationCodes when clientId changes', async () => {
    clientReader.findByIdWithApplications.mockResolvedValueOnce({
      id: CLIENT_NEW,
      applicationCodes: ['APP_NEW'],
    });

    await handler.main(buildPayload({ clientId: CLIENT_NEW }), buildCaller());

    expect(clientReader.findByIdWithApplications).toHaveBeenCalledWith(CLIENT_NEW);
    const persisted = updateByIdService.main.mock.calls[0][0];
    expect(persisted.dApplicationCodes).toEqual(['APP_NEW']);
  });

  it('recomputes dPermissions when roleIds is provided', async () => {
    getRolesService.main.mockResolvedValueOnce([
      { id: ROLE_NEW, permissions: [{ name: 'p_new' }] },
    ]);

    await handler.main(buildPayload({ roleIds: [ROLE_NEW] }), buildCaller());

    const persisted = updateByIdService.main.mock.calls[0][0];
    expect(persisted.dPermissions).toEqual({ all: ['p_new'], [ROLE_NEW]: ['p_new'] });
  });

  it('rejects a client-supplied dTenants when tenantIds is not provided', async () => {
    const payload = {
      ...buildPayload(),
      dTenants: ['x', 'y'],
    } as IamUpdateAccountByIdInput;

    await expect(handler.main(payload, buildCaller())).rejects.toMatchObject(
      readonlyRejection('dTenants'),
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects a client-supplied dApplicationCodes when clientId does not change', async () => {
    const payload = {
      ...buildPayload(),
      dApplicationCodes: ['APP_HACKED'],
    } as IamUpdateAccountByIdInput;

    await expect(handler.main(payload, buildCaller())).rejects.toMatchObject(
      readonlyRejection('dApplicationCodes'),
    );
    expect(clientReader.findByIdWithApplications).not.toHaveBeenCalled();
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects a client-supplied dPermissions when roleIds is not provided', async () => {
    const payload = {
      ...buildPayload(),
      dPermissions: { all: [IamPermissions.SUDO] },
    } as IamUpdateAccountByIdInput;

    await expect(handler.main(payload, buildCaller())).rejects.toMatchObject(
      readonlyRejection('dPermissions'),
    );
    expect(getRolesService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects a client-supplied dTenants containing a null entry when tenantIds is not provided (production incident)', async () => {
    const payload = {
      ...buildPayload(),
      dTenants: ['tenant-a', null as unknown as string, 'tenant-b'],
    } as IamUpdateAccountByIdInput;

    await expect(handler.main(payload, buildCaller())).rejects.toMatchObject(
      readonlyRejection('dTenants'),
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  // managedBy is a derived, server-only column (T-201 design D2) — a client cannot reassign it
  // through an update-by-id request either.
  it('rejects a client-supplied managedBy on update', async () => {
    const payload = {
      ...buildPayload(),
      managedBy: 'client-hacked',
    } as IamUpdateAccountByIdInput;

    await expect(handler.main(payload, buildCaller())).rejects.toMatchObject(
      readonlyRejection('managedBy'),
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('persists only the direct tenantIds and expands descendants into dTenants when hasAddChildTenants is true', async () => {
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
      { id: T_CHILD_2, parentId: T_ROOT },
      { id: T_OTHER, parentId: null },
    ]);

    const payload = buildPayload({ tenantIds: [T_ROOT], hasAddChildTenants: true });
    await handler.main(payload, buildCaller());

    const persisted = updateByIdService.main.mock.calls[0][0];
    expect(persisted.tenantIds).toEqual([T_ROOT]);
    expect(new Set(persisted.dTenants)).toEqual(new Set([T_ROOT, T_CHILD_1, T_CHILD_2]));
  });

  it('contracts dTenants back to the direct id when hasAddChildTenants turns false', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ hasAddChildTenants: true, dTenants: [T_ROOT, T_CHILD_1, T_CHILD_2] }),
    );

    const payload = buildPayload({ tenantIds: [T_ROOT], hasAddChildTenants: false });
    await handler.main(payload, buildCaller());

    const persisted = updateByIdService.main.mock.calls[0][0];
    expect(persisted.tenantIds).toEqual([T_ROOT]);
    expect(persisted.dTenants).toEqual([T_ROOT]);
  });

  it('recomputes dAncestorTenants when tenantIds changes, reading the tenant rows with hasAddChildTenants false', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ hasAddChildTenants: false, dAncestorTenants: [T_ROOT] }),
    );
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
      { id: T_OTHER, parentId: null },
      { id: T_OTHER_CHILD, parentId: T_OTHER },
    ]);

    await handler.main(buildPayload({ tenantIds: [T_OTHER_CHILD] }), buildCaller());

    expect(getTenantsService.main).toHaveBeenCalledTimes(1);
    const persisted = updateByIdService.main.mock.calls[0][0];
    expect(persisted.dAncestorTenants).toEqual([T_OTHER]);
  });

  it('recomputes dAncestorTenants from the stored direct tenants when only hasAddChildTenants changes', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({
        hasAddChildTenants: false,
        tenants: [{ id: T_CHILD_1 }],
        dAncestorTenants: [],
      } as unknown as Partial<IamAccount>),
    );
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
    ]);

    await handler.main(buildPayload({ hasAddChildTenants: true }), buildCaller());

    expect(updateByIdService.main.mock.calls[0][0].dAncestorTenants).toEqual([T_ROOT]);
  });

  it('leaves dAncestorTenants untouched when the update does not touch the tenant scope', async () => {
    await handler.main(buildPayload({ email: 'new@example.com' }), buildCaller());

    expect(getTenantsService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('dAncestorTenants');
  });

  it('persists the hasAddChildTenants flag itself, not only the tenant ids it derived', async () => {
    findByIdService.main.mockResolvedValueOnce(buildExisting({ hasAddChildTenants: false }));
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
    ]);

    const payload = buildPayload({ tenantIds: [T_ROOT], hasAddChildTenants: true });
    await handler.main(payload, buildCaller());

    expect(updateByIdService.main.mock.calls[0][0].hasAddChildTenants).toBe(true);
  });

  it('rejects when caller without SUDO updates roles to permissions they do not hold', async () => {
    getRolesService.main.mockResolvedValueOnce([
      { id: ROLE_NEW, permissions: [{ name: 'forbidden' }] },
    ]);

    await expect(
      handler.main(
        buildPayload({ roleIds: [ROLE_NEW] }),
        buildCaller({ dPermissions: { all: ['p1'] } }),
      ),
    ).rejects.toMatchObject({
      response: { translation: 'iam.error.insufficientPermissions' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  describe('role escalation guard judges only the roles being added', () => {
    const nonSudoCaller = () => buildCaller({ dPermissions: { all: ['p1'] } });

    // The first `getRolesService` call is the SUDO-target guard reading the target's current roles;
    // the second one is the `roleIds` payload lookup.
    it('allows a caller without SUDO to resend the current roles even if they hold none of their permissions', async () => {
      findByIdService.main.mockResolvedValueOnce(buildExisting({ roles: [roleRef(ROLE_KEPT)] }));
      getRolesService.main.mockResolvedValueOnce([
        { id: ROLE_KEPT, permissions: [{ name: 'forbidden' }] },
      ]);
      getRolesService.main.mockResolvedValueOnce([
        { id: ROLE_KEPT, permissions: [{ name: 'forbidden' }] },
      ]);

      await handler.main(
        buildPayload({ email: 'renamed@example.com', roleIds: [ROLE_KEPT] }),
        nonSudoCaller(),
      );

      const persisted = updateByIdService.main.mock.calls[0][0];
      expect(persisted.dPermissions).toEqual({ all: ['forbidden'], [ROLE_KEPT]: ['forbidden'] });
    });

    it('allows a caller without SUDO to remove a role without holding the permissions of the kept or removed roles', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildExisting({ roles: [roleRef(ROLE_KEPT), roleRef(ROLE_GONE)] }),
      );
      getRolesService.main.mockResolvedValueOnce([
        { id: ROLE_KEPT, permissions: [{ name: 'forbidden' }] },
        { id: ROLE_GONE, permissions: [{ name: 'forbidden' }] },
      ]);
      getRolesService.main.mockResolvedValueOnce([
        { id: ROLE_KEPT, permissions: [{ name: 'forbidden' }] },
      ]);

      await handler.main(buildPayload({ roleIds: [ROLE_KEPT] }), nonSudoCaller());

      const persisted = updateByIdService.main.mock.calls[0][0];
      expect(persisted.dPermissions).toEqual({ all: ['forbidden'], [ROLE_KEPT]: ['forbidden'] });
    });

    it('allows a caller without SUDO to add a role whose permissions they hold next to a kept role they do not', async () => {
      findByIdService.main.mockResolvedValueOnce(buildExisting({ roles: [roleRef(ROLE_KEPT)] }));
      getRolesService.main.mockResolvedValueOnce([
        { id: ROLE_KEPT, permissions: [{ name: 'forbidden' }] },
      ]);
      getRolesService.main.mockResolvedValueOnce([
        { id: ROLE_KEPT, permissions: [{ name: 'forbidden' }] },
        { id: ROLE_NEW, permissions: [{ name: 'p1' }] },
      ]);

      await handler.main(buildPayload({ roleIds: [ROLE_KEPT, ROLE_NEW] }), nonSudoCaller());

      const persisted = updateByIdService.main.mock.calls[0][0];
      expect(persisted.dPermissions).toEqual({
        all: ['forbidden', 'p1'],
        [ROLE_KEPT]: ['forbidden'],
        [ROLE_NEW]: ['p1'],
      });
    });

    it('rejects a caller without SUDO adding a role with a permission they do not hold, even next to kept roles', async () => {
      findByIdService.main.mockResolvedValueOnce(buildExisting({ roles: [roleRef(ROLE_KEPT)] }));
      getRolesService.main.mockResolvedValueOnce([
        { id: ROLE_KEPT, permissions: [{ name: 'p1' }] },
      ]);
      getRolesService.main.mockResolvedValueOnce([
        { id: ROLE_KEPT, permissions: [{ name: 'p1' }] },
        { id: ROLE_NEW, permissions: [{ name: 'p1' }, { name: 'forbidden' }] },
      ]);

      await expect(
        handler.main(buildPayload({ roleIds: [ROLE_KEPT, ROLE_NEW] }), nonSudoCaller()),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.insufficientPermissions' },
      });
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('allows a SUDO caller to add a role with permissions they do not hold', async () => {
      getRolesService.main.mockResolvedValueOnce([
        { id: ROLE_NEW, permissions: [{ name: 'forbidden' }] },
      ]);

      await handler.main(
        buildPayload({ roleIds: [ROLE_NEW] }),
        buildCaller({ dPermissions: { all: [IamPermissions.SUDO] } }),
      );

      expect(updateByIdService.main.mock.calls[0][0].dPermissions).toEqual({
        all: ['forbidden'],
        [ROLE_NEW]: ['forbidden'],
      });
    });
  });

  it('rejects when caller without SUDO assigns a tenant outside their dTenants', async () => {
    const payload = buildPayload({ tenantIds: [T_ROOT] });
    const caller = buildCaller({ dPermissions: { all: ['p1'] }, dTenants: [T_OTHER] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects when caller without SUDO widens hasAddChildTenants beyond their own dTenants', async () => {
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
    ]);

    const payload = buildPayload({ tenantIds: [T_ROOT], hasAddChildTenants: true });
    const caller = buildCaller({ dPermissions: { all: ['p1'] }, dTenants: [T_ROOT] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows a SUDO caller to widen hasAddChildTenants beyond their own dTenants', async () => {
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
    ]);

    const payload = buildPayload({ tenantIds: [T_ROOT], hasAddChildTenants: true });
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a caller without SUDO to assign tenants fully inside their own dTenants', async () => {
    const payload = buildPayload({ tenantIds: [T_ROOT] });
    const caller = buildCaller({ dPermissions: { all: ['p1'] }, dTenants: [T_ROOT, T_OTHER] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('rejects a non-SUDO caller whose own hasAddChildTenants is false setting it true on the target account', async () => {
    const payload = buildPayload({ tenantIds: [], hasAddChildTenants: true });
    const caller = buildCaller({
      dPermissions: { all: ['p1'] },
      dTenants: [],
      hasAddChildTenants: false,
    });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientHasAddChildTenantsScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows a non-SUDO caller whose own hasAddChildTenants is true to set it true on the target account', async () => {
    const payload = buildPayload({ tenantIds: [], hasAddChildTenants: true });
    const caller = buildCaller({
      dPermissions: { all: ['p1'] },
      dTenants: [],
      hasAddChildTenants: true,
    });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to set hasAddChildTenants true regardless of their own flag', async () => {
    const payload = buildPayload({ tenantIds: [], hasAddChildTenants: true });
    const caller = buildCaller({
      dPermissions: { all: [IamPermissions.SUDO] },
      dTenants: [],
      hasAddChildTenants: false,
    });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows any caller to turn hasAddChildTenants off, regardless of their own flag', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ hasAddChildTenants: true, dTenants: [T_ROOT] }),
    );
    const payload = buildPayload({ tenantIds: [T_ROOT], hasAddChildTenants: false });
    const caller = buildCaller({
      dPermissions: { all: ['p1'] },
      dTenants: [T_ROOT],
      hasAddChildTenants: false,
    });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('does not run the tenant guard when the update touches neither tenantIds nor hasAddChildTenants', async () => {
    const caller = buildCaller({ dPermissions: { all: ['p1'] }, dTenants: [] });

    await expect(
      handler.main(buildPayload({ email: 'new@example.com' }), caller),
    ).resolves.toBeDefined();
    expect(getTenantsService.main).not.toHaveBeenCalled();
  });

  it('resolves the tenant guard against the existing direct tenants when only hasAddChildTenants changes', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ tenants: [{ id: T_ROOT }] as unknown as IamAccount['tenants'] }),
    );
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
    ]);

    const payload = buildPayload({ hasAddChildTenants: true });
    // caller holds T_ROOT directly, but not its descendant T_CHILD_1
    const caller = buildCaller({ dPermissions: { all: ['p1'] }, dTenants: [T_ROOT] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects the flag-then-scope exploit: a stored hasAddChildTenants must gate a later tenantIds-only request, not the omitted payload flag', async () => {
    // Step 1 — widen the STORED flag with an empty tenantIds, which the guard trivially allows
    // (Arr.contained([], anything) is vacuously true) and persists no tenants at all.
    const afterStep1 = buildExisting({ hasAddChildTenants: true, tenants: [], dTenants: [] });
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ hasAddChildTenants: false, tenants: [], dTenants: [] }),
    );
    findByIdService.main.mockResolvedValueOnce(afterStep1); // final re-fetch inside step 1

    // Caller holds hasAddChildTenants itself — otherwise the hasAddChildTenants-widening guard
    // (a caller may only grant the flag if their OWN account already carries it, or holds SUDO)
    // would reject step 1 before this test ever reaches the exploit it targets.
    const caller = buildCaller({
      dPermissions: { all: ['p1'] },
      dTenants: [T_ROOT],
      hasAddChildTenants: true,
    });

    await expect(
      handler.main(buildPayload({ tenantIds: [], hasAddChildTenants: true }), caller),
    ).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);

    // Step 2 — the account now carries a STORED hasAddChildTenants: true (from step 1), and the
    // caller assigns a direct tenant WITHOUT resending the flag. The guard must expand against
    // the STORED flag (true), exactly what iam-account-loader.adapter.ts will expand from at the
    // account's next token issuance — not against `Boolean(undefined)`.
    findByIdService.main.mockResolvedValueOnce(afterStep1);
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
      { id: T_CHILD_2, parentId: T_ROOT },
    ]);

    await expect(handler.main(buildPayload({ tenantIds: [T_ROOT] }), caller)).rejects.toMatchObject(
      {
        response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
      },
    );
    // Still only the ONE persisted call from step 1 — step 2 must never reach persistence.
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('rejects an empty tenantIds when the caller does not hold the account current direct tenants — nothing removed', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ tenants: [{ id: T_ROOT }] as unknown as IamAccount['tenants'] }),
    );

    // Caller holds NO tenants at all — Arr.contained([], callerTenants) alone would let this
    // through, stripping the target account's whole membership.
    const caller = buildCaller({ dPermissions: { all: ['p1'] }, dTenants: [] });

    await expect(handler.main(buildPayload({ tenantIds: [] }), caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows an empty tenantIds when the caller holds the account current direct tenants', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ tenants: [{ id: T_ROOT }] as unknown as IamAccount['tenants'] }),
    );

    const caller = buildCaller({ dPermissions: { all: ['p1'] }, dTenants: [T_ROOT] });

    await expect(handler.main(buildPayload({ tenantIds: [] }), caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('expands dTenants against the stored hasAddChildTenants when tenantIds is resent inside the caller scope and no flag is sent', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({
        hasAddChildTenants: true,
        tenants: [{ id: T_ROOT }] as unknown as IamAccount['tenants'],
        dTenants: [T_ROOT],
      }),
    );
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
      { id: T_CHILD_2, parentId: T_ROOT },
    ]);

    const caller = buildCaller({
      dPermissions: { all: ['p1'] },
      dTenants: [T_ROOT, T_CHILD_1, T_CHILD_2],
    });

    const payload = buildPayload({ tenantIds: [T_ROOT] });
    await expect(handler.main(payload, caller)).resolves.toBeDefined();

    const persisted = updateByIdService.main.mock.calls[0][0];
    expect(new Set(persisted.dTenants)).toEqual(new Set([T_ROOT, T_CHILD_1, T_CHILD_2]));
  });

  it('recomputes and persists dTenants down to the direct ids in the SAME request when hasAddChildTenants alone turns false', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({
        hasAddChildTenants: true,
        tenants: [{ id: T_ROOT }, { id: T_OTHER }] as unknown as IamAccount['tenants'],
        dTenants: [T_ROOT, T_CHILD_1, T_CHILD_2, T_OTHER],
      }),
    );

    const caller = buildCaller({ dPermissions: { all: ['p1'] }, dTenants: [T_ROOT, T_OTHER] });

    const payload = buildPayload({ hasAddChildTenants: false });
    await expect(handler.main(payload, caller)).resolves.toBeDefined();

    // The rows are read for the ancestors whatever the flag; the flag false keeps dTenants direct.
    expect(getTenantsService.main).toHaveBeenCalledTimes(1);
    const persisted = updateByIdService.main.mock.calls[0][0];
    expect(persisted).not.toHaveProperty('tenantIds'); // membership (pivot) untouched
    expect(new Set(persisted.dTenants)).toEqual(new Set([T_ROOT, T_OTHER]));
  });

  it('expands and persists dTenants in the SAME request when hasAddChildTenants alone turns true', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({
        hasAddChildTenants: false,
        tenants: [{ id: T_ROOT }] as unknown as IamAccount['tenants'],
        dTenants: [T_ROOT],
      }),
    );
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
      { id: T_CHILD_2, parentId: T_ROOT },
    ]);

    // Caller holds hasAddChildTenants itself — otherwise the hasAddChildTenants-widening guard
    // would reject regardless of dTenants already covering the whole subtree.
    const caller = buildCaller({
      dPermissions: { all: ['p1'] },
      dTenants: [T_ROOT, T_CHILD_1, T_CHILD_2],
      hasAddChildTenants: true,
    });

    const payload = buildPayload({ hasAddChildTenants: true });
    await expect(handler.main(payload, caller)).resolves.toBeDefined();

    const persisted = updateByIdService.main.mock.calls[0][0];
    expect(persisted).not.toHaveProperty('tenantIds'); // membership (pivot) untouched
    expect(new Set(persisted.dTenants)).toEqual(new Set([T_ROOT, T_CHILD_1, T_CHILD_2]));
  });

  it('allows a SUDO caller to expand dTenants against the stored hasAddChildTenants without resending the flag', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({
        hasAddChildTenants: true,
        tenants: [] as unknown as IamAccount['tenants'],
        dTenants: [],
      }),
    );
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
      { id: T_CHILD_2, parentId: T_ROOT },
    ]);

    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });

    const payload = buildPayload({ tenantIds: [T_ROOT] });
    await expect(handler.main(payload, caller)).resolves.toBeDefined();

    const persisted = updateByIdService.main.mock.calls[0][0];
    expect(persisted.tenantIds).toEqual([T_ROOT]);
    expect(new Set(persisted.dTenants)).toEqual(new Set([T_ROOT, T_CHILD_1, T_CHILD_2]));
  });

  it('updates user with new password when payload.user.password is non-empty', async () => {
    await handler.main(
      buildPayload({
        user: {
          id: USER_ID,
          name: 'New Name',
          password: 'NewPass1!',
        },
      }),
      buildCaller(),
    );

    expect(userUpdateByIdService.main).toHaveBeenCalledTimes(1);
    const userPayload = userUpdateByIdService.main.mock.calls[0][0];
    expect(userPayload.id).toBe(USER_ID);
    expect(userPayload.name).toBe('New Name');
    expect(userPayload.password).not.toBe('NewPass1!'); // not plaintext
    expect(userPayload.password).toMatch(/^\$2[aby]\$/); // bcrypt hash format
  });

  it('updates user without touching password when payload.user.password is omitted', async () => {
    await handler.main(
      buildPayload({
        user: {
          id: USER_ID,
          name: 'New Name',
        },
      }),
      buildCaller(),
    );

    const userPayload = userUpdateByIdService.main.mock.calls[0][0];
    expect(userPayload.name).toBe('New Name');
    expect(userPayload).not.toHaveProperty('password');
  });

  it('does not invoke user update for SERVICE accounts', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ type: IamAccountTypeEnum.SERVICE, user: null }),
    );

    await handler.main(
      buildPayload({
        user: {
          id: USER_ID,
          name: 'Should be ignored',
        },
      }),
      buildCaller(),
    );

    expect(userUpdateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects when changed email collides with another account', async () => {
    getAccountsService.main.mockResolvedValueOnce([
      { id: COLLIDER_ID, email: 'taken@example.com', username: 'x', code: null },
    ]);

    await expect(
      handler.main(buildPayload({ email: 'taken@example.com' }), buildCaller()),
    ).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.uniqueEmail' },
    });
  });

  it('rejects when changed code collides with another account', async () => {
    getAccountsService.main.mockResolvedValueOnce([
      { id: COLLIDER_ID, email: 'x@example.com', username: 'x', code: 'CODE-TAKEN' },
    ]);

    await expect(
      handler.main(buildPayload({ code: 'CODE-TAKEN' }), buildCaller()),
    ).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.uniqueCode' },
    });
  });

  it('rejects when changed username collides with another account', async () => {
    getAccountsService.main.mockResolvedValueOnce([
      { id: COLLIDER_ID, email: 'x@example.com', username: 'taken-user', code: null },
    ]);

    await expect(
      handler.main(buildPayload({ username: 'taken-user' }), buildCaller()),
    ).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.uniqueUsername' },
    });
  });

  it('skips uniqueness check when email matches existing (no change)', async () => {
    await handler.main(buildPayload({ email: 'old@example.com' }), buildCaller());

    expect(getAccountsService.main).not.toHaveBeenCalled();
  });

  it('emits iam.account.updated on success', async () => {
    await handler.main(buildPayload({ email: 'new@example.com' }), buildCaller());

    expect(eventEmitter.emit).toHaveBeenCalledWith('iam.account.updated', expect.any(Object));
  });

  it('rejects an update that changes the account type', async () => {
    await expect(
      handler.main(buildPayload({ type: IamAccountTypeEnum.SERVICE }), buildCaller()),
    ).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.typeImmutable' },
    });

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows an update that repeats the existing account type', async () => {
    await handler.main(
      buildPayload({ type: IamAccountTypeEnum.USER, email: 'new@example.com' }),
      buildCaller(),
    );

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  describe('SUDO target protection (T-305)', () => {
    const ROLE_SUDO = 'r5555555-r555-4555-8555-555555555555';
    const sudoRole = () => ({ id: ROLE_SUDO, permissions: [{ name: IamPermissions.SUDO }] });
    // The guard reads the target's LIVE roles. The stored `dPermissions` snapshot is deliberately
    // left WITHOUT SUDO: it lags role edits, so it must not decide the guard.
    const sudoTarget = () =>
      buildExisting({ roles: [roleRef(ROLE_SUDO)], dPermissions: { all: ['p_old'] } });
    const nonSudoCaller = () => buildCaller({ dPermissions: { all: ['iam.account.update'] } });

    const expectNothingPersisted = () => {
      expect(updateByIdService.main).not.toHaveBeenCalled();
      expect(userUpdateByIdService.main).not.toHaveBeenCalled();
      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    };

    const txHandlerMeta = { timezone: 'UTC', repositoryOptions: { transaction: {} } } as never;

    it('rejects a non-SUDO caller updating an account whose roles grant SUDO and persists nothing', async () => {
      findByIdService.main.mockResolvedValue(sudoTarget());
      getRolesService.main.mockResolvedValue([sudoRole()]);

      await expect(
        handler.main(
          buildPayload({ isActive: false, user: { password: 'new-secret' } as never }),
          nonSudoCaller(),
          undefined,
          txHandlerMeta,
        ),
      ).rejects.toMatchObject({
        response: { statusCode: 401, translation: 'iam.error.insufficientPermissions' },
      });
      // The read joins the caller's transaction: outside it, it would ask the pool for a 2nd connection.
      expect(getRolesService.main).toHaveBeenCalledWith(
        { where: { id: { in: [ROLE_SUDO] } }, relations: { permissions: true } },
        undefined,
        txHandlerMeta,
      );
      expectNothingPersisted();
    });

    it('rejects a non-SUDO caller updating a SUDO-role account even when roleIds is sent', async () => {
      findByIdService.main.mockResolvedValue(sudoTarget());
      getRolesService.main.mockResolvedValue([sudoRole()]);

      await expect(
        handler.main(buildPayload({ roleIds: [] }), nonSudoCaller()),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.insufficientPermissions' },
      });
      expectNothingPersisted();
    });

    it('allows a non-SUDO caller when the stored dPermissions still says SUDO but the roles no longer grant it', async () => {
      findByIdService.main.mockResolvedValue(
        buildExisting({
          roles: [roleRef(ROLE_KEPT)],
          dPermissions: { all: [IamPermissions.SUDO] },
        }),
      );
      getRolesService.main.mockResolvedValue([
        { id: ROLE_KEPT, permissions: [{ name: 'p_plain' }] },
      ]);

      await handler.main(buildPayload({ email: 'new@example.com' }), nonSudoCaller());

      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('does not query roles for the guard when the target has none', async () => {
      await handler.main(buildPayload({ email: 'new@example.com' }), nonSudoCaller());

      expect(getRolesService.main).not.toHaveBeenCalled();
      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('allows a SUDO caller to update a SUDO-role account', async () => {
      findByIdService.main.mockResolvedValue(sudoTarget());
      getRolesService.main.mockResolvedValue([sudoRole()]);

      await handler.main(buildPayload({ email: 'new@example.com' }), buildCaller());

      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('allows a non-SUDO caller to edit a non-SUDO account holding roles the caller lacks (BR-IAM-ACCOUNT-017)', async () => {
      findByIdService.main.mockResolvedValue(
        buildExisting({ roles: [roleRef(ROLE_KEPT)] } as Partial<IamAccount>),
      );
      getRolesService.main.mockResolvedValue([
        { id: ROLE_KEPT, permissions: [{ name: 'p_not_held' }] },
      ]);

      await handler.main(buildPayload({ roleIds: [ROLE_KEPT] }), nonSudoCaller());

      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    });
  });

  describe('managed record guard (T-201 design D3)', () => {
    it('rejects an update on a managed record when the caller declares NO identity', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildExisting({ managedBy: 'business-partner-portal' }),
      );

      await expect(
        handler.main(buildPayload({ email: 'new@example.com' }), buildCaller()),
      ).rejects.toMatchObject({
        response: {
          translation: 'iam.error.managedRecordLocked',
          placeholders: { managedBy: 'business-partner-portal' },
        },
      });
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('rejects an update on a managed record when the caller declares a DIFFERENT identity', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildExisting({ managedBy: 'business-partner-portal' }),
      );

      await expect(
        handler.main(buildPayload({ email: 'new@example.com' }), buildCaller(), undefined, {
          timezone: 'UTC',
          repositoryOptions: { auditing: null },
          meta: { managedBy: 'other-module' },
        }),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLocked' },
      });
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('proceeds when the caller declares the SAME identity as the managed record', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildExisting({ managedBy: 'business-partner-portal' }),
      );

      await handler.main(buildPayload({ email: 'new@example.com' }), buildCaller(), undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        meta: { managedBy: 'business-partner-portal' },
      });

      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('proceeds when the record has managedBy = null, regardless of caller identity', async () => {
      findByIdService.main.mockResolvedValueOnce(buildExisting({ managedBy: null }));

      await handler.main(buildPayload({ email: 'new@example.com' }), buildCaller());

      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('fires the managed-record guard BEFORE the type-immutability check', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildExisting({ managedBy: 'business-partner-portal', type: IamAccountTypeEnum.USER }),
      );

      await expect(
        handler.main(buildPayload({ type: IamAccountTypeEnum.SERVICE }), buildCaller()),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLocked' },
      });
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });
  });

  describe('account-wide session revocation (D5)', () => {
    it('revokes the account sessions after the write when isActive goes true → false', async () => {
      await handler.main(buildPayload({ isActive: false }), buildCaller());

      expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledTimes(1);
      expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledWith([ACCOUNT_ID]);
      // The revocation runs AFTER the IAM write, never before it.
      expect(updateByIdService.main.mock.invocationCallOrder[0]).toBeLessThan(
        sessionRevoker.revokeAllForAccounts.mock.invocationCallOrder[0],
      );
    });

    it('revokes the account sessions when a non-empty user password is written', async () => {
      await handler.main(
        buildPayload({ user: { id: USER_ID, name: 'New Name', password: 'NewPass1!' } }),
        buildCaller(),
      );

      expect(userUpdateByIdService.main).toHaveBeenCalledTimes(1);
      expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledWith([ACCOUNT_ID]);
      expect(userUpdateByIdService.main.mock.invocationCallOrder[0]).toBeLessThan(
        sessionRevoker.revokeAllForAccounts.mock.invocationCallOrder[0],
      );
    });

    it.each([
      ['only the email changes', buildPayload({ email: 'new@example.com' })],
      ['isActive is set to true', buildPayload({ isActive: true })],
      [
        'the user is updated without a password',
        buildPayload({ user: { id: USER_ID, name: 'New Name' } }),
      ],
    ])('revokes nothing when %s', async (_label, payload) => {
      await handler.main(payload, buildCaller());

      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });

    it('revokes nothing when the account was already inactive', async () => {
      findByIdService.main.mockResolvedValue(buildExisting({ isActive: false }));

      await handler.main(buildPayload({ isActive: false }), buildCaller());

      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });

    it('does not revoke when the write is refused before it happens', async () => {
      findByIdService.main.mockResolvedValue(null);

      await expect(
        handler.main(buildPayload({ isActive: false }), buildCaller()),
      ).rejects.toThrow();

      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });

    it('fails the request when the revocation fails (visible, never silent)', async () => {
      sessionRevoker.revokeAllForAccounts.mockRejectedValue(new Error('revocation down'));

      await expect(handler.main(buildPayload({ isActive: false }), buildCaller())).rejects.toThrow(
        'revocation down',
      );
    });
  });
});
