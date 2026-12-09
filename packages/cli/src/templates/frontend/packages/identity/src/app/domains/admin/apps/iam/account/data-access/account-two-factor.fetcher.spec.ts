/**
 * Specs for the two-factor fetchers: each operation goes out with exactly the documented
 * variables and answers with the part of the payload the caller needs. The self-service ones carry
 * no account id (the server acts on the token's account); only the admin reset names one.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import {
  mutateActivateTwoFactor,
  mutateDisableTwoFactor,
  mutateEnrollTwoFactor,
  mutateRegenerateTwoFactorRecoveryCodes,
  mutateResetTwoFactorAccount,
  queryTwoFactorStatus,
} from './account-two-factor.fetcher';
import {
  activateTwoFactorMeAccountMutation,
  disableTwoFactorMeAccountMutation,
  enrollTwoFactorMeAccountMutation,
  meTwoFactorAccountQuery,
  regenerateTwoFactorRecoveryCodesMeAccountMutation,
  resetTwoFactorAccountMutation,
} from './account.graphql';

function setup(result: unknown) {
  const apollo = {
    mutate: vi.fn().mockReturnValue(of(result)),
    query: vi.fn().mockReturnValue(of(result)),
  };
  TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: apollo }] });
  return apollo;
}

const run = <T>(fn: () => T): T => TestBed.runInInjectionContext(fn);

describe('queryTwoFactorStatus', () => {
  it('runs the status document and answers with the status', () => {
    const status = {
      isAvailable: true,
      isRequired: false,
      isEnabled: true,
      remainingRecoveryCodes: 7,
    };
    const apollo = setup({ data: { iamMeTwoFactorAccount: status } });
    const next = vi.fn();

    run(() => queryTwoFactorStatus()).subscribe(next);

    expect(apollo.query.mock.calls[0][0].query).toBe(meTwoFactorAccountQuery);
    expect(next).toHaveBeenCalledExactlyOnceWith(status);
  });
});

describe('mutateEnrollTwoFactor', () => {
  it('sends no variables and answers with the otpauth URI and the secret', () => {
    const enrollment = { otpauthUri: 'otpauth://totp/x', secret: 'S' };
    const apollo = setup({ data: { iamEnrollTwoFactorMeAccount: enrollment } });
    const next = vi.fn();

    run(() => mutateEnrollTwoFactor()).subscribe(next);

    expect(apollo.mutate.mock.calls[0][0].mutation).toBe(enrollTwoFactorMeAccountMutation);
    expect(apollo.mutate.mock.calls[0][0].variables).toBeUndefined();
    expect(next).toHaveBeenCalledExactlyOnceWith(enrollment);
  });
});

describe('mutateActivateTwoFactor', () => {
  it('sends the code and answers with the recovery codes', () => {
    const apollo = setup({
      data: { iamActivateTwoFactorMeAccount: { recoveryCodes: ['A', 'B'] } },
    });
    const next = vi.fn();

    run(() => mutateActivateTwoFactor('123456')).subscribe(next);

    expect(apollo.mutate.mock.calls[0][0].mutation).toBe(activateTwoFactorMeAccountMutation);
    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({ code: '123456' });
    expect(next).toHaveBeenCalledExactlyOnceWith(['A', 'B']);
  });
});

describe('mutateRegenerateTwoFactorRecoveryCodes', () => {
  it('sends the TOTP code and answers with the new recovery codes', () => {
    const apollo = setup({
      data: { iamRegenerateTwoFactorRecoveryCodesMeAccount: { recoveryCodes: ['N1'] } },
    });
    const next = vi.fn();

    run(() => mutateRegenerateTwoFactorRecoveryCodes('654321')).subscribe(next);

    expect(apollo.mutate.mock.calls[0][0].mutation).toBe(
      regenerateTwoFactorRecoveryCodesMeAccountMutation,
    );
    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({ code: '654321' });
    expect(next).toHaveBeenCalledExactlyOnceWith(['N1']);
  });
});

describe('mutateDisableTwoFactor', () => {
  it('sends a TOTP code as `code` only', () => {
    const apollo = setup({ data: { iamDisableTwoFactorMeAccount: true } });

    run(() => mutateDisableTwoFactor({ code: '123456' })).subscribe();

    expect(apollo.mutate.mock.calls[0][0].mutation).toBe(disableTwoFactorMeAccountMutation);
    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({ code: '123456' });
  });

  it('sends a recovery code as `recoveryCode` only and answers true on success', () => {
    const apollo = setup({ data: { iamDisableTwoFactorMeAccount: true } });
    const next = vi.fn();

    run(() => mutateDisableTwoFactor({ recoveryCode: 'AAAA-BBBB' })).subscribe(next);

    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({ recoveryCode: 'AAAA-BBBB' });
    expect(next).toHaveBeenCalledExactlyOnceWith(true);
  });
});

describe('mutateResetTwoFactorAccount', () => {
  it('names the account to reset and answers true on success', () => {
    const apollo = setup({ data: { iamResetTwoFactorAccount: true } });
    const next = vi.fn();

    run(() => mutateResetTwoFactorAccount('acc-1')).subscribe(next);

    expect(apollo.mutate.mock.calls[0][0].mutation).toBe(resetTwoFactorAccountMutation);
    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({ id: 'acc-1' });
    expect(next).toHaveBeenCalledExactlyOnceWith(true);
  });
});
