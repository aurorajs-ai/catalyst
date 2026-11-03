import { IamTenant } from '@api/graphql.js';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamFindTenantByIdService } from '../find/iam-find-tenant-by-id.service.js';
import { IamDeleteTenantByIdHandler } from './iam-delete-tenant-by-id.handler.js';
import { IamDeleteTenantByIdService } from './iam-delete-tenant-by-id.service.js';

const TENANT_ID = 'a1111111-a111-4111-8111-111111111111';

const buildTenant = (overrides: Partial<IamTenant> = {}): IamTenant =>
  ({
    id: TENANT_ID,
    ...overrides,
  }) as unknown as IamTenant;

describe('IamDeleteTenantByIdHandler', () => {
  let handler: IamDeleteTenantByIdHandler;
  let deleteByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    deleteByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildTenant()) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamDeleteTenantByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamDeleteTenantByIdService, useValue: deleteByIdService },
        { provide: IamFindTenantByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = module.get<IamDeleteTenantByIdHandler>(IamDeleteTenantByIdHandler);
  });

  it('throws NotFoundException when the tenant does not exist', async () => {
    findByIdService.main.mockResolvedValueOnce(null);

    await expect(handler.main(TENANT_ID)).rejects.toBeInstanceOf(NotFoundException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('deletes and returns the tenant when it exists and is not managed', async () => {
    const result = await handler.main(TENANT_ID);

    expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    expect(result).toEqual(buildTenant());
  });

  describe('managed record guard (T-201 design D3)', () => {
    it('rejects a delete on a managed record when the caller declares NO identity', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildTenant({ managedBy: 'business-partner-portal' } as Partial<IamTenant>),
      );

      await expect(handler.main(TENANT_ID)).rejects.toMatchObject({
        response: {
          translation: 'iam.error.managedRecordLocked',
          placeholders: { managedBy: 'business-partner-portal' },
        },
      });
      expect(deleteByIdService.main).not.toHaveBeenCalled();
    });

    it('rejects a delete on a managed record when the caller declares a DIFFERENT identity', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildTenant({ managedBy: 'business-partner-portal' } as Partial<IamTenant>),
      );

      await expect(
        handler.main(TENANT_ID, undefined, {
          timezone: 'UTC',
          repositoryOptions: { auditing: null },
          meta: { managedBy: 'other-module' },
        }),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLocked' },
      });
      expect(deleteByIdService.main).not.toHaveBeenCalled();
    });

    it('proceeds when the caller declares the SAME identity as the managed record', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildTenant({ managedBy: 'business-partner-portal' } as Partial<IamTenant>),
      );

      await handler.main(TENANT_ID, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        meta: { managedBy: 'business-partner-portal' },
      });

      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('proceeds when the record has managedBy = null, regardless of caller identity', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildTenant({ managedBy: null } as Partial<IamTenant>),
      );

      await handler.main(TENANT_ID);

      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('strips aggregation/limit/offset/order from the constraint before the guard lookup, keeping where (T-201 CRITICAL)', async () => {
      const constraint = {
        where: { code: { eq: 'acme' } },
        relations: { parent: true },
        aggregation: { fields: [{ fn: 'count', field: 'id', as: 'value' }] },
        limit: 1,
        offset: 0,
        order: [{ field: 'id', dir: 'asc' }],
      };

      await handler.main(TENANT_ID, constraint as never);

      expect(findByIdService.main).toHaveBeenCalledWith(
        TENANT_ID,
        { where: constraint.where, relations: constraint.relations },
        undefined,
      );
    });
  });
});
