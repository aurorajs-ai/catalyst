import { IamTwoFactorService } from '@app/iam/user/index.js';
import type { Mock } from 'vitest';
import { IamMeTwoFactorAccountHandler } from './iam-me-two-factor-account.handler.js';

const ACCOUNT = { id: 'acc-1' } as never;

describe('IamMeTwoFactorAccountHandler', () => {
  let service: {
    isAvailable: Mock;
    isPolicyRequired: Mock;
    findSummaryByAccountId: Mock;
  };
  let handler: IamMeTwoFactorAccountHandler;

  beforeEach(() => {
    service = {
      isAvailable: vi.fn().mockReturnValue(true),
      isPolicyRequired: vi.fn().mockResolvedValue(false),
      findSummaryByAccountId: vi.fn().mockResolvedValue({
        userId: 'u1',
        isEnabled: false,
        remainingRecoveryCodes: 0,
      }),
    };
    handler = new IamMeTwoFactorAccountHandler(service as unknown as IamTwoFactorService);
  });

  it('reports available, not required, not enabled and zero codes for a user without 2FA', async () => {
    await expect(handler.main(ACCOUNT)).resolves.toEqual({
      isAvailable: true,
      isRequired: false,
      isEnabled: false,
      remainingRecoveryCodes: 0,
    });
  });

  it('reports the remaining recovery codes and the enabled flag of the token account user', async () => {
    service.findSummaryByAccountId.mockResolvedValue({
      userId: 'u1',
      isEnabled: true,
      remainingRecoveryCodes: 9,
    });

    await expect(handler.main(ACCOUNT)).resolves.toMatchObject({
      isEnabled: true,
      remainingRecoveryCodes: 9,
    });
    expect(service.findSummaryByAccountId).toHaveBeenCalledWith('acc-1');
  });

  it('reports the policy only while the capability is available', async () => {
    service.isPolicyRequired.mockResolvedValue(true);

    await expect(handler.main(ACCOUNT)).resolves.toMatchObject({ isRequired: true });

    service.isAvailable.mockReturnValue(false);
    service.isPolicyRequired.mockClear();

    await expect(handler.main(ACCOUNT)).resolves.toMatchObject({
      isAvailable: false,
      isRequired: false,
    });
    expect(service.isPolicyRequired).not.toHaveBeenCalled();
  });

  it('answers a status, not an error, for an account without user', async () => {
    service.findSummaryByAccountId.mockResolvedValue(null);

    await expect(handler.main(ACCOUNT)).resolves.toMatchObject({
      isEnabled: false,
      remainingRecoveryCodes: 0,
    });
  });
});
