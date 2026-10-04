/**
 * Tests for ResetPasswordForm.
 *
 * The token comes from the route (`/auth/reset-password/:token`); the confirmation field only
 * guards against typos and is never sent. A refused token is explained inline from the
 * `translation` key of the HTTP error body. We drive the component class directly to decouple from
 * template rendering, TranslocoDirective and SignalForms rendering.
 */
import { HttpErrorResponse } from '@angular/common/http';
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthenticationService } from '@aurora';
import { of, Subject, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';

import { ResetPasswordForm } from './reset-password-form';

const TOKEN = 'tok-abc';

const setup = (
  model: { password: string; confirmPassword: string },
  resetPassword?: Observable<boolean>,
) => {
  const resetSpy = vi.fn().mockReturnValue(resetPassword ?? of(true));
  const navigate = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      ResetPasswordForm,
      { provide: AuthenticationService, useValue: { resetPassword: resetSpy } },
      { provide: Router, useValue: { navigate } },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: { paramMap: { get: (key: string) => (key === 'token' ? TOKEN : null) } },
        },
      },
    ],
  });
  const component = TestBed.inject(ResetPasswordForm);
  component.resetModel.set(model);
  return { component, resetSpy, navigate };
};

const valid = { password: 'new-secret-pass', confirmPassword: 'new-secret-pass' };

const submit = (component: ResetPasswordForm) =>
  component.resetPassword({ preventDefault: vi.fn() } as never);

describe('ResetPasswordForm', () => {
  it('sends the route token and the password — and only those — then navigates to sign-in', () => {
    const { component, resetSpy, navigate } = setup(valid);

    submit(component);

    expect(resetSpy).toHaveBeenCalledExactlyOnceWith('new-secret-pass', TOKEN);
    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/auth/sign-in']);
    expect(component.loading()).toBe(false);
  });

  it('is invalid below 8 characters and sends nothing', () => {
    const { component, resetSpy, navigate } = setup({
      password: 'short',
      confirmPassword: 'short',
    });

    expect(component.resetForm().valid()).toBe(false);
    expect(component.resetForm.password().errors()[0].message).toBe(
      'auth.resetPassword.errors.PasswordTooShort',
    );

    submit(component);

    expect(resetSpy).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('is invalid when the two passwords differ, so the submit button is disabled, and sends nothing', () => {
    const { component, resetSpy, navigate } = setup({
      password: 'new-secret-pass',
      confirmPassword: 'new-secret-pasx',
    });

    expect(component.resetForm().invalid()).toBe(true);
    expect(component.resetForm.confirmPassword().errors()[0].message).toBe(
      'auth.resetPassword.errors.PasswordMismatch',
    );

    submit(component);

    expect(resetSpy).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('re-validates the confirmation when the first password changes afterwards', () => {
    const { component } = setup(valid);
    expect(component.resetForm().valid()).toBe(true);

    component.resetModel.update((m) => ({ ...m, password: 'another-secret' }));

    expect(component.resetForm().valid()).toBe(false);
  });

  it('shows the translation key from the error body inline, stays on the page and clears loading', () => {
    const refusal = new HttpErrorResponse({
      status: 400,
      error: { statusCode: 400, translation: 'iam.error.invalidPasswordResetToken' },
    });
    const { component, navigate } = setup(
      valid,
      throwError(() => refusal),
    );

    submit(component);

    expect(component.resetError()).toBe('iam.error.invalidPasswordResetToken');
    expect(navigate).not.toHaveBeenCalled();
    expect(component.loading()).toBe(false);
  });

  it('falls back to the generic error when the failure carries no translation key', () => {
    const failure = new HttpErrorResponse({ status: 0, error: null });
    const { component, navigate } = setup(
      valid,
      throwError(() => failure),
    );

    submit(component);

    expect(component.resetError()).toBe('SomethingWentWrong');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('keeps loading on while in flight, ignores a second submit and clears a previous error on retry', () => {
    const inFlight = new Subject<boolean>();
    const { component, resetSpy } = setup(valid, inFlight);
    component.resetError.set('iam.error.invalidPasswordResetToken');

    submit(component);
    submit(component);

    expect(component.loading()).toBe(true);
    expect(component.resetError()).toBeNull();
    expect(resetSpy).toHaveBeenCalledTimes(1);

    inFlight.next(true);
    inFlight.complete();

    expect(component.loading()).toBe(false);
  });
});
