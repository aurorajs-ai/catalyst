import { IamCreateTenantInput } from '@api/graphql';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { IamGetTenantsService } from '../get/iam-get-tenants.service';
import { IamCreateTenantsHandler } from './iam-create-tenants.handler';
import { IamCreateTenantsService } from './iam-create-tenants.service';

const TENANT_ID_1 = 'a1111111-a111-4111-8111-111111111111';
const TENANT_ID_2 = 'b2222222-b222-4222-8222-222222222222';

const buildPayload = (overrides: Partial<IamCreateTenantInput>[] = []): IamCreateTenantInput[] => [
  { id: TENANT_ID_1, name: 'Tenant 1', isActive: true, ...overrides[0] },
  { id: TENANT_ID_2, name: 'Tenant 2', isActive: true, ...overrides[1] },
];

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
});
