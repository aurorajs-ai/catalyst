/**
 * Tests for ForgotPasswordForm.
 *
 * The request endpoint answers the same 200 for any email, and the form must not add a distinction
 * of its own: every well-formed email ends in the same confirmation. We drive the component class
 * directly to decouple from template rendering, TranslocoDirective and SignalForms rendering.
 */
import { HttpErrorResponse } from '@angular/common/http';
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { AuthenticationService } from '@aurora';
import { of, Subject, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';

import { ForgotPasswordForm } from './forgot-password-form';

const setup = (email: string, forgotPassword?: Observable<boolean>) => {
  const forgotSpy = vi.fn().mockReturnValue(forgotPassword ?? of(true));
  TestBed.configureTestingModule({
    providers: [
      ForgotPasswordForm,
      { provide: AuthenticationService, useValue: { forgotPassword: forgotSpy } },
    ],
  });
  const component = TestBed.inject(ForgotPasswordForm);
  component.forgotModel.set({ email });
  return { component, forgotSpy };
};

const submit = (component: ForgotPasswordForm) =>
  component.requestLink({ preventDefault: vi.fn() } as never);

describe('ForgotPasswordForm', () => {
  it.each([
    ['an empty email', '', 'auth.forgotPassword.errors.EmailRequired'],
    ['a malformed email', 'not-an-email', 'auth.forgotPassword.errors.EmailInvalid'],
  ])('is invalid with %s and sends nothing', (_label, value, message) => {
    const { component, forgotSpy } = setup(value);

    expect(component.forgotForm().valid()).toBe(false);
    expect(component.forgotForm.email().errors()[0].message).toBe(message);

    submit(component);

    expect(forgotSpy).not.toHaveBeenCalled();
    expect(component.submitted()).toBe(false);
  });

  it('calls the port with the typed email and shows the confirmation', () => {
    const { component, forgotSpy } = setup('ana@example.com');

    submit(component);

    expect(forgotSpy).toHaveBeenCalledExactlyOnceWith('ana@example.com');
    expect(component.submitted()).toBe(true);
    expect(component.requestError()).toBeNull();
    expect(component.loading()).toBe(false);
  });

  it('shows the same confirmation whichever well-formed email was typed', () => {
    const known = setup('known@example.com');
    submit(known.component);
    const confirmedKnown = known.component.submitted();
    TestBed.resetTestingModule();

    const unknown = setup('nobody@example.com');
    submit(unknown.component);

    expect(unknown.component.submitted()).toBe(confirmedKnown);
    expect(unknown.component.submitted()).toBe(true);
  });

  it('keeps loading on while the request is in flight and ignores a second submit', () => {
    const inFlight = new Subject<boolean>();
    const { component, forgotSpy } = setup('ana@example.com', inFlight);

    submit(component);
    submit(component);

    expect(component.loading()).toBe(true);
    expect(forgotSpy).toHaveBeenCalledTimes(1);

    inFlight.next(true);
    inFlight.complete();

    expect(component.loading()).toBe(false);
  });

  it('shows the generic error, no confirmation, and clears loading when the request itself fails', () => {
    const failure = new HttpErrorResponse({ status: 429, error: { statusCode: 429 } });
    const { component } = setup(
      'ana@example.com',
      throwError(() => failure),
    );

    submit(component);

    expect(component.requestError()).toBe('SomethingWentWrong');
    expect(component.submitted()).toBe(false);
    expect(component.loading()).toBe(false);
  });
});
