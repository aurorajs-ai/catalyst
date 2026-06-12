/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 *
 * MANUALLY MAINTAINED — the following sections diverge from the generated output
 * and must be reconciled deliberately on next regeneration:
 *   - Component inputs: `initial` (OAuthApplication|null), `mode` ('new'|'edit') — required.
 *   - Component outputs: `save` (OAuthApplication), `cancel` (void).
 *   - signalForm: field `secret` uses dynamic required validator (added/removed via effect).
 *   - constructor(): two effects — (1) resets form on `initial()` change, clearing secret;
 *     (2) adds/removes Validators.required on `secret` based on `mode()`.
 *   - submit(): overridden to omit `secret` from the emitted payload in 'edit' mode when
 *     the field is blank, preventing the masked placeholder from overwriting the stored hash.
 */
import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type OAuthApplication } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-application-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
  ],
  providers: [provideTranslocoScope('o-auth')],
  template: `
    <ng-container *transloco="let t; scope: 'o-auth'">
      <!-- #region AURORA:FORM-FIELDS-START -->
      <form
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        [formGroup]="signalForm"
        (ngSubmit)="submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="code"
          >
            {{ t('o-auth.application.Code') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="code"
            aria-required="true"
            hlmInput
            formControlName="code"
            maxlength="64"
          />
          <hlm-field-error>
            {{ $safeNavigationMigration(signalForm.get('code')?.errors) | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('o-auth.application.Name') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="name"
            aria-required="true"
            hlmInput
            formControlName="name"
            maxlength="128"
          />
          <hlm-field-error>
            {{ $safeNavigationMigration(signalForm.get('name')?.errors) | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="secret"
          >
            {{ t('o-auth.application.Secret') }}
            @if (mode() === 'new') {
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            }
            @if (mode() === 'edit') {
              <span class="text-muted-foreground/70 ml-1 text-xs">
                {{ t('o-auth.application.SecretLeaveEmptyToKeep') }}
              </span>
            }
          </label>
          <input
            id="secret"
            [attr.aria-required]="mode() === 'new'"
            hlmInput
            formControlName="secret"
            maxlength="255"
          />
          <hlm-field-error>
            {{ $safeNavigationMigration(signalForm.get('secret')?.errors) | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-12 pt-5 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isMaster"
          >
            <hlm-switch
              class="mr-2"
              inputId="isMaster"
              formControlName="isMaster"
            />
            {{ t('o-auth.application.IsMaster') }}
          </label>
        </hlm-field>
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class ApplicationFormComponent {
  // injections
  private readonly fb = inject(FormBuilder);

  // inputs
  readonly initial = input<OAuthApplication | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<OAuthApplication>();
  readonly cancel = output<void>();
  readonly signalForm: FormGroup = this.fb.group({
    id: [null],
    code: ['', [Validators.required, Validators.maxLength(64)]],
    name: ['', [Validators.required, Validators.maxLength(128)]],
    // In 'new' mode: required — the secret must be provided on creation.
    // In 'edit' mode: optional — leave blank to keep the existing stored hash unchanged.
    // submit() omits the field from the emitted value when mode is 'edit' and secret is empty.
    secret: ['', [Validators.maxLength(255)]],
    isMaster: [false],
  });

  constructor() {
    effect(() => {
      const init = this.initial();
      if (init) {
        // Reset with an empty string for secret so the field is empty in edit mode
        // (the stored value is masked to undefined — we don't prefill it).
        this.signalForm.reset({ ...init, secret: '' });
      }
    });

    // Dynamically apply/remove the 'required' validator on the secret field
    // based on whether the form is in 'new' or 'edit' mode.
    effect(() => {
      const secretControl = this.signalForm.get('secret');
      if (!secretControl) return;
      if (this.mode() === 'new') {
        secretControl.addValidators(Validators.required);
      } else {
        secretControl.removeValidators(Validators.required);
      }
      secretControl.updateValueAndValidity({ emitEvent: false });
    });
  }

  submit(): void {
    if (this.signalForm.invalid) {
      this.signalForm.markAllAsTouched();
      return;
    }

    const value = this.signalForm.value as OAuthApplication;

    // In edit mode: if secret is empty or whitespace, omit it from the payload.
    // This prevents writing the masked placeholder back as the stored hash.
    // The update handler's Obj.diff will not encounter 'secret' and will leave
    // the stored bcrypt hash intact.
    if (this.mode() === 'edit' && !value.secret?.trim()) {
      const { secret: _omitted, ...valueWithoutSecret } = value as Record<string, unknown>;
      this.save.emit(valueWithoutSecret as OAuthApplication);
      return;
    }

    this.save.emit(value);
  }
}
