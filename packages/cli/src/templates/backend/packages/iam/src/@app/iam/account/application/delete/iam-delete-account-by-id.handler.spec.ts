import { IamAccount } from '@api/graphql.js';
import { IamDeleteAccountByIdService, IamFindAccountByIdService } from '@app/iam/account/index.js';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamDeleteAccountByIdHandler } from './iam-delete-account-by-id.handler.js';

const ACCOUNT_ID = 'a1111111-a111-4111-8111-111111111111';

const buildAccount = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: ACCOUNT_ID,
    ...overrides,
  }) as unknown as IamAccount;

describe('IamDeleteAccountByIdHandler', () => {
  let handler: IamDeleteAccountByIdHandler;
  let deleteByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    deleteByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildAccount()) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamDeleteAccountByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamDeleteAccountByIdService, useValue: deleteByIdService },
        { provide: IamFindAccountByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = module.get<IamDeleteAccountByIdHandler>(IamDeleteAccountByIdHandler);
  });

  it('throws NotFoundException when the account does not exist', async () => {
    findByIdService.main.mockResolvedValueOnce(null);

    await expect(handler.main(ACCOUNT_ID)).rejects.toBeInstanceOf(NotFoundException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('deletes and returns the account when it exists and is not managed', async () => {
    const result = await handler.main(ACCOUNT_ID);

    expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    expect(result).toEqual(buildAccount());
  });

  describe('managed record guard (T-201 design D3)', () => {
    it('rejects a delete on a managed record when the caller declares NO identity', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildAccount({ managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      );

      await expect(handler.main(ACCOUNT_ID)).rejects.toMatchObject({
        response: {
          translation: 'iam.error.managedRecordLocked',
          placeholders: { managedBy: 'business-partner-portal' },
        },
      });
      expect(deleteByIdService.main).not.toHaveBeenCalled();
    });

    it('rejects a delete on a managed record when the caller declares a DIFFERENT identity', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildAccount({ managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      );

      await expect(
        handler.main(ACCOUNT_ID, undefined, {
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
        buildAccount({ managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      );

      await handler.main(ACCOUNT_ID, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        meta: { managedBy: 'business-partner-portal' },
      });

      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('proceeds when the record has managedBy = null, regardless of caller identity', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildAccount({ managedBy: null } as Partial<IamAccount>),
      );

      await handler.main(ACCOUNT_ID);

      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('strips aggregation/limit/offset/order from the constraint before the guard lookup, keeping where (T-201 CRITICAL)', async () => {
      const constraint = {
        where: { tenantId: { eq: 'tenant-1' } },
        relations: { role: true },
        aggregation: { fields: [{ fn: 'count', field: 'id', as: 'value' }] },
        limit: 1,
        offset: 0,
        order: [{ field: 'id', dir: 'asc' }],
      };

      await handler.main(ACCOUNT_ID, constraint as never);

      expect(findByIdService.main).toHaveBeenCalledWith(
        ACCOUNT_ID,
        { where: constraint.where, relations: constraint.relations },
        undefined,
      );
    });
  });
});
