import { IamFindAccountByIdService } from '@app/iam/account/index.js';
import { IamTwoFactorService } from '@app/iam/user/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamResetTwoFactorAccountHandler } from './iam-reset-two-factor-account.handler.js';

describe('IamResetTwoFactorAccountHandler', () => {
  let findAccountById: { main: Mock };
  let service: { findSummaryByAccountId: Mock; reset: Mock };
  let handler: IamResetTwoFactorAccountHandler;

  beforeEach(async () => {
    findAccountById = {
      main: vi
        .fn()
        .mockResolvedValue({ id: 'acc-1', type: 'USER', managedBy: 'business-partner-portal' }),
    };
    service = {
      findSummaryByAccountId: vi.fn().mockResolvedValue({ userId: 'u1' }),
      reset: vi.fn().mockResolvedValue(undefined),
    };

    // Only these two collaborators exist in the module: a handler that also needed the session
    // revoker (BR-IAM-ACCOUNT-016) or the managedBy guard's collaborators would fail to compile.
    const module = await Test.createTestingModule({
      providers: [
        IamResetTwoFactorAccountHandler,
        { provide: IamFindAccountByIdService, useValue: findAccountById },
        { provide: IamTwoFactorService, useValue: service },
      ],
    }).compile();
    handler = module.get(IamResetTwoFactorAccountHandler);
  });

  it('resets the user of the account named in the payload and answers true', async () => {
    await expect(handler.main({ id: 'acc-1' })).resolves.toBe(true);

    expect(findAccountById.main).toHaveBeenCalledWith('acc-1', undefined, undefined);
    expect(service.findSummaryByAccountId).toHaveBeenCalledWith('acc-1');
    expect(service.reset).toHaveBeenCalledWith('u1');
  });

  it('applies to an account with managedBy as well: it is not an account update', async () => {
    findAccountById.main.mockResolvedValue({ id: 'acc-1', type: 'USER', managedBy: 'iam-sync' });

    await expect(handler.main({ id: 'acc-1' }, { meta: {} } as never)).resolves.toBe(true);
    expect(service.reset).toHaveBeenCalled();
  });

  it('answers NotFound for an unknown account and resets nothing', async () => {
    findAccountById.main.mockResolvedValue(null);

    await expect(handler.main({ id: 'nope' })).rejects.toBeInstanceOf(NotFoundException);
    expect(service.reset).not.toHaveBeenCalled();
  });

  it('refuses a SERVICE account with 400 and resets nothing', async () => {
    findAccountById.main.mockResolvedValue({ id: 'acc-1', type: 'SERVICE' });

    await expect(handler.main({ id: 'acc-1' })).rejects.toBeInstanceOf(BadRequestException);
    expect(service.findSummaryByAccountId).not.toHaveBeenCalled();
    expect(service.reset).not.toHaveBeenCalled();
  });

  it('refuses a USER account that has no user row with 400', async () => {
    service.findSummaryByAccountId.mockResolvedValue(null);

    await expect(handler.main({ id: 'acc-1' })).rejects.toBeInstanceOf(BadRequestException);
    expect(service.reset).not.toHaveBeenCalled();
  });

  it.each([undefined, '', 5])(
    'refuses the id %j as a bad request before any lookup',
    async (id) => {
      await expect(handler.main({ id } as unknown as { id: string })).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(findAccountById.main).not.toHaveBeenCalled();
    },
  );
});
