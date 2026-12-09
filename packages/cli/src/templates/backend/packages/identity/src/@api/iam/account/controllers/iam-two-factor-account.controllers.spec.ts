/**
 * The self-service two-factor transports are parse-only: what matters is that the target can
 * only come from the token account (BR-IAM-ACCOUNT-009), so any `id` in the body is dropped here,
 * and that the reset is guarded by its own permission, not by `iam.account.update`.
 */
import { IamAccount } from '@api/graphql.js';
import type { Mock } from 'vitest';
import { IamActivateTwoFactorMeAccountController } from './iam-activate-two-factor-me-account.controller.js';
import { IamDisableTwoFactorMeAccountController } from './iam-disable-two-factor-me-account.controller.js';
import { IamRegenerateTwoFactorRecoveryCodesMeAccountController } from './iam-regenerate-two-factor-recovery-codes-me-account.controller.js';
import { IamResetTwoFactorAccountController } from './iam-reset-two-factor-account.controller.js';

const ACCOUNT = { id: 'acc-A' } as IamAccount;
const handler = (): { main: Mock } => ({ main: vi.fn().mockResolvedValue('result') });

describe('self-service two-factor controllers', () => {
  it('activate forwards only the code, with the token account', async () => {
    const h = handler();
    const controller = new IamActivateTwoFactorMeAccountController(h as never);

    await controller.main({ code: '123456', id: 'acc-B' } as never, ACCOUNT);

    expect(h.main).toHaveBeenCalledWith({ code: '123456' }, ACCOUNT);
  });

  it('disable forwards only the two proofs, with the token account', async () => {
    const h = handler();
    const controller = new IamDisableTwoFactorMeAccountController(h as never);

    await controller.main({ recoveryCode: 'AAAA', id: 'acc-B' } as never, ACCOUNT);

    expect(h.main).toHaveBeenCalledWith({ code: undefined, recoveryCode: 'AAAA' }, ACCOUNT);
  });

  it('regenerate forwards only the code, with the token account', async () => {
    const h = handler();
    const controller = new IamRegenerateTwoFactorRecoveryCodesMeAccountController(h as never);

    await controller.main({ code: '123456', id: 'acc-B' } as never, ACCOUNT);

    expect(h.main).toHaveBeenCalledWith({ code: '123456' }, ACCOUNT);
  });

  it('reset forwards the account id of the payload and is guarded by its own permission', async () => {
    const h = handler();
    const controller = new IamResetTwoFactorAccountController(h as never);

    await controller.main({ id: 'acc-B' }, 'Europe/Madrid');

    expect(h.main).toHaveBeenCalledWith({ id: 'acc-B' }, { timezone: 'Europe/Madrid' });
    const guardsMetadata = JSON.stringify(
      Reflect.getMetadataKeys(IamResetTwoFactorAccountController).map((key) =>
        Reflect.getMetadata(key, IamResetTwoFactorAccountController),
      ),
      (_k, v) => (typeof v === 'function' ? v.name : v),
    );
    expect(guardsMetadata).toContain('iam.account.resetTwoFactor');
    expect(guardsMetadata).not.toContain('iam.account.update');
  });
});
