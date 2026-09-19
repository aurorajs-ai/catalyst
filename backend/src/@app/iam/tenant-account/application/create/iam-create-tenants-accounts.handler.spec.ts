import type { Mock } from 'vitest';
import { IamAccount, IamCreateTenantAccountInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { IamCreateTenantsAccountsHandler } from './iam-create-tenants-accounts.handler.js';
import { IamCreateTenantsAccountsService } from './iam-create-tenants-accounts.service.js';

const TENANT_HELD = 'a1111111-a111-4111-8111-111111111111'; // T
const CHILD_ID = 'a1111111-a111-4111-8111-111111111112'; // F, child of T
const TENANT_NOT_HELD = '22222222-2222-4222-8222-222222222222';
const ACCOUNT_ID = 'c1111111-c111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildCaller = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1'] },
    dTenants: [TENANT_HELD],
    ...overrides,
  }) as unknown as IamAccount;

describe('IamCreateTenantsAccountsHandler — bulk tenant-scope escalation guard', () => {
  let handler: IamCreateTenantsAccountsHandler;
  let createService: { main: Mock };
  let getTenantsService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    getTenantsService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCreateTenantsAccountsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamCreateTenantsAccountsService, useValue: createService },
        { provide: IamGetTenantsService, useValue: getTenantsService },
      ],
    }).compile();

    handler = module.get<IamCreateTenantsAccountsHandler>(IamCreateTenantsAccountsHandler);
  });

  it('rejects the whole batch when any item targets a tenant outside caller scope', async () => {
    const payload: IamCreateTenantAccountInput[] = [
      { tenantId: TENANT_HELD, accountId: ACCOUNT_ID },
      { tenantId: TENANT_NOT_HELD, accountId: ACCOUNT_ID },
    ];
    const caller = buildCaller();

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('allows a SUDO caller to batch-create outside their dTenants', async () => {
    const payload: IamCreateTenantAccountInput[] = [
      { tenantId: TENANT_NOT_HELD, accountId: ACCOUNT_ID },
    ];
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });

    await expect(handler.main(payload, caller)).resolves.toBe(true);
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a batch fully inside caller scope', async () => {
    const payload: IamCreateTenantAccountInput[] = [
      { tenantId: TENANT_HELD, accountId: ACCOUNT_ID },
    ];
    const caller = buildCaller();

    await expect(handler.main(payload, caller)).resolves.toBe(true);
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  // ── subtree escalation via the loader's hasAddChildTenants expansion ────────────────────

  it('rejects the whole batch when an item targets T but the caller does not hold its child F', async () => {
    getTenantsService.main.mockResolvedValue([{ id: CHILD_ID, parentId: TENANT_HELD }]);
    const payload: IamCreateTenantAccountInput[] = [
      { tenantId: TENANT_HELD, accountId: ACCOUNT_ID }, // caller holds T, not F
    ];
    const caller = buildCaller(); // dTenants: [TENANT_HELD] only

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('allows the batch when the caller holds T AND its entire subtree', async () => {
    getTenantsService.main.mockResolvedValue([{ id: CHILD_ID, parentId: TENANT_HELD }]);
    const payload: IamCreateTenantAccountInput[] = [
      { tenantId: TENANT_HELD, accountId: ACCOUNT_ID },
    ];
    const caller = buildCaller({ dTenants: [TENANT_HELD, CHILD_ID] });

    await expect(handler.main(payload, caller)).resolves.toBe(true);
    expect(createService.main).toHaveBeenCalledTimes(1);
  });
});
