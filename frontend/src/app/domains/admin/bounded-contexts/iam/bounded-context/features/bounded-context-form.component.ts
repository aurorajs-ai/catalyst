/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { pickModel, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type IamBoundedContext } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-bounded-context-form',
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
        class="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2"
        [formGroup]="signalForm"
        (ngSubmit)="submit()"
      >
        <hlm-field class="col-span-2">
          <label
            hlmLabel
            for="name"
          >
            {{ t('iam.bounded-context.Name') }}
          </label>
          <input
            id="name"
            hlmInput
            formControlName="name"
            maxlength="128"
          />
          <hlm-field-error>
            {{ signalForm.get('name')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-1">
          <label
            hlmLabel
            for="root"
          >
            {{ t('iam.bounded-context.Root') }}
          </label>
          <input
            id="root"
            hlmInput
            formControlName="root"
            maxlength="64"
          />
          <hlm-field-error>
            {{ signalForm.get('root')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-2">
          <label
            hlmLabel
            for="sort"
          >
            {{ t('iam.bounded-context.Sort') }}
          </label>
          <input
            id="sort"
            type="number"
            step="1"
            hlmInput
            formControlName="sort"
          />
          <hlm-field-error>
            {{ signalForm.get('sort')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-1 pt-5">
          <hlm-switch
            id="isActive"
            formControlName="isActive"
          >
            {{ t('iam.bounded-context.IsActive') }}
          </hlm-switch>
        </hlm-field>
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class BoundedContextFormComponent {
  // injections
  private readonly fb = inject(FormBuilder);

  // inputs — explicit, not derived. `mode` is required so shells that forget
  // it become a compile error (prevents clone-from-existing footguns).
  readonly initial = input<IamBoundedContext | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamBoundedContext>();
  readonly cancel = output<void>();

  // forms — hydrated from `initial()` when present, falls back to property defaults
  readonly signalModel = pickModel(this.initial() ?? {}, {
    id: '',
    name: '',
    root: '',
    sort: null,
    isActive: false,
  });

  readonly signalForm = this.fb.group({
    id: [this.signalModel.id],
    name: [this.signalModel.name, [Validators.required, Validators.maxLength(128)]],
    root: [this.signalModel.root, [Validators.required, Validators.maxLength(64)]],
    sort: [this.signalModel.sort],
    isActive: [this.signalModel.isActive],
  });

  /**
   * Public submit — shells call this from their own Save button.
   * Validates the form, emits `save` when valid, otherwise marks controls touched
   * so field-level validation messages appear.
   */
  submit(): void {
    if (this.signalForm.invalid) {
      this.signalForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.signalForm.value as IamBoundedContext);
  }
}
