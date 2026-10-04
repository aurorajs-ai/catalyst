import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { email, form, FormField, minLength, required } from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthenticationService, isSafeRedirectPath, startAuthorizationRequest } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGithub, lucideLoader } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { environment } from 'environments/environment';
import { finalize } from 'rxjs';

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

/** The sign-in endpoint answers a bad username/password with HTTP 400 `invalid_grant`. */
const isInvalidGrant = (err: unknown): boolean =>
  err instanceof HttpErrorResponse &&
  err.status === 400 &&
  (err.error as { error?: unknown } | null)?.error === 'invalid_grant';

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
  ],
  providers: [provideIcons({ lucideGithub, lucideLoader }), provideTranslocoScope('auth')],
  template: `
    @if (showForm) {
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
            <input
              id="password"
              type="password"
              [formField]="loginForm.password"
              hlmInput
              autocomplete="current-password"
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
          <hlm-field-separator>{{ t('auth.signIn.Divider') }}</hlm-field-separator>
          <hlm-field>
            <button
              type="button"
              hlmBtn
              variant="outline"
            >
              <ng-icon
                name="lucideGithub"
                class="text-xl"
              />
              {{ t('auth.signIn.GithubButton') }}
            </button>
            <p
              class="text-center"
              hlmFieldDescription
            >
              {{ t('auth.signIn.NoAccountPrompt') }}
              <a routerLink="/auth/sign-up">{{ t('auth.signIn.SignUpLink') }}</a>
            </p>
          </hlm-field>
        </hlm-field-group>
      </form>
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

  /** The form is only reachable with a `continue`; otherwise the authorization request starts. */
  readonly showForm = this.continueTarget !== null;

  readonly loginModel = signal({
    email: '',
    password: '',
  });

  readonly loading = signal(false);
  readonly signInError = signal<string | null>(null);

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
    // start the same authorization request the guard would, so the form is always reached with one.
    if (!this.showForm) void startAuthorizationRequest('');
  }

  login(event: Event) {
    event.preventDefault();
    const continueTarget = this.continueTarget;
    if (!continueTarget || !this.loginForm().valid() || this.loading()) return;

    this.signInError.set(null);
    this.loading.set(true);
    this.authenticationService
      .signIn(this.loginModel())
      // Use `finalize` (NOT `tap`) to clear loading — `tap` only fires on next emissions,
      // leaving the spinner stuck if the request errors before emitting.
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        // Full-page navigation: `continue` is a backend `/authorize` URL that must complete the
        // OAuth round-trip in this tab, with the hub_session cookie just set.
        next: () => {
          window.location.href = continueTarget;
        },
        error: (err: unknown) => {
          this.signInError.set(
            isInvalidGrant(err) ? 'auth.signIn.errors.InvalidCredentials' : 'SomethingWentWrong',
          );
        },
      });
  }
}
