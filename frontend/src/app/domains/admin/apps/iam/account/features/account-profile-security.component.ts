import { Component, input, output, signal } from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  minLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { AuroraPasswordInput, HlmPasswordStrength, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import {
  failedPasswordRules,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULES,
  passwordsMatch,
} from '../data-access/account-profile.derive';
import { AccountProfileTwoFactor } from './account-profile-two-factor.component';

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/**
 * "Security" section of the profile dialog: the current password, the new one with its strength
 * indicator, and its repetition, plus the two-factor block. The password form is presentational: it
 * validates the rules (the server only checks the current password) and emits `changePassword`;
 * the dialog sends it and ends the session. The two-factor block runs its own operations, none of
 * which ends the session.
 */
@Component({
  selector: 'iam-account-profile-security',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    AuroraPasswordInput,
    HlmPasswordStrength,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    AccountProfileTwoFactor,
  ],
  providers: [provideTranslocoScope('iam')],
  template: `
    <div
      *transloco="let t; scope: 'iam'"
      class="space-y-6"
    >
      <div>
        <h4 class="text-base font-medium">{{ t('iam.profile.Security') }}</h4>
        <p class="text-muted-foreground text-sm">{{ t('iam.profile.SecurityDescription') }}</p>
      </div>

      <form
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submitForm()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>{{ t('iam.profile.CurrentPassword') }}</label>
          <aurora-password-input
            [inputId]="'profile-current-password'"
            [formField]="signalForm.currentPassword"
            [showGenerate]="false"
            [autocomplete]="'current-password'"
            [showPasswordLabel]="t('ShowPassword')"
            [hidePasswordLabel]="t('HidePassword')"
          />
          @for (error of signalForm.currentPassword().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <div class="col-span-12 hidden md:col-span-6 md:block"></div>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>{{ t('iam.profile.NewPassword') }}</label>
          <aurora-password-input
            [inputId]="'profile-new-password'"
            [formField]="signalForm.newPassword"
            [showPasswordLabel]="t('ShowPassword')"
            [hidePasswordLabel]="t('HidePassword')"
            [generatePasswordLabel]="t('GeneratePassword')"
            (generated)="onGeneratePassword($event)"
          />
          @for (error of signalForm.newPassword().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <div class="col-span-12 md:col-span-6">
          <au-hlm-password-strength
            [password]="model().newPassword"
            [rules]="passwordRules"
          />
        </div>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>{{ t('iam.profile.RepeatNewPassword') }}</label>
          <input
            id="profile-repeat-password"
            type="password"
            [formField]="signalForm.repeatPassword"
            hlmInput
            autocomplete="new-password"
          />
          @for (error of signalForm.repeatPassword().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <div class="col-span-12 flex justify-end">
          <button
            data-testid="change-password"
            type="submit"
            [disabled]="saving()"
            hlmBtn
          >
            {{ t('iam.profile.ChangePassword') }}
          </button>
        </div>
      </form>

      <iam-account-profile-two-factor />
    </div>
  `,
})
export class AccountProfileSecuritySection {
  // inputs
  readonly saving = input(false);

  // outputs
  readonly changePassword = output<ChangePasswordRequest>();

  // constants
  protected readonly passwordRules = PASSWORD_RULES;

  // forms
  protected readonly model = signal({ currentPassword: '', newPassword: '', repeatPassword: '' });
  readonly signalForm = form(this.model, (path) => {
    required(path.currentPassword);

    required(path.newPassword);
    minLength(path.newPassword, PASSWORD_MIN_LENGTH);
    maxLength(path.newPassword, PASSWORD_MAX_LENGTH);
    validate(path.newPassword, () => {
      const failed = failedPasswordRules(this.model().newPassword);
      return failed.length > 0 ? [{ kind: 'passwordRule', failed }] : [];
    });

    required(path.repeatPassword);
    validate(path.repeatPassword, () =>
      passwordsMatch(this.model().newPassword, this.model().repeatPassword)
        ? []
        : [{ kind: 'matchOther' }],
    );
  });

  protected onGeneratePassword(generated: string): void {
    // The password input already wrote `generated` into `newPassword`; mirror it into the
    // repetition so the user does not have to retype a generated string.
    this.model.update((m) => ({ ...m, repeatPassword: generated }));
  }

  protected submitForm(): void {
    submit(this.signalForm, async () => {
      const { currentPassword, newPassword } = this.model();
      this.changePassword.emit({ currentPassword, newPassword });
    });
  }
}
