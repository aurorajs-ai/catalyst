import type { Mock } from 'vitest';
import { IamAccount, IamUpdateTenantsAccountsInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { IamGetTenantsAccountsService } from '../get/iam-get-tenants-accounts.service.js';
import { IamUpdateTenantsAccountsHandler } from './iam-update-tenants-accounts.handler.js';
import { IamUpdateTenantsAccountsService } from './iam-update-tenants-accounts.service.js';

const TENANT_ID = 'a1111111-a111-4111-8111-111111111111';
const ACCOUNT_ID = 'c1111111-c111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildCaller = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1'] },
    dTenants: [],
    ...overrides,
  }) as unknown as IamAccount;

describe('IamUpdateTenantsAccountsHandler — bulk membership escalation guard', () => {
  let handler: IamUpdateTenantsAccountsHandler;
  let updateService: { main: Mock };
  let getService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateService = { main: vi.fn().mockResolvedValue(undefined) };
    getService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateTenantsAccountsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateTenantsAccountsService, useValue: updateService },
        { provide: IamGetTenantsAccountsService, useValue: getService },
      ],
    }).compile();

    handler = module.get<IamUpdateTenantsAccountsHandler>(IamUpdateTenantsAccountsHandler);
  });

  it('rejects a bulk update carrying tenantId from a caller without SUDO', async () => {
    const payload: IamUpdateTenantsAccountsInput = { tenantId: TENANT_ID };
    const caller = buildCaller({ dTenants: [TENANT_ID] });

    await expect(
      handler.main(payload, caller, { where: { accountId: { eq: ACCOUNT_ID } } }),
    ).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('rejects a bulk update carrying accountId from a caller without SUDO', async () => {
    const payload: IamUpdateTenantsAccountsInput = { accountId: ACCOUNT_ID };
    const caller = buildCaller({ dTenants: [TENANT_ID] });

    await expect(
      handler.main(payload, caller, { where: { tenantId: { eq: TENANT_ID } } }),
    ).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('allows a SUDO caller to bulk-reassign tenantId/accountId', async () => {
    const payload: IamUpdateTenantsAccountsInput = { tenantId: TENANT_ID };
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] } });

    await expect(
      handler.main(payload, caller, { where: { accountId: { eq: ACCOUNT_ID } } }),
    ).resolves.toBeDefined();
    expect(updateService.main).toHaveBeenCalledTimes(1);
  });
});
