/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type IamBoundedContext, type IamPermission } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-permission-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    BrnSelectImports,
    HlmSelectImports,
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
            {{ t('iam.permission.Name') }}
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
            for="boundedContextId"
          >
            {{ t('iam.permission.BoundedContextId') }}
          </label>
          <hlm-select
            [itemToString]="boundedContextItemToString"
            formControlName="boundedContextId"
          >
            <hlm-select-trigger id="boundedContextId">
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of boundedContextOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          <hlm-field-error>
            {{ signalForm.get('boundedContextId')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class PermissionFormComponent {
  // injections
  private readonly fb = inject(FormBuilder);

  // inputs — explicit, not derived. `mode` is required so shells that forget
  // it become a compile error (prevents clone-from-existing footguns).
  readonly initial = input<IamPermission | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamPermission>();
  readonly cancel = output<void>();

  // relational inputs — populated by the shell from the route resolver. Form
  // remains dumb regarding data fetching; it only consumes signals.
  readonly boundedContextOptions = input<IamBoundedContext[]>([]);

  // <hlm-select> trigger labels — converts the FormControl value (FK id, or
  // string[] for multi) to the human-readable name pulled from the options
  // signal. Stable arrow reference per instance keeps OnPush happy.
  protected readonly boundedContextItemToString = (id: string | null): string =>
    id ? (this.boundedContextOptions().find((o) => o.id === id)?.name ?? '') : '';

  readonly signalForm = this.fb.group({
    id: [''],
    name: ['', [Validators.required, Validators.maxLength(128)]],
    boundedContextId: [
      '',
      [Validators.required, Validators.minLength(36), Validators.maxLength(36)],
    ],
  });

  constructor() {
    // Re-hydrate the form on every `initial()` change (covers dialog reuse).
    // `reset(value)` applies the aggregate; `reset()` (when value is undefined)
    // restores the schema defaults declared above.
    effect(() => this.signalForm.reset(this.initial() ?? undefined));
  }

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
    this.save.emit(this.signalForm.value as IamPermission);
  }
}
