import { IamAccount, IamCreateTenantInput } from '@api/graphql';
import { IamPermissions } from '@app/iam/shared';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { IamGetTenantsService } from '../get/iam-get-tenants.service';
import { IamCreateTenantsHandler } from './iam-create-tenants.handler';
import { IamCreateTenantsService } from './iam-create-tenants.service';

const TENANT_ID_1 = 'a1111111-a111-4111-8111-111111111111';
const TENANT_ID_2 = 'b2222222-b222-4222-8222-222222222222';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildPayload = (overrides: Partial<IamCreateTenantInput>[] = []): IamCreateTenantInput[] => [
  { id: TENANT_ID_1, name: 'Tenant 1', isActive: true, ...overrides[0] },
  { id: TENANT_ID_2, name: 'Tenant 2', isActive: true, ...overrides[1] },
];

const buildCaller = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1'] },
    dTenants: [],
    ...overrides,
  }) as unknown as IamAccount;

describe('IamCreateTenantsHandler — orphan-adoption integrity guard (bulk)', () => {
  let handler: IamCreateTenantsHandler;
  let createService: { main: jest.Mock };
  let getTenantsService: { main: jest.Mock };
  let eventEmitter: { emit: jest.Mock };

  beforeEach(async () => {
    createService = { main: jest.fn().mockResolvedValue(undefined) };
    getTenantsService = { main: jest.fn().mockResolvedValue([]) };
    eventEmitter = { emit: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCreateTenantsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamCreateTenantsService, useValue: createService },
        { provide: IamGetTenantsService, useValue: getTenantsService },
      ],
    }).compile();

    handler = module.get<IamCreateTenantsHandler>(IamCreateTenantsHandler);
  });

  it('rejects the whole batch when one id is already referenced as the parentId of an existing tenant', async () => {
    const payload = buildPayload();
    getTenantsService.main.mockResolvedValueOnce([
      { id: 'existing-child', parentId: TENANT_ID_2 },
    ]);

    await expect(handler.main(payload)).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.tenantIdReusedAsParent' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('allows a batch of ids none of which are referenced as any parentId', async () => {
    const payload = buildPayload();
    getTenantsService.main.mockResolvedValueOnce([]);

    await expect(handler.main(payload)).resolves.toBe(true);
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to recreate a batch that adopts orphaned children, regardless of scope', async () => {
    const payload = buildPayload();
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] } });
    getTenantsService.main.mockResolvedValueOnce([
      { id: 'existing-child', parentId: TENANT_ID_2 },
    ]);

    await expect(handler.main(payload, caller)).resolves.toBe(true);
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a non-SUDO caller who holds the whole orphaned subtree to recreate the batch', async () => {
    const payload = buildPayload();
    const caller = buildCaller({ dTenants: ['existing-child'] });
    getTenantsService.main.mockResolvedValueOnce([
      { id: 'existing-child', parentId: TENANT_ID_2 },
    ]);
    getTenantsService.main.mockResolvedValueOnce([{ id: 'existing-child', parentId: TENANT_ID_2 }]);

    await expect(handler.main(payload, caller)).resolves.toBe(true);
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('rejects a non-SUDO caller who does not hold the orphaned subtree', async () => {
    const payload = buildPayload();
    const caller = buildCaller({ dTenants: [] });
    getTenantsService.main.mockResolvedValueOnce([
      { id: 'existing-child', parentId: TENANT_ID_2 },
    ]);
    getTenantsService.main.mockResolvedValueOnce([{ id: 'existing-child', parentId: TENANT_ID_2 }]);

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 409, translation: 'iam.error.tenantIdReusedAsParent' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });
});
