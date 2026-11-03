import { IamAccount, IamCreateTenantInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamFindTenantByIdService } from '../find/iam-find-tenant-by-id.service.js';
import { IamGetTenantsService } from '../get/iam-get-tenants.service.js';
import { IamCreateTenantHandler } from './iam-create-tenant.handler.js';
import { IamCreateTenantService } from './iam-create-tenant.service.js';

const TENANT_ID = 'a1111111-a111-4111-8111-111111111111';
const PARENT_HELD = '11111111-1111-4111-8111-111111111111';
const PARENT_NOT_HELD = '22222222-2222-4222-8222-222222222222';
const ACCOUNT_ID = 'c1111111-c111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildPayload = (overrides: Partial<IamCreateTenantInput> = {}): IamCreateTenantInput => ({
  id: TENANT_ID,
  name: 'New tenant',
  isActive: true,
  ...overrides,
});

const buildCaller = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1'] },
    dTenants: [],
    ...overrides,
  }) as unknown as IamAccount;

describe('IamCreateTenantHandler — tenant-scope escalation guard', () => {
  let handler: IamCreateTenantHandler;
  let createService: { main: Mock };
  let findByIdService: { main: Mock };
  let getTenantsService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildPayload()) };
    getTenantsService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCreateTenantHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamCreateTenantService, useValue: createService },
        { provide: IamFindTenantByIdService, useValue: findByIdService },
        { provide: IamGetTenantsService, useValue: getTenantsService },
      ],
    }).compile();

    handler = module.get<IamCreateTenantHandler>(IamCreateTenantHandler);
  });

  it('rejects a caller without SUDO creating a root tenant (no parent) with accountIds', async () => {
    const payload = buildPayload({ accountIds: [ACCOUNT_ID] });
    const caller = buildCaller();

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects a caller without SUDO creating a tenant with accountIds under a parent they do not hold', async () => {
    const payload = buildPayload({ parentId: PARENT_NOT_HELD, accountIds: [ACCOUNT_ID] });
    const caller = buildCaller({ dTenants: [PARENT_HELD] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('allows a caller without SUDO creating a tenant with accountIds under a parent they hold', async () => {
    const payload = buildPayload({ parentId: PARENT_HELD, accountIds: [ACCOUNT_ID] });
    const caller = buildCaller({ dTenants: [PARENT_HELD] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to create a root tenant with accountIds', async () => {
    const payload = buildPayload({ accountIds: [ACCOUNT_ID] });
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('does not fire the guard on a create with no accountIds, regardless of caller scope', async () => {
    const payload = buildPayload({ parentId: PARENT_NOT_HELD });
    const caller = buildCaller({ dTenants: [] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });
});

describe('IamCreateTenantHandler — orphan-adoption integrity guard', () => {
  let handler: IamCreateTenantHandler;
  let createService: { main: Mock };
  let findByIdService: { main: Mock };
  let getTenantsService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildPayload()) };
    getTenantsService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCreateTenantHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamCreateTenantService, useValue: createService },
        { provide: IamFindTenantByIdService, useValue: findByIdService },
        { provide: IamGetTenantsService, useValue: getTenantsService },
      ],
    }).compile();

    handler = module.get<IamCreateTenantHandler>(IamCreateTenantHandler);
  });

  it('rejects a tenant id already referenced as the parentId of an existing tenant', async () => {
    const payload = buildPayload();
    getTenantsService.main.mockResolvedValueOnce([{ id: 'existing-child', parentId: TENANT_ID }]);

    await expect(handler.main(payload, buildCaller())).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.tenantIdReusedAsParent' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('runs the integrity check with no currentAccount at all', async () => {
    const payload = buildPayload();
    getTenantsService.main.mockResolvedValueOnce([{ id: 'existing-child', parentId: TENANT_ID }]);

    await expect(handler.main(payload, undefined)).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.tenantIdReusedAsParent' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('allows a SUDO caller to recreate a tenant that adopts orphaned children, regardless of scope', async () => {
    const payload = buildPayload();
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });
    getTenantsService.main.mockResolvedValueOnce([{ id: 'existing-child', parentId: TENANT_ID }]);

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a non-SUDO caller who holds the whole orphaned subtree to recreate the parent', async () => {
    const payload = buildPayload();
    const caller = buildCaller({ dTenants: ['existing-child', 'existing-grandchild'] });
    // First call: direct children of the recreated id (the orphan check itself).
    getTenantsService.main.mockResolvedValueOnce([{ id: 'existing-child', parentId: TENANT_ID }]);
    // Second call: the whole tenant table, to walk the orphaned child's own descendants.
    getTenantsService.main.mockResolvedValueOnce([
      { id: 'existing-child', parentId: TENANT_ID },
      { id: 'existing-grandchild', parentId: 'existing-child' },
    ]);

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('rejects a non-SUDO caller who holds the orphaned child but not its own descendant', async () => {
    const payload = buildPayload();
    const caller = buildCaller({ dTenants: ['existing-child'] });
    getTenantsService.main.mockResolvedValueOnce([{ id: 'existing-child', parentId: TENANT_ID }]);
    getTenantsService.main.mockResolvedValueOnce([
      { id: 'existing-child', parentId: TENANT_ID },
      { id: 'existing-grandchild', parentId: 'existing-child' },
    ]);

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.tenantIdReusedAsParent' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('allows creating a tenant with a fresh id not referenced as any parentId', async () => {
    const payload = buildPayload();
    getTenantsService.main.mockResolvedValueOnce([]);

    await expect(handler.main(payload, buildCaller())).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });
});

describe('IamCreateTenantHandler — managedBy (T-201 design D5)', () => {
  let handler: IamCreateTenantHandler;
  let createService: { main: Mock };
  let findByIdService: { main: Mock };
  let getTenantsService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildPayload()) };
    getTenantsService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCreateTenantHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamCreateTenantService, useValue: createService },
        { provide: IamFindTenantByIdService, useValue: findByIdService },
        { provide: IamGetTenantsService, useValue: getTenantsService },
      ],
    }).compile();

    handler = module.get<IamCreateTenantHandler>(IamCreateTenantHandler);
  });

  it('persists managedBy from handlerMeta.meta.managedBy when the caller declares one', async () => {
    await handler.main(buildPayload(), buildCaller(), {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      meta: { managedBy: 'business-partner-portal' },
    });

    const persisted = createService.main.mock.calls[0][0];
    expect(persisted.managedBy).toBe('business-partner-portal');
  });

  it('persists managedBy = null when no caller identity is declared', async () => {
    await handler.main(buildPayload(), buildCaller(), {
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
    } as IamCreateTenantInput;

    await expect(handler.main(payload, buildCaller())).rejects.toMatchObject({
      response: {
        message: expect.arrayContaining([
          expect.stringMatching(/^managedBy: property is readonly/),
        ]),
      },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });
});
