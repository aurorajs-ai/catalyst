import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { email, form, FormField, minLength, required } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGithub, lucideLoader } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { finalize } from 'rxjs';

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
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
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
          <label
            hlmFieldLabel
            for="email"
          >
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
            <label
              hlmFieldLabel
              for="password"
            >
              {{ t('auth.signIn.PasswordLabel') }}
            </label>
            <a
              class="ml-auto text-sm underline-offset-4 hover:underline"
              hlmFieldDescription
              routerLink="."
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
  `,
})
export class LoginForm {
  private readonly authenticationService = inject(AuthenticationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly loginModel = signal({
    email: '',
    password: '',
  });

  readonly loading = signal(false);

  // Validation messages reference translation keys; the template pipes the resulting
  // string through `| transloco` to render localized text. Storing keys (not literals)
  // keeps the form reactive to language switches without re-instantiating the form.
  readonly loginForm = form(this.loginModel, (f) => {
    required(f.email, { message: 'auth.signIn.errors.EmailRequired' });
    email(f.email, { message: 'auth.signIn.errors.EmailInvalid' });
    required(f.password, { message: 'auth.signIn.errors.PasswordRequired' });
    minLength(f.password, 8, { message: 'auth.signIn.errors.PasswordTooShort' });
  });

  login(event: Event) {
    event.preventDefault();
    if (!this.loginForm().valid() || this.loading()) return;

    this.loading.set(true);
    this.authenticationService
      .signIn(this.loginModel())
      // Use `finalize` (NOT `tap`) to clear loading — `tap` only fires on next emissions,
      // leaving the spinner stuck if the request errors before emitting.
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          // Honor a `?redirectURL=...` query param if the guard placed one before bouncing
          // the user here; otherwise land at app root.
          const redirectURL = this.route.snapshot.queryParamMap.get('redirectURL');
          this.router.navigateByUrl(redirectURL && redirectURL.length > 0 ? redirectURL : '/');
        },
        // Errors are surfaced by the Apollo ErrorLink pipeline (toast + translation key).
        // No-op here — the form stays visible for retry.
        error: () => {},
      });
  }
}
