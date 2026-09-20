import { IamAccount, IamUpdateTenantAccountByIdInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamFindTenantAccountByIdService } from '../find/iam-find-tenant-account-by-id.service.js';
import { IamUpdateTenantAccountByIdHandler } from './iam-update-tenant-account-by-id.handler.js';
import { IamUpdateTenantAccountByIdService } from './iam-update-tenant-account-by-id.service.js';

const TENANT_ID = 'a1111111-a111-4111-8111-111111111111';
const TENANT_NOT_HELD = '22222222-2222-4222-8222-222222222222';
const ACCOUNT_ID = 'c1111111-c111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildExisting = () => ({ tenantId: TENANT_ID, accountId: ACCOUNT_ID });

const buildPayload = (
  overrides: Partial<IamUpdateTenantAccountByIdInput> = {},
): IamUpdateTenantAccountByIdInput => ({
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

describe('IamUpdateTenantAccountByIdHandler — tenant-scope escalation guard', () => {
  let handler: IamUpdateTenantAccountByIdHandler;
  let updateByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildExisting()) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateTenantAccountByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateTenantAccountByIdService, useValue: updateByIdService },
        { provide: IamFindTenantAccountByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = module.get<IamUpdateTenantAccountByIdHandler>(IamUpdateTenantAccountByIdHandler);
  });

  it('rejects a caller without SUDO updating a membership row outside their dTenants', async () => {
    findByIdService.main.mockResolvedValue({ tenantId: TENANT_NOT_HELD, accountId: ACCOUNT_ID });
    const payload = buildPayload({ tenantId: TENANT_NOT_HELD });
    const caller = buildCaller({ dTenants: [TENANT_ID] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows a SUDO caller to update a membership row outside their dTenants', async () => {
    findByIdService.main.mockResolvedValue({ tenantId: TENANT_NOT_HELD, accountId: ACCOUNT_ID });
    const payload = buildPayload({ tenantId: TENANT_NOT_HELD });
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a caller acting fully inside their own scope', async () => {
    const payload = buildPayload();
    const caller = buildCaller({ dTenants: [TENANT_ID] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });
});
