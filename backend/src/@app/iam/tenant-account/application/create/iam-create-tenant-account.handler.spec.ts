import { IamAccount, IamCreateTenantAccountInput } from '@api/graphql';
import { IamPermissions } from '@app/iam/shared';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { IamFindTenantAccountByIdService } from '../find/iam-find-tenant-account-by-id.service';
import { IamCreateTenantAccountHandler } from './iam-create-tenant-account.handler';
import { IamCreateTenantAccountService } from './iam-create-tenant-account.service';

const TENANT_ID = 'a1111111-a111-4111-8111-111111111111';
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
  let createService: { main: jest.Mock };
  let findByIdService: { main: jest.Mock };
  let eventEmitter: { emit: jest.Mock };

  beforeEach(async () => {
    createService = { main: jest.fn().mockResolvedValue(undefined) };
    findByIdService = { main: jest.fn().mockResolvedValue(buildPayload()) };
    eventEmitter = { emit: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCreateTenantAccountHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamCreateTenantAccountService, useValue: createService },
        { provide: IamFindTenantAccountByIdService, useValue: findByIdService },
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
});
