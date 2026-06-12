/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type IamRole } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-role-form',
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
  providers: [provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <!-- #region AURORA:FORM-FIELDS-START -->
      <form
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        [formGroup]="signalForm"
        (ngSubmit)="submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('iam.role.Name') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="code"
          >
            {{ t('iam.role.Code') }}
          </label>
          <input
            id="code"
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
            for="defaultRedirection"
          >
            {{ t('iam.role.DefaultRedirection') }}
          </label>
          <input
            id="defaultRedirection"
            hlmInput
            formControlName="defaultRedirection"
            maxlength="2046"
          />
          <hlm-field-error>
            {{
              $safeNavigationMigration(signalForm.get('defaultRedirection')?.errors)
                | validationMessage
            }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-12 pt-5 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="hasHiddenVerticalNavigation"
          >
            <hlm-switch
              class="mr-2"
              inputId="hasHiddenVerticalNavigation"
              formControlName="hasHiddenVerticalNavigation"
            />
            {{ t('iam.role.HasHiddenVerticalNavigation') }}
          </label>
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
            {{ t('iam.role.IsMaster') }}
          </label>
        </hlm-field>
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class RoleFormComponent {
  // injections
  private readonly fb = inject(FormBuilder);

  // inputs
  readonly initial = input<IamRole | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamRole>();
  readonly cancel = output<void>();
  readonly signalForm: FormGroup = this.fb.group({
    id: [null],
    name: ['', [Validators.required, Validators.maxLength(128)]],
    code: ['', [Validators.maxLength(64)]],
    defaultRedirection: ['', [Validators.maxLength(2046)]],
    hasHiddenVerticalNavigation: [false],
    isMaster: [false],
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
    this.save.emit(this.signalForm.value as IamRole);
  }
}
