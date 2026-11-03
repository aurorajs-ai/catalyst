import { IamTwoFactorService } from '@app/iam/user/index.js';
import { BadRequestException } from '@nestjs/common';
import type { Mock } from 'vitest';
import { IamRegenerateTwoFactorRecoveryCodesMeAccountHandler } from './iam-regenerate-two-factor-recovery-codes-me-account.handler.js';

const ACCOUNT = { id: 'acc-1' } as never;
const translationOf = (error: unknown): unknown =>
  (error as BadRequestException).getResponse() as { translation?: string };

describe('IamRegenerateTwoFactorRecoveryCodesMeAccountHandler', () => {
  let service: { requireOwner: Mock; regenerate: Mock };
  let handler: IamRegenerateTwoFactorRecoveryCodesMeAccountHandler;

  beforeEach(() => {
    service = {
      requireOwner: vi.fn().mockResolvedValue({ userId: 'u1' }),
      regenerate: vi.fn().mockResolvedValue({ outcome: 'accepted', recoveryCodes: ['N1', 'N2'] }),
    };
    handler = new IamRegenerateTwoFactorRecoveryCodesMeAccountHandler(
      service as unknown as IamTwoFactorService,
    );
  });

  it('regenerates with a TOTP code for the token account user and returns the new codes once', async () => {
    await expect(handler.main({ code: '123456' }, ACCOUNT)).resolves.toEqual({
      recoveryCodes: ['N1', 'N2'],
    });
    expect(service.requireOwner).toHaveBeenCalledWith('acc-1');
    expect(service.regenerate).toHaveBeenCalledWith('u1', '123456');
  });

  it('accepts no recovery code: the payload offers only `code`, and a missing one is invalid', async () => {
    const error = await handler
      .main({ recoveryCode: 'AAAA-BBBB-CCCC-DDDD' } as unknown as { code: string }, ACCOUNT)
      .catch((e: unknown) => e);

    expect(translationOf(error)).toMatchObject({ translation: 'iam.error.invalidTwoFactorCode' });
    expect(service.regenerate).not.toHaveBeenCalled();
  });

  it.each([
    ['invalid-code', 'iam.error.invalidTwoFactorCode'],
    ['locked', 'iam.error.twoFactorLocked'],
    ['not-enabled', 'iam.error.twoFactorNotEnabled'],
  ])('maps the outcome %s to %s and returns no codes', async (outcome, translation) => {
    service.regenerate.mockResolvedValue({ outcome });

    const error = await handler.main({ code: '123456' }, ACCOUNT).catch((e: unknown) => e);

    expect(translationOf(error)).toMatchObject({ translation });
  });

  it('lets the owner refusal through and regenerates nothing', async () => {
    service.requireOwner.mockRejectedValue(new BadRequestException('refused'));

    await expect(handler.main({ code: '123456' }, ACCOUNT)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(service.regenerate).not.toHaveBeenCalled();
  });
});
