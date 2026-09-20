import { IamAccount, IamCreateTenantAccountInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamFindTenantAccountByIdService } from '../find/iam-find-tenant-account-by-id.service.js';
import { IamCreateTenantAccountHandler } from './iam-create-tenant-account.handler.js';
import { IamCreateTenantAccountService } from './iam-create-tenant-account.service.js';

const TENANT_ID = 'a1111111-a111-4111-8111-111111111111'; // T
const CHILD_ID = 'a1111111-a111-4111-8111-111111111112'; // F, child of T
const TENANT_NOT_HELD = '22222222-2222-4222-8222-222222222222';
const ACCOUNT_ID = 'c1111111-c111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildPayload = (
  overrides: Partial<IamCreateTenantAccountInput> = {},
): IamCreateTenantAccountInput => ({
  tenantId: TENANT_ID,
  accountId: ACCOUNT_ID,
  ...overrides,
});

const buildCaller = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1'] },
    dTenants: [],
    ...overrides,
  }) as unknown as IamAccount;

describe('IamCreateTenantAccountHandler — tenant-scope escalation guard', () => {
  let handler: IamCreateTenantAccountHandler;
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
        IamCreateTenantAccountHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamCreateTenantAccountService, useValue: createService },
        { provide: IamFindTenantAccountByIdService, useValue: findByIdService },
        { provide: IamGetTenantsService, useValue: getTenantsService },
      ],
    }).compile();

    handler = module.get<IamCreateTenantAccountHandler>(IamCreateTenantAccountHandler);
  });

  it('rejects a caller without SUDO creating a membership for a tenant outside their dTenants', async () => {
    const payload = buildPayload({ tenantId: TENANT_NOT_HELD });
    const caller = buildCaller({ dTenants: [TENANT_ID] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('allows a SUDO caller to create a membership for a tenant outside their dTenants', async () => {
    const payload = buildPayload({ tenantId: TENANT_NOT_HELD });
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a caller acting fully inside their own scope', async () => {
    const payload = buildPayload({ tenantId: TENANT_ID });
    const caller = buildCaller({ dTenants: [TENANT_ID] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  // ── subtree escalation via the loader's hasAddChildTenants expansion ────────────────────

  it('rejects the exploit: caller holds T directly but not its child F, flagged account would gain F at next login', async () => {
    getTenantsService.main.mockResolvedValue([{ id: CHILD_ID, parentId: TENANT_ID }]);
    const payload = buildPayload({ tenantId: TENANT_ID });
    const caller = buildCaller({ dTenants: [TENANT_ID] }); // holds T, not F

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('allows creating the membership when the caller holds T AND its entire subtree', async () => {
    getTenantsService.main.mockResolvedValue([{ id: CHILD_ID, parentId: TENANT_ID }]);
    const payload = buildPayload({ tenantId: TENANT_ID });
    const caller = buildCaller({ dTenants: [TENANT_ID, CHILD_ID] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller even when T has a subtree the caller does not hold', async () => {
    getTenantsService.main.mockResolvedValue([{ id: CHILD_ID, parentId: TENANT_ID }]);
    const payload = buildPayload({ tenantId: TENANT_ID });
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });
});
