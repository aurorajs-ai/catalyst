import { IamTwoFactorService } from '@app/iam/user/index.js';
import { BadRequestException, ConflictException } from '@nestjs/common';
import type { Mock } from 'vitest';
import { IamEnrollTwoFactorMeAccountHandler } from './iam-enroll-two-factor-me-account.handler.js';

const ACCOUNT = { id: 'acc-1' } as never;
const OWNER = { userId: 'u1', username: 'ana', isEnabled: false };

describe('IamEnrollTwoFactorMeAccountHandler', () => {
  let service: { requireOwner: Mock; enroll: Mock };
  let handler: IamEnrollTwoFactorMeAccountHandler;

  beforeEach(() => {
    service = {
      requireOwner: vi.fn().mockResolvedValue(OWNER),
      enroll: vi.fn().mockResolvedValue({ otpauthUri: 'otpauth://x', secret: 'SECRET' }),
    };
    handler = new IamEnrollTwoFactorMeAccountHandler(service as unknown as IamTwoFactorService);
  });

  it('enrols the user of the TOKEN account and returns the URI and the secret', async () => {
    await expect(handler.main(ACCOUNT)).resolves.toEqual({
      otpauthUri: 'otpauth://x',
      secret: 'SECRET',
    });
    expect(service.requireOwner).toHaveBeenCalledWith('acc-1');
    expect(service.enroll).toHaveBeenCalledWith(OWNER);
  });

  it('refuses with 409 iam.error.twoFactorAlreadyEnabled when 2FA is active, before generating a secret', async () => {
    service.requireOwner.mockResolvedValue({ ...OWNER, isEnabled: true });

    const error = await handler.main(ACCOUNT).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toMatchObject({
      translation: 'iam.error.twoFactorAlreadyEnabled',
    });
    expect(service.enroll).not.toHaveBeenCalled();
  });

  it('refuses the same way when the conditional write finds 2FA activated meanwhile', async () => {
    service.enroll.mockResolvedValue(null);

    await expect(handler.main(ACCOUNT)).rejects.toBeInstanceOf(ConflictException);
  });

  it('lets the owner refusal (capability off, SERVICE account) through and writes nothing', async () => {
    service.requireOwner.mockRejectedValue(new BadRequestException('refused'));

    await expect(handler.main(ACCOUNT)).rejects.toBeInstanceOf(BadRequestException);
    expect(service.enroll).not.toHaveBeenCalled();
  });
});
