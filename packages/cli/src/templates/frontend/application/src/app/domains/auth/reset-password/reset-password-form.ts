import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, minLength, required, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLoader } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { finalize } from 'rxjs';

/** The reset endpoint refuses a bad token with `{ translation: <i18n key> }` in the error body. */
const refusalTranslation = (err: unknown): string | null => {
  if (!(err instanceof HttpErrorResponse)) return null;
  const translation = (err.error as { translation?: unknown } | null)?.translation;
  return typeof translation === 'string' ? translation : null;
};

@Component({
  selector: 'app-reset-password-form',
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
  providers: [provideIcons({ lucideLoader }), provideTranslocoScope('auth', 'iam')],
  template: `
    <form
      *transloco="let t; scope: 'auth'"
      (submit)="resetPassword($event)"
    >
      <hlm-field-group>
        <div class="flex flex-col items-center gap-1 text-center">
          <h1 class="text-2xl font-bold">{{ t('auth.resetPassword.Headline') }}</h1>
          <p class="text-muted-foreground text-sm text-balance">
            {{ t('auth.resetPassword.Subheadline') }}
          </p>
        </div>
        <hlm-field>
          <label hlmFieldLabel>
            {{ t('auth.resetPassword.PasswordLabel') }}
          </label>
          <input
            id="password"
            type="password"
            [formField]="resetForm.password"
            hlmInput
            autocomplete="new-password"
          />
          @if (resetForm.password().touched() && resetForm.password().invalid()) {
            <hlm-field-error>
              {{ resetForm.password().errors()[0].message | transloco }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field>
          <label hlmFieldLabel>
            {{ t('auth.resetPassword.ConfirmPasswordLabel') }}
          </label>
          <input
            id="confirm-password"
            type="password"
            [formField]="resetForm.confirmPassword"
            hlmInput
            autocomplete="new-password"
          />
          @if (resetForm.confirmPassword().touched() && resetForm.confirmPassword().invalid()) {
            <hlm-field-error>
              {{ resetForm.confirmPassword().errors()[0].message | transloco }}
            </hlm-field-error>
          } @else if (resetError()) {
            <hlm-field-error forceShow>
              {{ resetError() | transloco }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field>
          <button
            type="submit"
            [attr.aria-busy]="loading() ? 'true' : null"
            [disabled]="resetForm().invalid() || loading()"
            hlmBtn
          >
            @if (loading()) {
              <ng-icon
                name="lucideLoader"
                aria-hidden="true"
                class="animate-spin text-base"
              />
              {{ t('auth.resetPassword.SubmitButtonLoading') }}
            } @else {
              {{ t('auth.resetPassword.SubmitButton') }}
            }
          </button>
          <p
            class="text-center"
            hlmFieldDescription
          >
            <a routerLink="/auth/sign-in">{{ t('auth.resetPassword.BackToSignIn') }}</a>
          </p>
        </hlm-field>
      </hlm-field-group>
    </form>
  `,
})
export class ResetPasswordForm {
  private readonly authenticationService = inject(AuthenticationService);
  private readonly router = inject(Router);
  private readonly token = inject(ActivatedRoute).snapshot.paramMap.get('token') ?? '';

  /** `confirmPassword` only guards against typos; it is never sent. */
  readonly resetModel = signal({ password: '', confirmPassword: '' });

  readonly loading = signal(false);
  readonly resetError = signal<string | null>(null);

  // Validation messages are translation keys; the template pipes them through `| transloco`.
  readonly resetForm = form(this.resetModel, (f) => {
    required(f.password, { message: 'auth.resetPassword.errors.PasswordRequired' });
    minLength(f.password, 8, { message: 'auth.resetPassword.errors.PasswordTooShort' });
    validate(f.confirmPassword, ({ value, valueOf }) =>
      value() === valueOf(f.password)
        ? undefined
        : { kind: 'mismatch', message: 'auth.resetPassword.errors.PasswordMismatch' },
    );
  });

  resetPassword(event: Event) {
    event.preventDefault();
    if (!this.resetForm().valid() || this.loading()) return;

    this.resetError.set(null);
    this.loading.set(true);
    this.authenticationService
      .resetPassword(this.resetModel().password, this.token)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => void this.router.navigate(['/auth/sign-in']),
        error: (err: unknown) =>
          this.resetError.set(refusalTranslation(err) ?? 'SomethingWentWrong'),
      });
  }
}
