import { IamTwoFactorService } from '@app/iam/user/index.js';
import { BadRequestException, ConflictException } from '@nestjs/common';
import type { Mock } from 'vitest';
import { IamDisableTwoFactorMeAccountHandler } from './iam-disable-two-factor-me-account.handler.js';

const ACCOUNT = { id: 'acc-1' } as never;
const translationOf = (error: unknown): unknown =>
  (error as BadRequestException).getResponse() as { translation?: string };

describe('IamDisableTwoFactorMeAccountHandler', () => {
  let service: { requireOwner: Mock; isPolicyRequired: Mock; disable: Mock };
  let handler: IamDisableTwoFactorMeAccountHandler;

  beforeEach(() => {
    service = {
      requireOwner: vi.fn().mockResolvedValue({ userId: 'u1', isEnabled: true }),
      isPolicyRequired: vi.fn().mockResolvedValue(false),
      disable: vi.fn().mockResolvedValue({ outcome: 'accepted' }),
    };
    handler = new IamDisableTwoFactorMeAccountHandler(service as unknown as IamTwoFactorService);
  });

  it('disables with a TOTP code for the user of the token account', async () => {
    await expect(handler.main({ code: '123456' }, ACCOUNT)).resolves.toBe(true);
    expect(service.disable).toHaveBeenCalledWith('u1', { code: '123456' });
  });

  it('disables with a recovery code', async () => {
    await expect(handler.main({ recoveryCode: 'AAAA-BBBB-CCCC-DDDD' }, ACCOUNT)).resolves.toBe(
      true,
    );
    expect(service.disable).toHaveBeenCalledWith('u1', { recoveryCode: 'AAAA-BBBB-CCCC-DDDD' });
  });

  it.each([
    ['neither proof', {}],
    ['both proofs', { code: '123456', recoveryCode: 'AAAA' }],
    ['an empty code', { code: '' }],
    ['a non-string code', { code: 123456 }],
  ])('refuses %s as an invalid code without touching the state', async (_label, payload) => {
    const error = await handler
      .main(payload as { code?: string; recoveryCode?: string }, ACCOUNT)
      .catch((e: unknown) => e);

    expect(translationOf(error)).toMatchObject({ translation: 'iam.error.invalidTwoFactorCode' });
    expect(service.disable).not.toHaveBeenCalled();
  });

  it('refuses with 409 iam.error.twoFactorRequired under the forced policy, even with a valid code', async () => {
    service.isPolicyRequired.mockResolvedValue(true);

    const error = await handler.main({ code: '123456' }, ACCOUNT).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect(translationOf(error)).toMatchObject({ translation: 'iam.error.twoFactorRequired' });
    expect(service.disable).not.toHaveBeenCalled();
  });

  it('refuses with 400 iam.error.twoFactorNotEnabled when 2FA is not active', async () => {
    service.requireOwner.mockResolvedValue({ userId: 'u1', isEnabled: false });

    const error = await handler.main({ code: '123456' }, ACCOUNT).catch((e: unknown) => e);

    expect(translationOf(error)).toMatchObject({ translation: 'iam.error.twoFactorNotEnabled' });
    expect(service.disable).not.toHaveBeenCalled();
  });

  it.each([
    ['invalid-code', 'iam.error.invalidTwoFactorCode'],
    ['locked', 'iam.error.twoFactorLocked'],
    ['not-enabled', 'iam.error.twoFactorNotEnabled'],
  ])('maps the outcome %s to %s', async (outcome, translation) => {
    service.disable.mockResolvedValue({ outcome });

    const error = await handler.main({ code: '123456' }, ACCOUNT).catch((e: unknown) => e);

    expect(translationOf(error)).toMatchObject({ translation });
  });
});
