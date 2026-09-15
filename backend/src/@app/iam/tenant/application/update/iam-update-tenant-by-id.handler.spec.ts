import { IamAccount, IamUpdateTenantByIdInput } from '@api/graphql';
import { IamPermissions } from '@app/iam/shared';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { IamFindTenantByIdService } from '../find/iam-find-tenant-by-id.service';
import { IamUpdateTenantByIdHandler } from './iam-update-tenant-by-id.handler';
import { IamUpdateTenantByIdService } from './iam-update-tenant-by-id.service';

const TENANT_ID = 'a1111111-a111-4111-8111-111111111111';
const PARENT_HELD = '11111111-1111-4111-8111-111111111111';
const PARENT_NOT_HELD = '22222222-2222-4222-8222-222222222222';
const ACCOUNT_TO_ADD = 'c1111111-c111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildExisting = (overrides: Partial<IamUpdateTenantByIdInput> = {}) => ({
  id: TENANT_ID,
  parentId: PARENT_HELD,
  name: 'Existing tenant',
  code: null,
  isActive: true,
  ...overrides,
});

const buildPayload = (
  overrides: Partial<IamUpdateTenantByIdInput> = {},
): IamUpdateTenantByIdInput => ({
  id: TENANT_ID,
  ...overrides,
});

const buildCaller = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1'] },
    dTenants: [],
    ...overrides,
  }) as unknown as IamAccount;

describe('IamUpdateTenantByIdHandler — tenant-scope escalation guard', () => {
  let handler: IamUpdateTenantByIdHandler;
  let updateByIdService: { main: jest.Mock };
  let findByIdService: { main: jest.Mock };
  let eventEmitter: { emit: jest.Mock };

  beforeEach(async () => {
    updateByIdService = { main: jest.fn().mockResolvedValue(undefined) };
    findByIdService = { main: jest.fn().mockResolvedValue(buildExisting()) };
    eventEmitter = { emit: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateTenantByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateTenantByIdService, useValue: updateByIdService },
        { provide: IamFindTenantByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = module.get<IamUpdateTenantByIdHandler>(IamUpdateTenantByIdHandler);
  });

  it('rejects a caller without SUDO adding an account to a tenant outside their dTenants', async () => {
    const payload = buildPayload({ accountIds: [ACCOUNT_TO_ADD] });
    const caller = buildCaller({ dTenants: [PARENT_NOT_HELD] }); // does not hold TENANT_ID

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects a caller without SUDO re-parenting a tenant they do not hold', async () => {
    const payload = buildPayload({ parentId: PARENT_NOT_HELD });
    // Caller holds the NEW parent but not the tenant being moved (TENANT_ID).
    const caller = buildCaller({ dTenants: [PARENT_NOT_HELD] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects a caller without SUDO re-parenting a tenant they hold under a parent they do not hold', async () => {
    const payload = buildPayload({ parentId: PARENT_NOT_HELD });
    // Caller holds TENANT_ID (the tenant being moved) but not the new parent.
    const caller = buildCaller({ dTenants: [TENANT_ID] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows a SUDO caller to add an account to a tenant outside their dTenants', async () => {
    const payload = buildPayload({ accountIds: [ACCOUNT_TO_ADD] });
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to re-parent a tenant they do not hold under a parent they do not hold', async () => {
    const payload = buildPayload({ parentId: PARENT_NOT_HELD });
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a caller acting fully inside their own scope (holds tenant + both parents)', async () => {
    const payload = buildPayload({ accountIds: [ACCOUNT_TO_ADD], parentId: PARENT_NOT_HELD });
    const caller = buildCaller({ dTenants: [TENANT_ID, PARENT_HELD, PARENT_NOT_HELD] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('does not fire the guard on an update that touches neither accountIds nor parentId', async () => {
    const payload = buildPayload({ name: 'Renamed' });
    const caller = buildCaller({ dTenants: [] }); // holds nothing — must still be allowed

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });
});
