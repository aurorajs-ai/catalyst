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
import { AuthenticationService, readPendingAuthorizationRequest } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { environment } from 'environments/environment';
import { of, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';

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

  const setup = (queryParams: Record<string, string>, signIn?: Observable<boolean>) => {
    const signInSpy = vi.fn().mockReturnValue(signIn ?? of(true));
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
    ])(
      'starts the authorization request on init (%s) instead of rendering the form',
      async (_label, params) => {
        const { component } = setup(params);

        expect(component.showForm).toBe(false);
        component.ngOnInit();
        // The PKCE challenge is derived asynchronously; wait for the navigation it ends with.
        await vi.waitFor(() => expect(assignedHref).not.toBe(''));

        expect(readPendingAuthorizationRequest()).not.toBeNull();
        const url = new URL(assignedHref);
        expect(url.pathname).toBe('/api/o-auth/authorize');
        expect(url.searchParams.get('code_challenge_method')).toBe('S256');
        expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:4200/auth/callback');
      },
    );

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
      expect(readPendingAuthorizationRequest()).toBeNull();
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
