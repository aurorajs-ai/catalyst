import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { AuthenticationService } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLoader } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-forgot-password-form',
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
  providers: [provideIcons({ lucideLoader }), provideTranslocoScope('auth')],
  template: `
    <ng-container *transloco="let t; scope: 'auth'">
      @if (submitted()) {
        <hlm-field-group>
          <div
            role="status"
            class="flex flex-col items-center gap-1 text-center"
          >
            <h1 class="text-2xl font-bold">{{ t('auth.forgotPassword.ConfirmationHeadline') }}</h1>
            <p class="text-muted-foreground text-sm text-balance">
              {{ t('auth.forgotPassword.ConfirmationMessage') }}
            </p>
          </div>
          <a
            hlmBtn
            variant="outline"
            routerLink="/auth/sign-in"
          >
            {{ t('auth.forgotPassword.BackToSignIn') }}
          </a>
        </hlm-field-group>
      } @else {
        <form (submit)="requestLink($event)">
          <hlm-field-group>
            <div class="flex flex-col items-center gap-1 text-center">
              <h1 class="text-2xl font-bold">{{ t('auth.forgotPassword.Headline') }}</h1>
              <p class="text-muted-foreground text-sm text-balance">
                {{ t('auth.forgotPassword.Subheadline') }}
              </p>
            </div>
            <hlm-field>
              <label hlmFieldLabel>
                {{ t('auth.forgotPassword.EmailLabel') }}
              </label>
              <input
                id="email"
                type="email"
                [formField]="forgotForm.email"
                [placeholder]="t('auth.forgotPassword.EmailPlaceholder')"
                hlmInput
                autocomplete="email"
              />
              @if (forgotForm.email().touched() && forgotForm.email().invalid()) {
                <hlm-field-error>
                  {{ forgotForm.email().errors()[0].message | transloco }}
                </hlm-field-error>
              } @else if (requestError()) {
                <hlm-field-error forceShow>
                  {{ requestError() | transloco }}
                </hlm-field-error>
              }
            </hlm-field>
            <hlm-field>
              <button
                type="submit"
                [attr.aria-busy]="loading() ? 'true' : null"
                [disabled]="forgotForm().invalid() || loading()"
                hlmBtn
              >
                @if (loading()) {
                  <ng-icon
                    name="lucideLoader"
                    aria-hidden="true"
                    class="animate-spin text-base"
                  />
                  {{ t('auth.forgotPassword.SubmitButtonLoading') }}
                } @else {
                  {{ t('auth.forgotPassword.SubmitButton') }}
                }
              </button>
              <p
                class="text-center"
                hlmFieldDescription
              >
                <a routerLink="/auth/sign-in">{{ t('auth.forgotPassword.BackToSignIn') }}</a>
              </p>
            </hlm-field>
          </hlm-field-group>
        </form>
      }
    </ng-container>
  `,
})
export class ForgotPasswordForm {
  private readonly authenticationService = inject(AuthenticationService);

  readonly forgotModel = signal({ email: '' });

  readonly loading = signal(false);
  /** Set by any successful answer: the endpoint never says whether the email has an account. */
  readonly submitted = signal(false);
  readonly requestError = signal<string | null>(null);

  // Validation messages are translation keys; the template pipes them through `| transloco`.
  readonly forgotForm = form(this.forgotModel, (f) => {
    required(f.email, { message: 'auth.forgotPassword.errors.EmailRequired' });
    email(f.email, { message: 'auth.forgotPassword.errors.EmailInvalid' });
  });

  requestLink(event: Event) {
    event.preventDefault();
    if (!this.forgotForm().valid() || this.loading()) return;

    this.requestError.set(null);
    this.loading.set(true);
    this.authenticationService
      .forgotPassword(this.forgotModel().email)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.submitted.set(true),
        error: () => this.requestError.set('SomethingWentWrong'),
      });
  }
}
