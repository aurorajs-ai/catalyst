import { IamAccount } from '@api/graphql.js';
import {
  IamCountAccountService,
  IamDeleteAccountsService,
  IamGetAccountsService,
} from '@app/iam/account/index.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamDeleteAccountsHandler } from './iam-delete-accounts.handler.js';

const buildAccount = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: 'a1111111-a111-4111-8111-111111111111',
    ...overrides,
  }) as unknown as IamAccount;

describe('IamDeleteAccountsHandler', () => {
  let handler: IamDeleteAccountsHandler;
  let deleteService: { main: Mock };
  let getService: { main: Mock };
  let countService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    deleteService = { main: vi.fn().mockResolvedValue(undefined) };
    getService = { main: vi.fn().mockResolvedValue([]) };
    countService = { main: vi.fn().mockResolvedValue(0) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamDeleteAccountsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamDeleteAccountsService, useValue: deleteService },
        { provide: IamGetAccountsService, useValue: getService },
        { provide: IamCountAccountService, useValue: countService },
      ],
    }).compile();

    handler = module.get<IamDeleteAccountsHandler>(IamDeleteAccountsHandler);
  });

  it('deletes and returns the matched accounts when none are managed', async () => {
    getService.main.mockResolvedValueOnce([buildAccount({ id: 'x' })]);

    const result = await handler.main({ where: { id: { in: ['x'] } } });

    expect(deleteService.main).toHaveBeenCalledTimes(1);
    expect(result).toEqual([buildAccount({ id: 'x' })]);
  });

  describe('managed record guard (T-201 design D4)', () => {
    it('rejects a bulk delete whose filter matches a foreign-managed account', async () => {
      countService.main.mockResolvedValueOnce(1);
      getService.main.mockResolvedValueOnce([
        buildAccount({ id: 'x', managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      ]);

      await expect(handler.main({ where: { id: { in: ['x'] } } })).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLockedBulk' },
      });
      expect(deleteService.main).not.toHaveBeenCalled();
    });

    it('still rejects with constraint: { limit: 0 } — pagination cannot hide a managed record', async () => {
      countService.main.mockResolvedValueOnce(1);
      getService.main.mockResolvedValueOnce([
        buildAccount({ id: 'x', managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      ]);

      await expect(
        handler.main({ where: { id: { in: ['x'] } } }, { limit: 0 }),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLockedBulk' },
      });
      expect(deleteService.main).not.toHaveBeenCalled();

      // The decide step ($count) compiles WHERE only, so it is immune to limit/offset from
      // either channel — the handler forwards `constraint` to it unmodified, on purpose. Only
      // the describe read (below) must strip the windowing keys before using it.
      expect(countService.main).toHaveBeenCalledWith(
        { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] } },
        { limit: 0 },
        undefined,
      );
      expect(getService.main).toHaveBeenCalledWith(
        { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] }, limit: 1 },
        {},
        undefined,
      );
    });

    it('still rejects with a large constraint offset — pagination cannot hide a managed record', async () => {
      countService.main.mockResolvedValueOnce(1);
      getService.main.mockResolvedValueOnce([
        buildAccount({ id: 'x', managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      ]);

      await expect(
        handler.main({ where: { id: { in: ['x'] } } }, { offset: 999999 }),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLockedBulk' },
      });
      expect(deleteService.main).not.toHaveBeenCalled();

      expect(countService.main).toHaveBeenCalledWith(
        { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] } },
        { offset: 999999 },
        undefined,
      );
      expect(getService.main).toHaveBeenCalledWith(
        { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] }, limit: 1 },
        {},
        undefined,
      );
    });

    it('proceeds when the filter matches only IAM-managed rows (managedBy = null)', async () => {
      countService.main.mockResolvedValueOnce(0);
      getService.main.mockResolvedValueOnce([buildAccount({ id: 'x' })]);

      await handler.main({ where: { id: { in: ['x'] } } });

      expect(deleteService.main).toHaveBeenCalledTimes(1);
      // `deleteService` alone would still pass with the guard removed entirely — asserting the
      // offender check ran with the expected filter proves the guard actually fired.
      expect(countService.main).toHaveBeenCalledWith(
        { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] } },
        undefined,
        undefined,
      );
    });

    it('proceeds when the caller declares the SAME identity as every matched managed row', async () => {
      countService.main.mockResolvedValueOnce(0); // no FOREIGN-managed offender for this caller
      getService.main.mockResolvedValueOnce([
        buildAccount({ id: 'x', managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      ]);

      await handler.main({ where: { id: { in: ['x'] } } }, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        meta: { managedBy: 'business-partner-portal' },
      });

      expect(deleteService.main).toHaveBeenCalledTimes(1);
      // Would fail if the guard stopped excluding the caller's OWN identity from the offender
      // filter (e.g. `ne` flipped to `eq`) — the decide count would then wrongly include this
      // caller's own managed rows as offenders.
      expect(countService.main).toHaveBeenCalledWith(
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
        },
        undefined,
        expect.objectContaining({ meta: { managedBy: 'business-partner-portal' } }),
      );
    });

    it('the decide step queries the count service with a statement composing the caller where AND the foreign-managed predicate, with no limit/offset', async () => {
      const callerWhere: QueryStatement['where'] = { isActive: { eq: true } };
      countService.main.mockResolvedValueOnce(0);

      await handler.main({ where: callerWhere, limit: 10, offset: 999999 });

      expect(countService.main).toHaveBeenCalledWith(
        { where: { and: [callerWhere, { managedBy: { isNull: false } }] } },
        undefined,
        undefined,
      );
    });
  });
});
