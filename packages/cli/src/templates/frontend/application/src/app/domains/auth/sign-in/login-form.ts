import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { email, form, FormField, minLength, required } from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  AuroraPasswordInput,
  AuthenticationService,
  AuTwoFactorEnrollment,
  isSafeRedirectPath,
  startSignIn,
  type TwoFactorEnrollment,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLoader } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputOtpImports } from '@spartan-ng/helm/input-otp';
import { environment } from 'environments/environment';
import { finalize, type Observable } from 'rxjs';

/**
 * Returns true when `url` is a safe `continue` URL for the OAuth authorize flow.
 *
 * Accepts:
 *  (a) A path beginning `/api/o-auth/authorize` (no protocol, no double-slash).
 *  (b) An absolute URL whose origin exactly matches the configured backend API origin
 *      (`environment.api.rest`) AND whose path starts with `/api/o-auth/authorize`.
 *
 * Rejects all other absolute URLs, protocol-relative URLs, and empty/null values.
 * This prevents open-redirect attacks via the `?continue=` query parameter.
 *
 * @param url - The raw `continue` query param value.
 * @param apiRestBaseUrl - The configured backend REST base URL (e.g. `http://localhost:9080/api`).
 *   Defaults to `environment.api.rest`. Provided as a parameter to make testing straightforward.
 */
export const isSafeContinueUrl = (
  url: string | null,
  apiRestBaseUrl: string = environment.api.rest,
): url is string => {
  if (!url) return false;

  // (a) Path: must start with /api/o-auth/authorize but NOT be protocol-relative (//) or absolute.
  if (isSafeRedirectPath(url) && url.startsWith('/api/o-auth/authorize')) {
    return true;
  }

  // (b) Absolute URL: origin must match the configured API origin AND path must start with /api/o-auth/authorize.
  try {
    const parsed = new URL(url);
    const apiOrigin = new URL(apiRestBaseUrl).origin;
    return parsed.origin === apiOrigin && parsed.pathname.startsWith('/api/o-auth/authorize');
  } catch {
    return false;
  }
};

/**
 * Resolves the full navigation target for a validated `continue` path or absolute URL.
 *
 * When `continueUrl` is a bare path (e.g. `/api/o-auth/authorize?...`) the browser
 * would resolve it against the FRONTEND origin, not the backend origin where the
 * `/authorize` endpoint actually lives. This function prepends the backend origin when:
 *   - `apiRestBaseUrl` is an absolute URL (has a distinct origin).
 *   - The `continueUrl` is a bare path (not yet an absolute URL).
 *
 * When `continueUrl` is already an absolute URL (it passed variant (b) of isSafeContinueUrl),
 * it is returned as-is because the origin is already correct.
 *
 * When `apiRestBaseUrl` is relative/same-origin (not parseable as an absolute URL), the
 * frontend and backend share the same origin so the path resolves correctly without a prefix.
 *
 * @param continueUrl - A URL that has already passed `isSafeContinueUrl` validation.
 * @param apiRestBaseUrl - The configured backend REST base URL. Defaults to `environment.api.rest`.
 * @returns The full URL to navigate the browser to — always targeting the backend origin.
 */
export const resolveContinueNavigationTarget = (
  continueUrl: string,
  apiRestBaseUrl: string = environment.api.rest,
): string => {
  // If it is already an absolute URL, it targets the correct origin (validated by isSafeContinueUrl).
  if (/^https?:\/\//i.test(continueUrl)) {
    return continueUrl;
  }

  // It is a bare path. Prepend the backend origin if we can derive one.
  try {
    const backendOrigin = new URL(apiRestBaseUrl).origin;
    return `${backendOrigin}${continueUrl}`;
  } catch {
    // apiRestBaseUrl is relative/same-origin — path resolves correctly without prefix.
    return continueUrl;
  }
};

/**
 * The host of an `https` `client_id` in a safe `continue`, or `null` for any other client (SPA,
 * non-https, absent). Read from the `client_id` only: any name the client's metadata document
 * asserts about itself is never shown.
 */
export const requestingHostOf = (continueTarget: string | null): string | null => {
  if (!continueTarget) return null;
  try {
    const clientId = new URL(continueTarget, 'http://placeholder.invalid').searchParams.get(
      'client_id',
    );
    const parsed = clientId ? new URL(clientId) : null;
    return parsed?.protocol === 'https:' ? parsed.host : null;
  } catch {
    return null;
  }
};

/** The OAuth error code of an HTTP 400 answer (`invalid_grant`, `invalid_code`…), or `null`. */
const oauthErrorCode = (err: unknown): string | null =>
  err instanceof HttpErrorResponse && err.status === 400
    ? (((err.error as { error?: unknown } | null)?.error as string | undefined) ?? null)
    : null;

/** The sign-in endpoint answers a bad username/password with HTTP 400 `invalid_grant`. */
const isInvalidGrant = (err: unknown): boolean => oauthErrorCode(err) === 'invalid_grant';

/** Inline message of each refusal the second-factor endpoints answer; anything else is generic. */
const SECOND_FACTOR_ERRORS: Record<string, string> = {
  invalid_code: 'auth.signIn.errors.InvalidCode',
  two_factor_locked: 'auth.signIn.errors.TwoFactorLocked',
};

const TOTP_CODE_PATTERN = /^\d{6}$/;

/** `credentials` → (`code` | `enroll` → `recovery-codes`) → navigation to `continue`. */
export type LoginStep = 'credentials' | 'code' | 'enroll' | 'recovery-codes';

@Component({
  selector: 'app-login-form',
  imports: [
    FormField,
    RouterLink,
    HlmFieldImports,
    HlmInputImports,
    HlmButtonImports,
    NgIcon,
    TranslocoDirective,
    TranslocoPipe,
    AuroraPasswordInput,
    AuTwoFactorEnrollment,
    HlmInputOtpImports,
  ],
  providers: [provideIcons({ lucideLoader }), provideTranslocoScope('auth')],
  template: `
    @if (showForm) {
      @switch (step()) {
        @case ('credentials') {
          <form
            *transloco="let t; scope: 'auth'"
            (submit)="login($event)"
          >
            <hlm-field-group>
              <div class="flex flex-col items-center gap-1 text-center">
                <h1 class="text-2xl font-bold">{{ t('auth.signIn.Headline') }}</h1>
                <p class="text-muted-foreground text-sm text-balance">
                  {{ t('auth.signIn.Subheadline') }}
                </p>
                @if (requestingHost; as host) {
                  <p
                    data-testid="requesting-host-notice"
                    class="text-sm font-medium text-balance"
                  >
                    {{ t('auth.signIn.RequestingHost', { host }) }}
                  </p>
                }
              </div>
              <hlm-field>
                <label hlmFieldLabel>
                  {{ t('auth.signIn.EmailLabel') }}
                </label>
                <input
                  id="email"
                  type="email"
                  [formField]="loginForm.email"
                  [placeholder]="t('auth.signIn.EmailPlaceholder')"
                  hlmInput
                  autocomplete="email"
                />
                @if (loginForm.email().touched() && loginForm.email().invalid()) {
                  <hlm-field-error>
                    {{ loginForm.email().errors()[0].message | transloco }}
                  </hlm-field-error>
                }
              </hlm-field>
              <hlm-field>
                <div class="flex items-center">
                  <label hlmFieldLabel>
                    {{ t('auth.signIn.PasswordLabel') }}
                  </label>
                  <a
                    class="ml-auto text-sm underline-offset-4 hover:underline"
                    hlmFieldDescription
                    routerLink="/auth/forgot-password"
                  >
                    {{ t('auth.signIn.ForgotPassword') }}
                  </a>
                </div>
                <aurora-password-input
                  [formField]="loginForm.password"
                  [showGenerate]="false"
                  [autocomplete]="'current-password'"
                  [showPasswordLabel]="t('ShowPassword')"
                  [hidePasswordLabel]="t('HidePassword')"
                />
                @if (loginForm.password().touched() && loginForm.password().invalid()) {
                  <hlm-field-error>
                    {{ loginForm.password().errors()[0].message | transloco }}
                  </hlm-field-error>
                } @else if (signInError()) {
                  <hlm-field-error forceShow>
                    {{ signInError() | transloco }}
                  </hlm-field-error>
                }
              </hlm-field>
              <hlm-field>
                <button
                  type="submit"
                  [attr.aria-busy]="loading() ? 'true' : null"
                  [disabled]="loginForm().invalid() || loading()"
                  hlmBtn
                >
                  @if (loading()) {
                    <ng-icon
                      name="lucideLoader"
                      aria-hidden="true"
                      class="animate-spin text-base"
                    />
                    {{ t('auth.signIn.SubmitButtonLoading') }}
                  } @else {
                    {{ t('auth.signIn.SubmitButton') }}
                  }
                </button>
              </hlm-field>
            </hlm-field-group>
          </form>
        }
        @case ('code') {
          <form
            *transloco="let t; scope: 'auth'"
            (submit)="verifyCode($event)"
          >
            <hlm-field-group>
              <div class="flex flex-col items-center gap-1 text-center">
                <h1 class="text-2xl font-bold">{{ t('auth.signIn.CodeHeadline') }}</h1>
                <p class="text-muted-foreground text-sm text-balance">
                  {{ t('auth.signIn.CodeSubheadline') }}
                </p>
              </div>
              <hlm-field
                [class.items-center]="!useRecoveryCode()"
                [class.text-center]="!useRecoveryCode()"
              >
                <label
                  [class.justify-center]="!useRecoveryCode()"
                  hlmFieldLabel
                >
                  {{
                    useRecoveryCode()
                      ? t('auth.signIn.RecoveryCodeLabel')
                      : t('auth.signIn.CodeLabel')
                  }}
                </label>
                @if (useRecoveryCode()) {
                  <input
                    id="second-factor-code"
                    type="text"
                    [formField]="codeForm.code"
                    autocomplete="one-time-code"
                    hlmInput
                  />
                } @else {
                  <div class="flex justify-center">
                    <hlm-input-otp
                      [formField]="codeForm.code"
                      [transformPaste]="digitsOnly"
                      length="6"
                      inputId="second-factor-code"
                    >
                      <hlm-input-otp-group>
                        @for (index of firstHalf; track index) {
                          <hlm-input-otp-slot [index]="index" />
                        }
                      </hlm-input-otp-group>
                      <hlm-input-otp-separator />
                      <hlm-input-otp-group>
                        @for (index of secondHalf; track index) {
                          <hlm-input-otp-slot [index]="index" />
                        }
                      </hlm-input-otp-group>
                    </hlm-input-otp>
                  </div>
                }
                @if (stepError(); as key) {
                  <hlm-field-error forceShow>{{ key | transloco }}</hlm-field-error>
                }
              </hlm-field>
              <hlm-field>
                <button
                  type="submit"
                  [attr.aria-busy]="loading() ? 'true' : null"
                  [disabled]="!proofValid() || loading()"
                  hlmBtn
                >
                  @if (loading()) {
                    <ng-icon
                      name="lucideLoader"
                      aria-hidden="true"
                      class="animate-spin text-base"
                    />
                    {{ t('auth.signIn.VerifyButtonLoading') }}
                  } @else {
                    {{ t('auth.signIn.VerifyButton') }}
                  }
                </button>
                <button
                  type="button"
                  variant="link"
                  hlmBtn
                  (click)="toggleRecoveryCode()"
                >
                  {{
                    useRecoveryCode()
                      ? t('auth.signIn.UseAuthenticatorCode')
                      : t('auth.signIn.UseRecoveryCode')
                  }}
                </button>
                <button
                  type="button"
                  variant="ghost"
                  hlmBtn
                  (click)="backToCredentials()"
                >
                  {{ t('auth.signIn.BackToCredentials') }}
                </button>
              </hlm-field>
            </hlm-field-group>
          </form>
        }
        @case ('enroll') {
          <div
            *transloco="let t; scope: 'auth'"
            class="flex flex-col gap-6"
          >
            <div class="flex flex-col items-center gap-1 text-center">
              <h1 class="text-2xl font-bold">{{ t('auth.signIn.EnrollHeadline') }}</h1>
              <p class="text-muted-foreground text-sm text-balance">
                {{ t('auth.signIn.EnrollSubheadline') }}
              </p>
            </div>
            @if (enrollment(); as enrollment) {
              <au-two-factor-enrollment
                [otpauthUri]="enrollment.otpauthUri"
                [secret]="enrollment.secret"
                [error]="stepError()"
                [loading]="loading()"
                (codeSubmitted)="confirmEnrollment($event)"
              />
            } @else if (stepError(); as key) {
              <p
                role="alert"
                class="text-destructive text-center text-sm"
              >
                {{ key | transloco }}
              </p>
            } @else {
              <p class="text-muted-foreground text-center text-sm">
                {{ t('auth.signIn.EnrollLoading') }}
              </p>
            }
            <button
              type="button"
              variant="ghost"
              hlmBtn
              (click)="backToCredentials()"
            >
              {{ t('auth.signIn.BackToCredentials') }}
            </button>
          </div>
        }
        @case ('recovery-codes') {
          <au-two-factor-enrollment
            [recoveryCodes]="recoveryCodes()"
            (done)="finishEnrollment()"
          />
        }
      }
    }
  `,
})
export class LoginForm implements OnInit {
  private readonly authenticationService = inject(AuthenticationService);
  private readonly route = inject(ActivatedRoute);

  /**
   * Where the browser goes after the hub session exists: the `/authorize` request that brought the
   * user here, or `null` when there is none (or it is not a safe URL on the API origin).
   */
  private readonly continueTarget = ((): string | null => {
    const continueUrl = this.route.snapshot.queryParamMap.get('continue');
    return isSafeContinueUrl(continueUrl) ? resolveContinueNavigationTarget(continueUrl) : null;
  })();

  /** Host named in the notice when a CIMD client started this sign-in; `null` otherwise. */
  readonly requestingHost = requestingHostOf(this.continueTarget);

  /** The form is only reachable with a `continue`; otherwise the sign-in starts. */
  readonly showForm = this.continueTarget !== null;

  readonly loginModel = signal({
    email: '',
    password: '',
  });

  readonly loading = signal(false);
  readonly signInError = signal<string | null>(null);

  // Second factor. The challenge lives ONLY in this signal: never storage, URL or cookie, so a
  // reload drops it and the user signs in again.
  readonly step = signal<LoginStep>('credentials');
  private readonly challenge = signal<string | null>(null);
  readonly useRecoveryCode = signal(false);
  readonly codeModel = signal({ code: '' });
  readonly codeForm = form(this.codeModel);
  // Spartan's OTP input has no built-in separator: the 3 + 3 split is laid out here.
  readonly firstHalf = [0, 1, 2];
  readonly secondHalf = [3, 4, 5];
  /** Pasted codes often carry spaces or dashes ("123 456"); only the digits count. */
  readonly digitsOnly = (text: string): string => text.replace(/\D/g, '');

  /** Translation key of the inline error of the code and enrollment steps. */
  readonly stepError = signal<string | null>(null);
  readonly enrollment = signal<TwoFactorEnrollment | null>(null);
  readonly recoveryCodes = signal<string[] | null>(null);
  readonly proofValid = computed(() => {
    const code = this.codeModel().code.trim();
    return this.useRecoveryCode() ? code !== '' : TOTP_CODE_PATTERN.test(code);
  });

  // Validation messages reference translation keys; the template pipes the resulting
  // string through `| transloco` to render localized text. Storing keys (not literals)
  // keeps the form reactive to language switches without re-instantiating the form.
  readonly loginForm = form(this.loginModel, (f) => {
    required(f.email, { message: 'auth.signIn.errors.EmailRequired' });
    email(f.email, { message: 'auth.signIn.errors.EmailInvalid' });
    required(f.password, { message: 'auth.signIn.errors.PasswordRequired' });
    minLength(f.password, 8, { message: 'auth.signIn.errors.PasswordTooShort' });
  });

  ngOnInit(): void {
    // Entered without a safe `continue` (typed URL, bookmark, the coordinator's sign-in redirect):
    // start the same sign-in the guard would, so the form is always reached with one.
    if (!this.showForm) startSignIn();
  }

  login(event: Event) {
    event.preventDefault();
    if (!this.continueTarget || !this.loginForm().valid() || this.loading()) return;

    this.signInError.set(null);
    this.loading.set(true);
    this.authenticationService
      .signIn(this.loginModel())
      // Use `finalize` (NOT `tap`) to clear loading — `tap` only fires on next emissions,
      // leaving the spinner stuck if the request errors before emitting.
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (outcome) => {
          if (outcome.status === 'signed-in') return this.proceed();
          this.challenge.set(outcome.challenge);
          this.stepError.set(null);
          this.step.set(outcome.step === 'enroll' ? 'enroll' : 'code');
          if (outcome.step === 'enroll') this.loadEnrollment(outcome.challenge);
        },
        error: (err: unknown) => {
          this.signInError.set(
            isInvalidGrant(err) ? 'auth.signIn.errors.InvalidCredentials' : 'SomethingWentWrong',
          );
        },
      });
  }

  verifyCode(event: Event) {
    event.preventDefault();
    const challenge = this.challenge();
    if (!challenge || !this.proofValid() || this.loading()) return;

    const value = this.codeModel().code.trim();
    this.runSecondFactor(
      this.authenticationService.verifySecondFactor(
        challenge,
        this.useRecoveryCode() ? { recoveryCode: value } : { code: value },
      ),
      () => this.proceed(),
    );
  }

  toggleRecoveryCode() {
    this.useRecoveryCode.update((current) => !current);
    this.codeModel.set({ code: '' });
    this.stepError.set(null);
  }

  confirmEnrollment(code: string) {
    const challenge = this.challenge();
    if (!challenge || this.loading()) return;

    this.runSecondFactor(
      this.authenticationService.confirmTwoFactorEnrollment(challenge, code),
      (codes) => {
        this.recoveryCodes.set(codes);
        this.step.set('recovery-codes');
      },
    );
  }

  /** The user confirmed having saved the recovery codes: only now is the sign-in left. */
  finishEnrollment() {
    this.proceed();
  }

  backToCredentials() {
    this.resetToCredentials();
  }

  private loadEnrollment(challenge: string) {
    this.loading.set(true);
    this.authenticationService
      .startTwoFactorEnrollment(challenge)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (enrollment) => this.enrollment.set(enrollment),
        error: (err: unknown) => this.failSecondFactor(err),
      });
  }

  private runSecondFactor<T>(request: Observable<T>, onSuccess: (result: T) => void) {
    this.stepError.set(null);
    this.loading.set(true);
    request
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({ next: onSuccess, error: (err: unknown) => this.failSecondFactor(err) });
  }

  /** Every refusal renders inline: the second-factor endpoints use plain HTTP, no global toast. */
  private failSecondFactor(err: unknown) {
    const code = oauthErrorCode(err);
    if (code === 'invalid_challenge') {
      this.resetToCredentials();
      this.signInError.set('auth.signIn.errors.ChallengeExpired');
      return;
    }
    this.codeModel.set({ code: '' });
    this.stepError.set((code && SECOND_FACTOR_ERRORS[code]) || 'SomethingWentWrong');
  }

  /** Drops the challenge and everything derived from it; the email stays, the password does not. */
  private resetToCredentials() {
    this.challenge.set(null);
    this.step.set('credentials');
    this.useRecoveryCode.set(false);
    this.codeModel.set({ code: '' });
    this.stepError.set(null);
    this.enrollment.set(null);
    this.recoveryCodes.set(null);
    this.signInError.set(null);
    this.loginModel.update((model) => ({ ...model, password: '' }));
    // The emptied password must not read as a validation error: drop its touched/dirty state so
    // the template falls through to the ChallengeExpired message.
    this.loginForm.password().reset();
  }

  /**
   * Full-page navigation: `continue` is a backend `/authorize` URL that must complete the OAuth
   * round-trip in this tab, with the hub_session cookie just set.
   */
  private proceed() {
    if (this.continueTarget) window.location.href = this.continueTarget;
  }
}
