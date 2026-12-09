import { IamTwoFactorService } from '@app/iam/user/index.js';
import { BadRequestException, ConflictException } from '@nestjs/common';
import type { Mock } from 'vitest';
import { IamActivateTwoFactorMeAccountHandler } from './iam-activate-two-factor-me-account.handler.js';

const ACCOUNT = { id: 'acc-1' } as never;
const translationOf = (error: unknown): unknown =>
  (error as BadRequestException).getResponse() as { translation?: string };

describe('IamActivateTwoFactorMeAccountHandler', () => {
  let service: { requireOwner: Mock; activate: Mock };
  let handler: IamActivateTwoFactorMeAccountHandler;

  beforeEach(() => {
    service = {
      requireOwner: vi.fn().mockResolvedValue({ userId: 'u1' }),
      activate: vi.fn().mockResolvedValue({ outcome: 'accepted', recoveryCodes: ['A', 'B'] }),
    };
    handler = new IamActivateTwoFactorMeAccountHandler(service as unknown as IamTwoFactorService);
  });

  it('activates the user of the TOKEN account (an id in the payload is ignored) and returns the codes', async () => {
    const payload = { code: '123456', id: 'someone-else' } as { code: string };

    await expect(handler.main(payload, ACCOUNT)).resolves.toEqual({ recoveryCodes: ['A', 'B'] });
    expect(service.requireOwner).toHaveBeenCalledWith('acc-1');
    expect(service.activate).toHaveBeenCalledWith('u1', '123456');
  });

  it.each([
    ['invalid-code', 400, 'iam.error.invalidTwoFactorCode'],
    ['locked', 400, 'iam.error.twoFactorLocked'],
    ['not-enrolled', 400, 'iam.error.twoFactorNotEnrolled'],
    ['already-enabled', 409, 'iam.error.twoFactorAlreadyEnabled'],
  ])('maps the outcome %s to HTTP %i with %s', async (outcome, status, translation) => {
    service.activate.mockResolvedValue({ outcome });

    const error = await handler.main({ code: '123456' }, ACCOUNT).catch((e: unknown) => e);

    expect((error as BadRequestException | ConflictException).getStatus()).toBe(status);
    expect(translationOf(error)).toMatchObject({ translation });
  });

  it.each([undefined, '', 42, null])(
    'refuses the code %j as invalid without touching the state',
    async (code) => {
      const error = await handler
        .main({ code } as unknown as { code: string }, ACCOUNT)
        .catch((e: unknown) => e);

      expect(translationOf(error)).toMatchObject({ translation: 'iam.error.invalidTwoFactorCode' });
      expect(service.requireOwner).not.toHaveBeenCalled();
      expect(service.activate).not.toHaveBeenCalled();
    },
  );

  it('lets the owner refusal through (capability off, SERVICE account) and activates nothing', async () => {
    service.requireOwner.mockRejectedValue(new BadRequestException('refused'));

    await expect(handler.main({ code: '123456' }, ACCOUNT)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(service.activate).not.toHaveBeenCalled();
  });
});
