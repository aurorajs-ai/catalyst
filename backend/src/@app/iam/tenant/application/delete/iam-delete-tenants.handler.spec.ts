import { IamTenant } from '@api/graphql.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamGetTenantsService } from '../get/iam-get-tenants.service.js';
import { IamDeleteTenantsHandler } from './iam-delete-tenants.handler.js';
import { IamDeleteTenantsService } from './iam-delete-tenants.service.js';

const buildTenant = (overrides: Partial<IamTenant> = {}): IamTenant =>
  ({
    id: 'a1111111-a111-4111-8111-111111111111',
    ...overrides,
  }) as unknown as IamTenant;

describe('IamDeleteTenantsHandler', () => {
  let handler: IamDeleteTenantsHandler;
  let deleteService: { main: Mock };
  let getService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    deleteService = { main: vi.fn().mockResolvedValue(undefined) };
    getService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamDeleteTenantsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamDeleteTenantsService, useValue: deleteService },
        { provide: IamGetTenantsService, useValue: getService },
      ],
    }).compile();

    handler = module.get<IamDeleteTenantsHandler>(IamDeleteTenantsHandler);
  });

  it('deletes and returns the matched tenants when none are managed', async () => {
    getService.main.mockResolvedValueOnce([]); // offender read: nothing
    getService.main.mockResolvedValueOnce([buildTenant({ id: 'x' })]); // final read

    const result = await handler.main({ where: { id: { in: ['x'] } } });

    expect(deleteService.main).toHaveBeenCalledTimes(1);
    expect(result).toEqual([buildTenant({ id: 'x' })]);
  });

  describe('managed record guard (T-201 design D4)', () => {
    it('rejects a bulk delete whose filter matches a foreign-managed tenant', async () => {
      getService.main.mockResolvedValueOnce([{ id: 'x', managedBy: 'business-partner-portal' }]);

      await expect(handler.main({ where: { id: { in: ['x'] } } })).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLockedBulk' },
      });
      expect(deleteService.main).not.toHaveBeenCalled();
    });

    it('still rejects with constraint: { limit: 0 } — pagination cannot hide a managed record', async () => {
      getService.main.mockResolvedValueOnce([{ id: 'x', managedBy: 'business-partner-portal' }]);

      await expect(
        handler.main({ where: { id: { in: ['x'] } } }, { limit: 0 }),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLockedBulk' },
      });
      expect(deleteService.main).not.toHaveBeenCalled();
    });

    it('still rejects with a large constraint offset — pagination cannot hide a managed record', async () => {
      getService.main.mockResolvedValueOnce([{ id: 'x', managedBy: 'business-partner-portal' }]);

      await expect(
        handler.main({ where: { id: { in: ['x'] } } }, { offset: 999999 }),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLockedBulk' },
      });
      expect(deleteService.main).not.toHaveBeenCalled();
    });

    it('proceeds when the filter matches only IAM-managed rows (managedBy = null)', async () => {
      getService.main.mockResolvedValueOnce([]); // offender read: nothing
      getService.main.mockResolvedValueOnce([{ id: 'x' }]); // final read

      await handler.main({ where: { id: { in: ['x'] } } });

      expect(deleteService.main).toHaveBeenCalledTimes(1);
      // Removing or bypassing the guard would collapse this into a SINGLE getService call (the
      // final read alone) — asserting the FIRST call's exact shape proves the offender check ran.
      expect(getService.main).toHaveBeenNthCalledWith(
        1,
        { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] }, limit: 1 },
        undefined,
        undefined,
      );
      expect(getService.main).toHaveBeenCalledTimes(2);
    });

    it('proceeds when the caller declares the SAME identity as every matched managed row', async () => {
      getService.main.mockResolvedValueOnce([]); // offender read: no FOREIGN-managed row for this caller
      getService.main.mockResolvedValueOnce([{ id: 'x', managedBy: 'business-partner-portal' }]);

      await handler.main({ where: { id: { in: ['x'] } } }, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        meta: { managedBy: 'business-partner-portal' },
      });

      expect(deleteService.main).toHaveBeenCalledTimes(1);
      // Would fail if the guard stopped excluding the caller's OWN identity from the offender
      // filter (e.g. `ne` flipped to `eq`) — the offender read would then wrongly match this
      // caller's own managed row.
      expect(getService.main).toHaveBeenNthCalledWith(
        1,
        {
          where: {
            and: [
              { id: { in: ['x'] } },
              {
                and: [
                  { managedBy: { isNull: false } },
                  { managedBy: { ne: 'business-partner-portal' } },
                ],
              },
            ],
          },
          limit: 1,
        },
        undefined,
        expect.objectContaining({ meta: { managedBy: 'business-partner-portal' } }),
      );
    });

    it('the offender read is bounded to limit:1, composes the caller where AND the foreign-managed predicate, and drops the caller constraint windowing', async () => {
      getService.main.mockResolvedValueOnce([]);
      getService.main.mockResolvedValueOnce([]);

      await handler.main(
        { where: { isActive: { eq: true } } },
        { limit: 10, offset: 999999, order: [{ field: 'name', dir: 'asc' }] },
      );

      const [offenderStatement, offenderConstraint] = getService.main.mock.calls[0];
      expect(offenderStatement).toEqual({
        where: { and: [{ isActive: { eq: true } }, { managedBy: { isNull: false } }] },
        limit: 1,
      });
      expect(offenderConstraint).toEqual({});
    });
  });
});
