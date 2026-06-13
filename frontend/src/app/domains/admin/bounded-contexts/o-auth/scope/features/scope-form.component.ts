/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/scope.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, effect, input, output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { maxLength, required } from '@angular/forms/signals';
import { SignalFormControl } from '@angular/forms/signals/compat';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type OAuthScope } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-scope-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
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
            {{ t('o-auth.scope.Code') }}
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
            {{ t('o-auth.scope.Name') }}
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
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class ScopeFormComponent {
  // inputs
  readonly initial = input<OAuthScope | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<OAuthScope>();
  readonly cancel = output<void>();

  // Signal Forms via the compat bridge: every field is a `SignalFormControl`
  // (an `AbstractControl`) validated by `@angular/forms/signals` rules, held in
  // a plain `FormGroup` so the Spartan CVA controls keep binding through
  // `formControlName` with no template change.
  readonly signalForm: FormGroup = new FormGroup({
    id: new SignalFormControl<string | null>(null),
    code: new SignalFormControl('', (path) => {
      required(path);
      maxLength(path, 64);
    }),
    name: new SignalFormControl('', (path) => {
      required(path);
      maxLength(path, 128);
    }),
    roleIds: new SignalFormControl<string[]>([]),
  });

  constructor() {
    effect(() => {
      const init = this.initial();
      if (init) this.signalForm.reset(init);
    });
  }

  submit(): void {
    if (this.signalForm.invalid) {
      this.signalForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.signalForm.value as OAuthScope);
  }
}
