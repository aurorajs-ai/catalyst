import { IamAccount, IamAccountTypeEnum, IamCreateAccountInput } from '@api/graphql.js';
import {
  IamCreateAccountService,
  IamFindAccountByIdService,
  IamGetAccountsService,
} from '@app/iam/account/index.js';
import { IamGetRolesService } from '@app/iam/role/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { IamGetTenantsService } from '@app/iam/tenant/index.js';
import { IamCreateUserService } from '@app/iam/user/index.js';
import { mapToAuthenticatedAccount } from '@bridges/iam/account/adapters/iam-account-loader.adapter.js';
import { IAM_CLIENT_READER } from '@bridges/iam/client/index.js';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamCreateAccountHandler } from './iam-create-account.handler.js';

const ACCOUNT_ID = 'a1111111-a111-4111-8111-111111111111';
const CLIENT_ID = 'c1111111-c111-4111-8111-111111111111';
const ROLE_ID = 'b1111111-b111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';
const T_ROOT = '11111111-1111-4111-8111-111111111111';
const T_CHILD_1 = '11111111-1111-4111-8111-111111111112';
const T_CHILD_2 = '11111111-1111-4111-8111-111111111113';
const T_OTHER = '22222222-2222-4222-8222-222222222222';
const COLLIDER_ID = 'f0000000-f000-4000-8000-000000000000';

const buildPayload = (overrides: Partial<IamCreateAccountInput> = {}): IamCreateAccountInput => ({
  id: ACCOUNT_ID,
  type: IamAccountTypeEnum.SERVICE,
  code: null,
  email: 'service@example.com',
  username: 'service-account',
  isActive: true,
  clientId: CLIENT_ID,
  tags: null,
  scopes: null,
  hasAddChildTenants: false,
  meta: null,
  roleIds: [],
  tenantIds: [],
  ...overrides,
});

// Routed through the real `mapToAuthenticatedAccount` (not a hand-fabricated cast literal) so a
// field the mapper forgets to carry — e.g. `hasAddChildTenants` — fails the tests that depend on
// it instead of silently defaulting to `undefined` only in production.
const buildCurrentAccount = (overrides: Partial<IamAccount> = {}): IamAccount =>
  mapToAuthenticatedAccount({
    id: CALLER_ID,
    dPermissions: { all: ['p1', 'p2', 'p3', IamPermissions.SUDO] },
    ...overrides,
  } as unknown as IamAccount) as unknown as IamAccount;

/**
 * Asserting only the exception class would also pass for any other 400 (a type or null-element
 * failure); the message binds the assertion to the readonly gate
 * (`buildReadonlyFieldRejectedMessage` in `type-handler.types.ts`).
 */
const readonlyRejection = (field: string) => ({
  response: {
    message: expect.arrayContaining([
      expect.stringMatching(new RegExp(`^${field}: property is readonly`)),
    ]),
  },
});

describe('IamCreateAccountHandler', () => {
  let handler: IamCreateAccountHandler;
  let createService: { main: Mock };
  let findByIdService: { main: Mock };
  let getAccountsService: { main: Mock };
  let getRolesService: { main: Mock };
  let getTenantsService: { main: Mock };
  let clientReader: { findByIdWithApplications: Mock };
  let userCreateService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue({ id: ACCOUNT_ID }) };
    getAccountsService = { main: vi.fn().mockResolvedValue([]) };
    getRolesService = { main: vi.fn().mockResolvedValue([]) };
    getTenantsService = { main: vi.fn().mockResolvedValue([]) };
    clientReader = {
      findByIdWithApplications: vi
        .fn()
        .mockResolvedValue({ id: CLIENT_ID, applicationCodes: ['APP_A'] }),
    };
    userCreateService = { main: vi.fn().mockResolvedValue(undefined) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCreateAccountHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamCreateAccountService, useValue: createService },
        { provide: IamFindAccountByIdService, useValue: findByIdService },
        { provide: IamGetAccountsService, useValue: getAccountsService },
        { provide: IamGetRolesService, useValue: getRolesService },
        { provide: IamGetTenantsService, useValue: getTenantsService },
        { provide: IAM_CLIENT_READER, useValue: clientReader },
        { provide: IamCreateUserService, useValue: userCreateService },
      ],
    }).compile();

    handler = module.get<IamCreateAccountHandler>(IamCreateAccountHandler);
  });

  it('creates a SERVICE account without invoking user service', async () => {
    await handler.main(buildPayload(), buildCurrentAccount());

    expect(createService.main).toHaveBeenCalledTimes(1);
    expect(userCreateService.main).not.toHaveBeenCalled();
  });

  it('creates a USER account invoking both services with shared operationId', async () => {
    const payload = buildPayload({
      type: IamAccountTypeEnum.USER,
      user: {
        id: ACCOUNT_ID,
        accountId: ACCOUNT_ID,
        name: 'Jane',
        surname: 'Doe',
        avatar: null,
        mobile: null,
        langId: null,
        password: 'Abc12345!',
        rememberToken: null,
        meta: null,
      },
    });

    await handler.main(payload, buildCurrentAccount());

    expect(createService.main).toHaveBeenCalledTimes(1);
    expect(userCreateService.main).toHaveBeenCalledTimes(1);

    const accountMeta = createService.main.mock.calls[0][1];
    const userMeta = userCreateService.main.mock.calls[0][1];

    expect(accountMeta.repositoryOptions.auditing.operationSort).toBe(1);
    expect(userMeta.repositoryOptions.auditing.operationSort).toBe(2);
    expect(accountMeta.repositoryOptions.auditing.operationId).toBe(
      userMeta.repositoryOptions.auditing.operationId,
    );

    const userPayload = userCreateService.main.mock.calls[0][0];
    expect(userPayload.accountId).toBe(payload.id);
    expect(userPayload.name).toBe('Jane');
    expect(userPayload.password).not.toBe('Abc12345!'); // not plaintext
    expect(userPayload.password).toMatch(/^\$2[aby]\$/); // bcrypt hash format
  });

  it('rejects USER account creation when user block is missing', async () => {
    const payload = buildPayload({ type: IamAccountTypeEnum.USER, user: null });

    await expect(handler.main(payload, buildCurrentAccount())).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(handler.main(payload, buildCurrentAccount())).rejects.toMatchObject({
      response: { statusCode: 400, translation: 'iam.error.userBlockRequired' },
    });
    expect(createService.main).not.toHaveBeenCalled();
    expect(userCreateService.main).not.toHaveBeenCalled();
  });

  it('rejects a client-supplied dApplicationCodes on create', async () => {
    const payload = {
      ...buildPayload(),
      dApplicationCodes: ['APP_HACKED'],
    } as IamCreateAccountInput;

    await expect(handler.main(payload, buildCurrentAccount())).rejects.toMatchObject(
      readonlyRejection('dApplicationCodes'),
    );
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects a client-supplied dPermissions on create', async () => {
    const payload = {
      ...buildPayload(),
      dPermissions: { all: ['iam.sudo'] },
    } as IamCreateAccountInput;

    await expect(handler.main(payload, buildCurrentAccount())).rejects.toMatchObject(
      readonlyRejection('dPermissions'),
    );
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects a client-supplied dTenants on create', async () => {
    const payload = {
      ...buildPayload(),
      dTenants: [T_ROOT],
    } as IamCreateAccountInput;

    await expect(handler.main(payload, buildCurrentAccount())).rejects.toMatchObject(
      readonlyRejection('dTenants'),
    );
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects when email already exists', async () => {
    getAccountsService.main.mockResolvedValueOnce([
      { id: COLLIDER_ID, email: 'service@example.com', username: 'other', code: null },
    ]);

    await expect(handler.main(buildPayload(), buildCurrentAccount())).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.uniqueEmail' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects when username already exists', async () => {
    getAccountsService.main.mockResolvedValueOnce([
      { id: COLLIDER_ID, email: 'other@example.com', username: 'service-account', code: null },
    ]);

    await expect(handler.main(buildPayload(), buildCurrentAccount())).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.uniqueUsername' },
    });
  });

  it('rejects when code already exists', async () => {
    const payload = buildPayload({ code: 'CUSTOMER-007' });
    getAccountsService.main.mockResolvedValueOnce([
      { id: COLLIDER_ID, email: 'other@example.com', username: 'other', code: 'CUSTOMER-007' },
    ]);

    await expect(handler.main(payload, buildCurrentAccount())).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.uniqueCode' },
    });
  });

  it('skips code uniqueness check when payload.code is null', async () => {
    await handler.main(buildPayload({ code: null }), buildCurrentAccount());

    const callArgs = getAccountsService.main.mock.calls[0][0];
    // Aurora Query DSL: `or` is an ARRAY of where clauses, each field wrapped in
    // an operator object (`{ eq: value }`) — not the legacy Sequelize `'[or]'`
    // bracket-string key mapped to a flat field:value bag.
    expect(callArgs.where.or).toEqual(
      expect.arrayContaining([{ username: { eq: expect.any(String) } }]),
    );
    expect(callArgs.where.or.some((clause: Record<string, unknown>) => 'code' in clause)).toBe(
      false,
    );
  });

  it('computes dApplicationCodes and dPermissions from clientId/roleIds (D3 evidence)', async () => {
    clientReader.findByIdWithApplications.mockResolvedValueOnce({
      id: CLIENT_ID,
      applicationCodes: ['APP_X', 'APP_Y'],
    });
    getRolesService.main.mockResolvedValueOnce([
      { id: ROLE_ID, permissions: [{ name: 'p1' }, { name: 'p2' }] },
    ]);

    // dApplicationCodes/dPermissions/dTenants are no longer declared on the TypeScript
    // IamCreateAccountInput type, and a runtime payload that carries them is rejected by the
    // readonly gate (see the sibling rejection tests above). This test only proves the
    // server-side computation still reaches the service unconditionally.
    const payload = buildPayload({
      roleIds: [ROLE_ID],
    });

    await handler.main(payload, buildCurrentAccount());

    const persisted = createService.main.mock.calls[0][0];
    expect(persisted.dApplicationCodes).toEqual(['APP_X', 'APP_Y']);
    expect(persisted.dPermissions).toEqual({
      all: ['p1', 'p2'],
      [ROLE_ID]: ['p1', 'p2'],
    });
  });

  it('rejects when caller without SUDO assigns permissions they do not hold', async () => {
    getRolesService.main.mockResolvedValueOnce([
      { id: ROLE_ID, permissions: [{ name: 'forbidden' }] },
    ]);

    const payload = buildPayload({ roleIds: [ROLE_ID] });
    const caller = buildCurrentAccount({
      dPermissions: { all: ['p1'] },
    });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientPermissions' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('queries roles via the Aurora Query DSL — relations.permissions (not Sequelize include)', async () => {
    getRolesService.main.mockResolvedValueOnce([{ id: ROLE_ID, permissions: [{ name: 'p1' }] }]);

    const payload = buildPayload({ roleIds: [ROLE_ID] });
    await handler.main(payload, buildCurrentAccount());

    expect(getRolesService.main).toHaveBeenCalledTimes(1);
    const [queryStatement] = getRolesService.main.mock.calls[0];

    // DSL shape: relations block loads permissions, NOT a Sequelize include array.
    expect(queryStatement).not.toHaveProperty('include');
    expect(queryStatement.relations).toEqual({ permissions: true });
    expect(queryStatement.where).toEqual({ id: { in: [ROLE_ID] } });
  });

  it('allows caller with SUDO to assign any role', async () => {
    getRolesService.main.mockResolvedValueOnce([
      { id: ROLE_ID, permissions: [{ name: 'never-held-by-caller' }] },
    ]);

    const payload = buildPayload({ roleIds: [ROLE_ID] });
    const caller = buildCurrentAccount({
      dPermissions: { all: [IamPermissions.SUDO] },
    });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('rejects when caller without SUDO assigns a tenant outside their dTenants', async () => {
    const payload = buildPayload({ tenantIds: [T_ROOT] });
    const caller = buildCurrentAccount({
      dPermissions: { all: ['p1'] },
      dTenants: [T_OTHER],
    });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects when caller without SUDO widens hasAddChildTenants beyond their own dTenants', async () => {
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
    ]);

    const payload = buildPayload({ tenantIds: [T_ROOT], hasAddChildTenants: true });
    const caller = buildCurrentAccount({
      dPermissions: { all: ['p1'] },
      dTenants: [T_ROOT], // holds T_ROOT directly, but not its descendant T_CHILD_1
    });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('allows a SUDO caller to widen hasAddChildTenants beyond their own dTenants', async () => {
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
    ]);

    const payload = buildPayload({ tenantIds: [T_ROOT], hasAddChildTenants: true });
    const caller = buildCurrentAccount({
      dPermissions: { all: [IamPermissions.SUDO] },
      dTenants: [],
    });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a caller without SUDO to assign tenants fully inside their own dTenants', async () => {
    const payload = buildPayload({ tenantIds: [T_ROOT] });
    const caller = buildCurrentAccount({
      dPermissions: { all: ['p1'] },
      dTenants: [T_ROOT, T_OTHER],
    });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('persists only the direct tenantIds and expands descendants into dTenants when hasAddChildTenants is true', async () => {
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
      { id: T_CHILD_2, parentId: T_ROOT },
      { id: T_OTHER, parentId: null },
    ]);

    const payload = buildPayload({ tenantIds: [T_ROOT], hasAddChildTenants: true });
    await handler.main(payload, buildCurrentAccount());

    const persisted = createService.main.mock.calls[0][0];
    expect(persisted.tenantIds).toEqual([T_ROOT]);
    expect(new Set(persisted.dTenants)).toEqual(new Set([T_ROOT, T_CHILD_1, T_CHILD_2]));
  });

  it('leaves tenantIds and dTenants intact when hasAddChildTenants is false', async () => {
    const payload = buildPayload({ tenantIds: [T_ROOT], hasAddChildTenants: false });
    await handler.main(payload, buildCurrentAccount());

    const persisted = createService.main.mock.calls[0][0];
    expect(persisted.tenantIds).toEqual([T_ROOT]);
    expect(persisted.dTenants).toEqual([T_ROOT]);
  });

  it('does not read the tenant table when the account has no direct tenant', async () => {
    const payload = buildPayload({ tenantIds: [], hasAddChildTenants: false });
    await handler.main(payload, buildCurrentAccount());

    expect(getTenantsService.main).not.toHaveBeenCalled();
    expect(createService.main.mock.calls[0][0].dAncestorTenants).toEqual([]);
  });

  it('persists dAncestorTenants from the direct tenants, reading the tenant rows even with hasAddChildTenants false', async () => {
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
      { id: T_CHILD_2, parentId: T_CHILD_1 },
      { id: T_OTHER, parentId: null },
    ]);

    const payload = buildPayload({ tenantIds: [T_CHILD_2], hasAddChildTenants: false });
    await handler.main(payload, buildCurrentAccount());

    expect(getTenantsService.main).toHaveBeenCalledTimes(1);
    const persisted = createService.main.mock.calls[0][0];
    expect(persisted.dTenants).toEqual([T_CHILD_2]);
    expect(new Set(persisted.dAncestorTenants)).toEqual(new Set([T_ROOT, T_CHILD_1]));
  });

  it('derives dAncestorTenants from the direct tenants only, not from the descendants added to dTenants', async () => {
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
      { id: T_CHILD_2, parentId: T_CHILD_1 },
    ]);

    const payload = buildPayload({ tenantIds: [T_CHILD_1], hasAddChildTenants: true });
    await handler.main(payload, buildCurrentAccount());

    const persisted = createService.main.mock.calls[0][0];
    expect(new Set(persisted.dTenants)).toEqual(new Set([T_CHILD_1, T_CHILD_2]));
    expect(persisted.dAncestorTenants).toEqual([T_ROOT]);
  });

  it('rejects a non-SUDO caller whose own hasAddChildTenants is false setting it true on the new account', async () => {
    const payload = buildPayload({ tenantIds: [], hasAddChildTenants: true });
    const caller = buildCurrentAccount({
      dPermissions: { all: ['p1'] },
      dTenants: [],
      hasAddChildTenants: false,
    });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientHasAddChildTenantsScope' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('allows a non-SUDO caller whose own hasAddChildTenants is true to set it true on the new account', async () => {
    const payload = buildPayload({ tenantIds: [], hasAddChildTenants: true });
    const caller = buildCurrentAccount({
      dPermissions: { all: ['p1'] },
      dTenants: [],
      hasAddChildTenants: true,
    });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to set hasAddChildTenants true regardless of their own flag', async () => {
    const payload = buildPayload({ tenantIds: [], hasAddChildTenants: true });
    const caller = buildCurrentAccount({
      dPermissions: { all: [IamPermissions.SUDO] },
      dTenants: [],
      hasAddChildTenants: false,
    });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('persists the hasAddChildTenants flag itself, not only the tenant ids it derived', async () => {
    getTenantsService.main.mockResolvedValueOnce([
      { id: T_ROOT, parentId: null },
      { id: T_CHILD_1, parentId: T_ROOT },
    ]);

    const payload = buildPayload({ tenantIds: [T_ROOT], hasAddChildTenants: true });
    await handler.main(payload, buildCurrentAccount());

    expect(createService.main.mock.calls[0][0].hasAddChildTenants).toBe(true);
  });

  it('emits iam.account.created on success', async () => {
    await handler.main(buildPayload(), buildCurrentAccount());

    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'iam.account.created',
      expect.objectContaining({ payload: expect.objectContaining({ id: ACCOUNT_ID }) }),
    );
  });

  it('does not emit when uniqueness validation fails', async () => {
    getAccountsService.main.mockResolvedValueOnce([
      { id: COLLIDER_ID, email: 'service@example.com', username: 'other', code: null },
    ]);

    await expect(handler.main(buildPayload(), buildCurrentAccount())).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  describe('managedBy (T-201 design D5)', () => {
    it('persists managedBy from handlerMeta.meta.managedBy when the caller declares one', async () => {
      await handler.main(buildPayload(), buildCurrentAccount(), {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        meta: { managedBy: 'business-partner-portal' },
      });

      const persisted = createService.main.mock.calls[0][0];
      expect(persisted.managedBy).toBe('business-partner-portal');
    });

    it('persists managedBy = null when no caller identity is declared', async () => {
      await handler.main(buildPayload(), buildCurrentAccount(), {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
      });

      const persisted = createService.main.mock.calls[0][0];
      expect(persisted.managedBy).toBeNull();
    });

    it('rejects a client-supplied managedBy on create', async () => {
      const payload = {
        ...buildPayload(),
        managedBy: 'client-hacked',
      } as IamCreateAccountInput;

      await expect(handler.main(payload, buildCurrentAccount())).rejects.toMatchObject(
        readonlyRejection('managedBy'),
      );
      expect(createService.main).not.toHaveBeenCalled();
    });
  });
});
