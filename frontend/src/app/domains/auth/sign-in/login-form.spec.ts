/**
 * Tests for LoginForm.
 *
 * The form only creates the hub session (`signIn` → 204 + cookie) and then ALWAYS follows its
 * validated `continue` URL by full-page navigation — the same path for the SPA and the satellites.
 * Without a safe `continue` it starts the authorization request instead of rendering.
 *
 * We drive the component class directly to decouple from template rendering, TranslocoDirective
 * and SignalForms rendering.
 */
import { HttpErrorResponse } from '@angular/common/http';
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { AuthenticationService, type SignInOutcome } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { environment } from 'environments/environment';
import { of, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';

import es from '../../../../../public/i18n/auth/es.json';
import rootEs from '../../../../../public/i18n/es.json';

import { LoginForm, isSafeContinueUrl, resolveContinueNavigationTarget } from './login-form';

const makeActivatedRoute = (queryParams: Record<string, string> = {}) => ({
  snapshot: {
    queryParamMap: {
      get: (key: string) => queryParams[key] ?? null,
    },
  },
});

// Build continue URL from the configured API origin so validation passes in tests.
const API_ORIGIN = new URL(environment.api.rest).origin;
const CONTINUE_URL = `${API_ORIGIN}/api/o-auth/authorize?response_type=code&client_id=myapp&state=xyz`;

const EVIL_URL = 'https://evil.example/x';

const SECOND_FACTOR_TOTP: SignInOutcome = {
  status: 'second-factor',
  step: 'totp',
  challenge: 'chal-1',
};

// ── isSafeContinueUrl unit tests ────────────────────────────────────────────

describe('isSafeContinueUrl', () => {
  const apiBase = 'http://localhost:8080/api';

  it('accepts a same-origin path starting with /api/o-auth/authorize', () => {
    expect(isSafeContinueUrl('/api/o-auth/authorize?foo=bar', apiBase)).toBe(true);
  });

  it('accepts an absolute URL whose origin matches the API and path starts with /api/o-auth/authorize', () => {
    expect(isSafeContinueUrl('http://localhost:8080/api/o-auth/authorize?foo=bar', apiBase)).toBe(
      true,
    );
  });

  it('rejects an off-origin absolute URL (evil.example)', () => {
    expect(isSafeContinueUrl('https://evil.example/x', apiBase)).toBe(false);
  });

  it('rejects an evil URL that has /api/o-auth/authorize path but wrong origin', () => {
    expect(isSafeContinueUrl('https://evil.example/api/o-auth/authorize?foo=bar', apiBase)).toBe(
      false,
    );
  });

  it('rejects a null value', () => {
    expect(isSafeContinueUrl(null, apiBase)).toBe(false);
  });

  it('rejects an empty string', () => {
    expect(isSafeContinueUrl('', apiBase)).toBe(false);
  });

  it('rejects a same-origin path not starting with /api/o-auth/authorize', () => {
    expect(isSafeContinueUrl('/dashboard', apiBase)).toBe(false);
  });
});

// ── resolveContinueNavigationTarget unit tests ───────────────────────────────

describe('resolveContinueNavigationTarget', () => {
  const backendBase = 'http://localhost:8080/api';
  const backendOrigin = 'http://localhost:8080';

  it('prepends the backend origin to a bare /api/o-auth/authorize path', () => {
    const result = resolveContinueNavigationTarget('/api/o-auth/authorize?foo=bar', backendBase);
    expect(result).toBe(`${backendOrigin}/api/o-auth/authorize?foo=bar`);
  });

  it('returns an already-absolute backend URL unchanged', () => {
    const absolute = 'http://localhost:8080/api/o-auth/authorize?response_type=code';
    expect(resolveContinueNavigationTarget(absolute, backendBase)).toBe(absolute);
  });

  it('returns the path as-is when apiRestBaseUrl is relative/same-origin (non-parseable as absolute)', () => {
    // When the app is same-origin (e.g. deployed behind a proxy), environment.api.rest
    // may be a relative path. In that case the frontend and backend share the origin
    // and no prefix is needed.
    const result = resolveContinueNavigationTarget('/api/o-auth/authorize?x=1', '/api');
    expect(result).toBe('/api/o-auth/authorize?x=1');
  });

  it('does NOT produce a :4200-origin URL when the backend is on a different port', () => {
    const path = '/api/o-auth/authorize?state=abc';
    const result = resolveContinueNavigationTarget(path, backendBase);
    expect(result.startsWith('http://localhost:4200')).toBe(false);
    expect(result.startsWith(backendOrigin)).toBe(true);
  });
});

// ── Component behavior ──────────────────────────────────────────────────────

describe('LoginForm', () => {
  let assignedHref: string;

  beforeEach(() => {
    sessionStorage.clear();
    assignedHref = '';
    vi.stubGlobal('location', {
      ...window.location,
      origin: 'http://localhost:4200',
      get href() {
        return assignedHref;
      },
      set href(v: string) {
        assignedHref = v;
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  const setup = (queryParams: Record<string, string>, signIn?: Observable<SignInOutcome>) => {
    const signInSpy = vi.fn().mockReturnValue(signIn ?? of({ status: 'signed-in' }));
    TestBed.configureTestingModule({
      providers: [
        LoginForm,
        { provide: AuthenticationService, useValue: { signIn: signInSpy } },
        { provide: ActivatedRoute, useValue: makeActivatedRoute(queryParams) },
      ],
    });
    const component = TestBed.inject(LoginForm);
    component.loginModel.set({ email: 'user@example.com', password: 'secret-pass' });
    return { component, signInSpy };
  };

  const submit = (component: LoginForm) => component.login({ preventDefault: vi.fn() } as never);

  describe('without a safe continue', () => {
    it.each([
      ['no continue param', {}],
      ['an off-origin continue', { continue: EVIL_URL }],
    ])('starts the sign-in on init (%s) instead of rendering the form', (_label, params) => {
      sessionStorage.setItem('redirectURL', '/iam/accounts');
      const { component } = setup(params);

      expect(component.showForm).toBe(false);
      component.ngOnInit();

      expect(assignedHref).toBe(`${environment.api.rest}/auth/login`);
      // The route that the guard recorded survives the extra round-trip.
      expect(sessionStorage.getItem('redirectURL')).toBe('/iam/accounts');
    });

    it('never follows an unsafe continue after a successful sign-in', () => {
      const { component, signInSpy } = setup({ continue: EVIL_URL });

      submit(component);

      expect(signInSpy).not.toHaveBeenCalled();
      expect(assignedHref).not.toBe(EVIL_URL);
    });
  });

  describe('with a safe continue', () => {
    it('renders the form and does not start an authorization request on init', () => {
      const { component } = setup({ continue: CONTINUE_URL });

      component.ngOnInit();

      expect(component.showForm).toBe(true);
      expect(assignedHref).toBe('');
    });

    it('signs in with the form credentials and follows continue by full-page navigation', () => {
      const { component, signInSpy } = setup({ continue: CONTINUE_URL });

      submit(component);

      expect(signInSpy).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'secret-pass',
      });
      expect(assignedHref).toBe(CONTINUE_URL);
      expect(component.loading()).toBe(false);
    });

    it('navigates to the backend origin (not :4200) when continue is a bare path', () => {
      const barePath = '/api/o-auth/authorize?response_type=code&state=s1';
      const { component } = setup({ continue: barePath });

      submit(component);

      expect(assignedHref).toBe(`${API_ORIGIN}${barePath}`);
    });

    it('shows InvalidCredentials inline and does not navigate on HTTP 400 invalid_grant', () => {
      const rejection = new HttpErrorResponse({
        status: 400,
        error: { statusCode: 400, error: 'invalid_grant' },
      });
      const { component } = setup(
        { continue: CONTINUE_URL },
        throwError(() => rejection),
      );

      submit(component);

      expect(component.signInError()).toBe('auth.signIn.errors.InvalidCredentials');
      expect(assignedHref).toBe('');
      expect(component.loading()).toBe(false);
    });

    it.each([
      ['a 429 throttle', { status: 429, error: { error: 'throttled' } }],
      ['a 403 origin rejection', { status: 403, error: { error: 'access_denied' } }],
      ['a 500 server error', { status: 500, error: { error: 'server_error' } }],
      ['a network failure', { status: 0, error: null }],
    ])('shows the generic error inline, not InvalidCredentials, on %s', (_label, init) => {
      const failure = new HttpErrorResponse(init);
      const { component } = setup(
        { continue: CONTINUE_URL },
        throwError(() => failure),
      );

      submit(component);

      expect(component.signInError()).toBe('SomethingWentWrong');
      expect(assignedHref).toBe('');
      expect(component.loading()).toBe(false);
    });
  });
});

// ── Second factor ───────────────────────────────────────────────────────────

describe('LoginForm — second factor', () => {
  let assignedHref: string;
  let toastError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    assignedHref = '';
    vi.stubGlobal('location', {
      ...window.location,
      origin: 'http://localhost:4200',
      get href() {
        return assignedHref;
      },
      set href(v: string) {
        assignedHref = v;
      },
    });
    toastError = vi.spyOn(toast, 'error').mockImplementation(() => undefined as never);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    toastError.mockRestore();
    sessionStorage.clear();
    localStorage.clear();
  });

  const refusal = (error: string) =>
    throwError(() => new HttpErrorResponse({ status: 400, error: { statusCode: 400, error } }));

  const setup = (
    mocks: {
      signIn?: Observable<SignInOutcome>;
      verify?: Observable<boolean>;
      start?: Observable<{ otpauthUri: string; secret: string }>;
      confirm?: Observable<string[]>;
    } = {},
  ) => {
    const auth = {
      signIn: vi.fn().mockReturnValue(mocks.signIn ?? of(SECOND_FACTOR_TOTP)),
      verifySecondFactor: vi.fn().mockReturnValue(mocks.verify ?? of(true)),
      startTwoFactorEnrollment: vi
        .fn()
        .mockReturnValue(mocks.start ?? of({ otpauthUri: 'otpauth://totp/x', secret: 'SECRET' })),
      confirmTwoFactorEnrollment: vi.fn().mockReturnValue(mocks.confirm ?? of(['AAAA-BBBB'])),
    };
    TestBed.configureTestingModule({
      providers: [
        LoginForm,
        { provide: AuthenticationService, useValue: auth },
        { provide: ActivatedRoute, useValue: makeActivatedRoute({ continue: CONTINUE_URL }) },
      ],
    });
    const component = TestBed.inject(LoginForm);
    component.loginModel.set({ email: 'user@example.com', password: 'secret-pass' });
    component.login({ preventDefault: vi.fn() } as never);
    return { component, auth };
  };

  const submitCode = (component: LoginForm, code: string) => {
    component.codeModel.set({ code });
    component.verifyCode({ preventDefault: vi.fn() } as never);
  };

  it('shows the code step, without navigating, when the sign-in asks for a TOTP', () => {
    const { component } = setup();

    expect(component.step()).toBe('code');
    expect(assignedHref).toBe('');
  });

  it('keeps the challenge out of storage and out of the URL', () => {
    setup();

    expect(JSON.stringify({ ...localStorage })).not.toContain('chal-1');
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('chal-1');
    expect(assignedHref).not.toContain('chal-1');
  });

  it('a valid code completes the sign-in and follows continue', () => {
    const { component, auth } = setup();

    submitCode(component, '123456');

    expect(auth.verifySecondFactor).toHaveBeenCalledWith('chal-1', { code: '123456' });
    expect(assignedHref).toBe(CONTINUE_URL);
    expect(component.loading()).toBe(false);
  });

  it('invalid_code stays on the code step, clears the input and shows InvalidCode inline', () => {
    const { component } = setup({ verify: refusal('invalid_code') });

    submitCode(component, '000000');

    expect(component.step()).toBe('code');
    expect(component.codeModel().code).toBe('');
    expect(component.stepError()).toBe('auth.signIn.errors.InvalidCode');
    expect(assignedHref).toBe('');
    expect(component.loading()).toBe(false);
    expect(toastError).not.toHaveBeenCalled();
  });

  it('two_factor_locked shows TwoFactorLocked inline and stays on the code step', () => {
    const { component } = setup({ verify: refusal('two_factor_locked') });

    submitCode(component, '000000');

    expect(component.step()).toBe('code');
    expect(component.stepError()).toBe('auth.signIn.errors.TwoFactorLocked');
  });

  it('invalid_challenge returns to the credentials, keeps the email, clears the password and says ChallengeExpired', () => {
    const { component, auth } = setup({ verify: refusal('invalid_challenge') });

    submitCode(component, '123456');

    expect(component.step()).toBe('credentials');
    expect(component.loginModel()).toEqual({ email: 'user@example.com', password: '' });
    expect(component.signInError()).toBe('auth.signIn.errors.ChallengeExpired');
    // The stale challenge is gone: a later submit cannot reuse it.
    auth.verifySecondFactor.mockClear();
    component.verifyCode({ preventDefault: vi.fn() } as never);
    expect(auth.verifySecondFactor).not.toHaveBeenCalled();
  });

  it('any other failure shows the generic message inline, never a global toast', () => {
    const { component } = setup({
      verify: throwError(() => new HttpErrorResponse({ status: 500, error: null })),
    });

    submitCode(component, '123456');

    expect(component.step()).toBe('code');
    expect(component.stepError()).toBe('SomethingWentWrong');
    expect(toastError).not.toHaveBeenCalled();
  });

  it('the recovery-code toggle sends recoveryCode and no code', () => {
    const { component, auth } = setup();

    component.toggleRecoveryCode();
    submitCode(component, 'ABCD-EFGH');

    expect(auth.verifySecondFactor).toHaveBeenCalledWith('chal-1', { recoveryCode: 'ABCD-EFGH' });
    expect(component.useRecoveryCode()).toBe(true);
  });

  it('toggling the proof clears the typed value and the previous error', () => {
    const { component } = setup({ verify: refusal('invalid_code') });
    submitCode(component, '000000');
    component.codeModel.set({ code: '12' });

    component.toggleRecoveryCode();

    expect(component.codeModel().code).toBe('');
    expect(component.stepError()).toBeNull();
  });

  it('does not submit an empty proof', () => {
    const { component, auth } = setup();

    submitCode(component, '   ');

    expect(auth.verifySecondFactor).not.toHaveBeenCalled();
  });

  describe('forced enrollment', () => {
    const enrollSignIn = of<SignInOutcome>({
      status: 'second-factor',
      step: 'enroll',
      challenge: 'chal-1',
    });

    it('loads the enrollment for the challenge and shows its secret', () => {
      const { component, auth } = setup({ signIn: enrollSignIn });

      expect(component.step()).toBe('enroll');
      expect(auth.startTwoFactorEnrollment).toHaveBeenCalledWith('chal-1');
      expect(component.enrollment()).toEqual({ otpauthUri: 'otpauth://totp/x', secret: 'SECRET' });
      expect(assignedHref).toBe('');
    });

    it('a failed enrollment load shows the generic message and offers the way back', () => {
      const { component } = setup({
        signIn: enrollSignIn,
        start: throwError(() => new HttpErrorResponse({ status: 500, error: null })),
      });

      expect(component.step()).toBe('enroll');
      expect(component.enrollment()).toBeNull();
      expect(component.stepError()).toBe('SomethingWentWrong');
    });

    it('the confirmation shows the recovery codes and navigates only after done', () => {
      const { component, auth } = setup({ signIn: enrollSignIn });

      component.confirmEnrollment('123456');

      expect(auth.confirmTwoFactorEnrollment).toHaveBeenCalledWith('chal-1', '123456');
      expect(component.step()).toBe('recovery-codes');
      expect(component.recoveryCodes()).toEqual(['AAAA-BBBB']);
      expect(assignedHref).toBe('');

      component.finishEnrollment();

      expect(assignedHref).toBe(CONTINUE_URL);
    });

    it('a wrong first code keeps the QR and shows InvalidCode inline', () => {
      const { component } = setup({ signIn: enrollSignIn, confirm: refusal('invalid_code') });

      component.confirmEnrollment('000000');

      expect(component.step()).toBe('enroll');
      expect(component.enrollment()).not.toBeNull();
      expect(component.stepError()).toBe('auth.signIn.errors.InvalidCode');
    });

    it('invalid_challenge during the enrollment returns to the credentials', () => {
      const { component } = setup({ signIn: enrollSignIn, confirm: refusal('invalid_challenge') });

      component.confirmEnrollment('123456');

      expect(component.step()).toBe('credentials');
      expect(component.loginModel().password).toBe('');
      expect(component.signInError()).toBe('auth.signIn.errors.ChallengeExpired');
    });
  });
});

describe('LoginForm — forgot-password link', () => {
  it('links "Forgot password?" to the request screen', async () => {
    TestBed.configureTestingModule({
      imports: [
        LoginForm,
        TranslocoTestingModule.forRoot({
          langs: { en: { auth: { signIn: { ForgotPassword: 'Forgot password?' } } } },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [
        provideRouter([]),
        { provide: AuthenticationService, useValue: { signIn: vi.fn() } },
        { provide: ActivatedRoute, useValue: makeActivatedRoute({ continue: CONTINUE_URL }) },
      ],
    });
    const fixture = TestBed.createComponent(LoginForm);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const link = fixture.debugElement
      .queryAll(By.css('a'))
      .find((a) => a.nativeElement.textContent.includes('Forgot password?'));

    expect(link?.nativeElement.getAttribute('href')).toBe('/auth/forgot-password');
  });
});

describe('LoginForm — password visibility', () => {
  const setup = async () => {
    const auth = { signIn: vi.fn() };
    TestBed.configureTestingModule({
      imports: [
        LoginForm,
        TranslocoTestingModule.forRoot({
          langs: { es: { ...rootEs, auth: es } },
          translocoConfig: { defaultLang: 'es', availableLangs: ['es'] },
        }),
      ],
      providers: [
        provideRouter([]),
        { provide: AuthenticationService, useValue: auth },
        { provide: ActivatedRoute, useValue: makeActivatedRoute({ continue: CONTINUE_URL }) },
      ],
    });
    const fixture = TestBed.createComponent(LoginForm);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const passwordInput = () =>
      host.querySelector('input[autocomplete="current-password"]') as HTMLInputElement;
    const buttonNamed = (name: string) =>
      host.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);
    return { fixture, auth, host, passwordInput, buttonNamed };
  };

  it('reveals the typed password and hides it again without submitting the form', async () => {
    const { fixture, auth, passwordInput, buttonNamed } = await setup();
    fixture.componentInstance.loginModel.set({
      email: 'user@example.com',
      password: 'secret-pass',
    });
    fixture.detectChanges();
    expect(passwordInput().type).toBe('password');

    expect(buttonNamed('Mostrar contraseña')).not.toBeNull();
    buttonNamed('Mostrar contraseña')?.click();
    fixture.detectChanges();
    expect(passwordInput().type).toBe('text');
    expect(passwordInput().value).toBe('secret-pass');

    buttonNamed('Ocultar contraseña')?.click();
    fixture.detectChanges();
    expect(passwordInput().type).toBe('password');
    expect(auth.signIn).not.toHaveBeenCalled();
  });

  it('does not offer to generate a password', async () => {
    const { host, buttonNamed } = await setup();

    expect(buttonNamed('Mostrar contraseña')).not.toBeNull();
    expect(host.querySelector('[data-testid="generate-password"]')).toBeNull();
  });
});

describe('LoginForm — second factor template', () => {
  const setup = (outcome: SignInOutcome, verify: Observable<boolean> = of(true)) => {
    const auth = {
      signIn: vi.fn().mockReturnValue(of(outcome)),
      verifySecondFactor: vi.fn().mockReturnValue(verify),
      startTwoFactorEnrollment: vi
        .fn()
        .mockReturnValue(of({ otpauthUri: 'otpauth://totp/x', secret: 'SECRET' })),
    };
    TestBed.configureTestingModule({
      imports: [
        LoginForm,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              auth: {
                signIn: {
                  VerifyButton: 'Verify',
                },
              },
            },
          },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [
        provideRouter([]),
        { provide: AuthenticationService, useValue: auth },
        { provide: ActivatedRoute, useValue: makeActivatedRoute({ continue: CONTINUE_URL }) },
      ],
    });
    const fixture = TestBed.createComponent(LoginForm);
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, auth, settle };
  };

  it('renders the code step and submits what the user types in it', async () => {
    const { fixture, auth, settle } = setup(SECOND_FACTOR_TOTP);
    await settle();
    fixture.componentInstance.loginModel.set({
      email: 'user@example.com',
      password: 'secret-pass',
    });
    fixture.componentInstance.login({ preventDefault: vi.fn() } as never);
    await settle();

    // The native input behind the six Spartan OTP slots.
    const input = fixture.nativeElement.querySelector('hlm-input-otp input') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('hlm-input-otp-slot')).toHaveLength(6);
    expect(fixture.nativeElement.querySelector('hlm-input-otp').parentElement.classList).toContain(
      'justify-center',
    );
    expect(fixture.nativeElement.querySelector('#email')).toBeNull();

    input.value = '123456';
    input.dispatchEvent(new Event('input'));
    await settle();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit'),
    );

    expect(auth.verifySecondFactor).toHaveBeenCalledWith('chal-1', { code: '123456' });
  });

  it('renders the shared enrollment component on the enroll step', async () => {
    const { fixture, settle } = setup({ status: 'second-factor', step: 'enroll', challenge: 'c' });
    await settle();
    fixture.componentInstance.loginModel.set({
      email: 'user@example.com',
      password: 'secret-pass',
    });
    fixture.componentInstance.login({ preventDefault: vi.fn() } as never);
    await settle();

    expect(fixture.nativeElement.querySelector('au-two-factor-enrollment')).not.toBeNull();
  });

  it('renders ChallengeExpired, not the password-required error, after an invalid_challenge', async () => {
    const { fixture, settle } = setup(
      SECOND_FACTOR_TOTP,
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { statusCode: 400, error: 'invalid_challenge' },
          }),
      ),
    );
    await settle();
    const host = fixture.nativeElement as HTMLElement;
    // The user types the password and leaves the field: it is now touched.
    const password = host.querySelector(
      'input[autocomplete="current-password"]',
    ) as HTMLInputElement;
    password.value = 'secret-pass';
    password.dispatchEvent(new Event('input'));
    password.dispatchEvent(new Event('blur'));
    fixture.componentInstance.loginModel.update((model) => ({
      ...model,
      email: 'user@example.com',
    }));
    fixture.componentInstance.login({ preventDefault: vi.fn() } as never);
    await settle();

    const input = host.querySelector('#second-factor-code') as HTMLInputElement;
    input.value = '123456';
    input.dispatchEvent(new Event('input'));
    await settle();
    (host.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await settle();

    const errors = Array.from(host.querySelectorAll('hlm-field-error')).map((el) =>
      el.textContent?.trim(),
    );
    expect(errors).toContain('auth.signIn.errors.ChallengeExpired');
    expect(errors).not.toContain('auth.signIn.errors.PasswordRequired');
  });
});

describe('LoginForm — requesting host notice', () => {
  const cimdContinue = (clientId: string) =>
    `${API_ORIGIN}/api/o-auth/authorize?response_type=code&client_id=${encodeURIComponent(clientId)}&state=xyz`;

  const render = async (continueUrl: string) => {
    TestBed.configureTestingModule({
      imports: [
        LoginForm,
        TranslocoTestingModule.forRoot({
          langs: { es: { auth: es } },
          translocoConfig: { defaultLang: 'es', availableLangs: ['es'] },
        }),
      ],
      providers: [
        provideRouter([]),
        { provide: AuthenticationService, useValue: { signIn: vi.fn() } },
        { provide: ActivatedRoute, useValue: makeActivatedRoute({ continue: continueUrl }) },
      ],
    });
    const fixture = TestBed.createComponent(LoginForm);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  };

  const notice = (fixture: Awaited<ReturnType<typeof render>>) =>
    fixture.debugElement.query(By.css('[data-testid="requesting-host-notice"]'));

  it('names the host of an https client_id, in Spanish, and nothing else of the URL', async () => {
    const fixture = await render(cimdContinue('https://claude.ai/oauth/mcp-client.json'));

    const text = notice(fixture).nativeElement.textContent.trim();
    expect(text).toBe('Acceso solicitado por claude.ai');
    expect(text).not.toContain('mcp-client');
  });

  it('shows no notice for a plain client_id', async () => {
    const fixture = await render(cimdContinue('aurora'));

    expect(notice(fixture)).toBeNull();
  });

  it('shows no notice for a non-https URL client_id', async () => {
    const fixture = await render(cimdContinue('http://claude.ai/client.json'));

    expect(notice(fixture)).toBeNull();
  });

  it('shows no notice when the continue carries no client_id', async () => {
    const fixture = await render(`${API_ORIGIN}/api/o-auth/authorize?response_type=code`);

    expect(notice(fixture)).toBeNull();
  });
});
