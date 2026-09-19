import type { Mock } from 'vitest';
import { IamAccount, IamUpdateTenantsInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { IamGetTenantsService } from '../get/iam-get-tenants.service.js';
import { IamUpdateTenantsHandler } from './iam-update-tenants.handler.js';
import { IamUpdateTenantsService } from './iam-update-tenants.service.js';

const PARENT_ID = '11111111-1111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildCaller = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1'] },
    dTenants: [],
    ...overrides,
  }) as unknown as IamAccount;

describe('IamUpdateTenantsHandler — bulk parentId escalation guard', () => {
  let handler: IamUpdateTenantsHandler;
  let updateService: { main: Mock };
  let getService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateService = { main: vi.fn().mockResolvedValue(undefined) };
    getService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateTenantsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateTenantsService, useValue: updateService },
        { provide: IamGetTenantsService, useValue: getService },
      ],
    }).compile();

    handler = module.get<IamUpdateTenantsHandler>(IamUpdateTenantsHandler);
  });

  it('rejects a bulk update carrying parentId from a caller without SUDO', async () => {
    const payload: IamUpdateTenantsInput = { parentId: PARENT_ID };
    const caller = buildCaller({ dTenants: [PARENT_ID] });

    await expect(
      handler.main(payload, caller, { where: { isActive: { eq: true } } }),
    ).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('allows a SUDO caller to bulk-update parentId', async () => {
    const payload: IamUpdateTenantsInput = { parentId: PARENT_ID };
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] } });

    await expect(
      handler.main(payload, caller, { where: { isActive: { eq: true } } }),
    ).resolves.toBeDefined();
    expect(updateService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a bulk update that does not touch parentId, regardless of caller scope', async () => {
    const payload: IamUpdateTenantsInput = { isActive: false };
    const caller = buildCaller({ dTenants: [] });

    await expect(
      handler.main(payload, caller, { where: { isActive: { eq: true } } }),
    ).resolves.toBeDefined();
    expect(updateService.main).toHaveBeenCalledTimes(1);
  });
});
