/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ValidationMessagePipe } from '@aurora';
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
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        [formGroup]="signalForm"
        (ngSubmit)="submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('iam.bounded-context.Name') }}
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
        <hlm-field class="col-span-12 md:col-span-8">
          <label
            hlmLabel
            for="root"
          >
            {{ t('iam.bounded-context.Root') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="root"
            aria-required="true"
            hlmInput
            formControlName="root"
            maxlength="64"
          />
          <hlm-field-error>
            {{ $safeNavigationMigration(signalForm.get('root')?.errors) | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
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
            {{ $safeNavigationMigration(signalForm.get('sort')?.errors) | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-12 pt-5 md:col-span-12">
          <label
            class="flex items-center"
            hlmLabel
            for="isActive"
          >
            <hlm-switch
              class="mr-2"
              inputId="isActive"
              formControlName="isActive"
            />
            {{ t('iam.bounded-context.IsActive') }}
          </label>
        </hlm-field>
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class BoundedContextFormComponent {
  // injections
  private readonly fb = inject(FormBuilder);

  // inputs
  readonly initial = input<IamBoundedContext | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamBoundedContext>();
  readonly cancel = output<void>();
  readonly signalForm: FormGroup = this.fb.group({
    id: [null],
    name: ['', [Validators.required, Validators.maxLength(128)]],
    root: ['', [Validators.required, Validators.maxLength(64)]],
    sort: [null],
    isActive: [false],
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
    this.save.emit(this.signalForm.value as IamBoundedContext);
  }
}
