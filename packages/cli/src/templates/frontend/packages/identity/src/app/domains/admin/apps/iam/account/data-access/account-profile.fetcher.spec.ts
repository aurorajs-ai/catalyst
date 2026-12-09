/**
 * Specs for the account profile fetchers: the operations go out with exactly the documented
 * variables (no account id anywhere) and answer with what the server returned.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { mutateChangePasswordMeAccount, mutateUpdateMeAccount } from './account-profile.fetcher';
import { changePasswordMeAccountMutation, updateMeAccountMutation } from './account.graphql';

function setup(mutateResult: unknown) {
  const apollo = { mutate: vi.fn().mockReturnValue(of(mutateResult)) };
  TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: apollo }] });
  return apollo;
}

describe('mutateUpdateMeAccount', () => {
  const account = { id: 'acc-1', email: 'ana@example.com', username: 'ana', user: null };

  it('sends the payload as the only variable, with the update-me document', () => {
    const apollo = setup({ data: { iamUpdateMeAccount: account } });
    const payload = { email: 'ana@example.com', username: 'ana', user: { name: 'Ana' } };

    TestBed.runInInjectionContext(() => mutateUpdateMeAccount(payload)).subscribe();

    expect(apollo.mutate).toHaveBeenCalledOnce();
    const options = apollo.mutate.mock.calls[0][0];
    expect(options.mutation).toBe(updateMeAccountMutation);
    expect(options.variables).toEqual({ payload });
    expect(options.variables).not.toHaveProperty('id');
    expect(options.variables.payload).not.toHaveProperty('id');
  });

  it('answers with the account the server returns', () => {
    setup({ data: { iamUpdateMeAccount: account } });
    const next = vi.fn();

    TestBed.runInInjectionContext(() =>
      mutateUpdateMeAccount({ email: 'a@b.c', username: 'a' }),
    ).subscribe(next);

    expect(next).toHaveBeenCalledExactlyOnceWith(account);
  });

  it('can carry a photo removal', () => {
    const apollo = setup({ data: { iamUpdateMeAccount: account } });

    TestBed.runInInjectionContext(() =>
      mutateUpdateMeAccount({ user: { avatar: null } }),
    ).subscribe();

    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({
      payload: { user: { avatar: null } },
    });
  });
});

describe('mutateChangePasswordMeAccount', () => {
  it('sends the current and the new password and nothing else', () => {
    const apollo = setup({ data: { iamChangePasswordMeAccount: true } });

    TestBed.runInInjectionContext(() =>
      mutateChangePasswordMeAccount('Old-pass1', 'New-pass2'),
    ).subscribe();

    const options = apollo.mutate.mock.calls[0][0];
    expect(options.mutation).toBe(changePasswordMeAccountMutation);
    expect(options.variables).toEqual({ currentPassword: 'Old-pass1', newPassword: 'New-pass2' });
  });

  it('answers true when the server confirms the change', () => {
    setup({ data: { iamChangePasswordMeAccount: true } });
    const next = vi.fn();

    TestBed.runInInjectionContext(() => mutateChangePasswordMeAccount('a', 'b')).subscribe(next);

    expect(next).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('answers false when the response carries no data', () => {
    setup({ data: null });
    const next = vi.fn();

    TestBed.runInInjectionContext(() => mutateChangePasswordMeAccount('a', 'b')).subscribe(next);

    expect(next).toHaveBeenCalledExactlyOnceWith(false);
  });
});
