/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type HubApp } from '@src/src/app/aurora.types';

// HubApp excludes update — mode is always 'new', form supports create only.
@Component({
  selector: 'au-app-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  providers: [provideTranslocoScope('hub')],
  template: `
    <ng-container *transloco="let t; scope: 'hub'">
      <!-- #region AURORA:FORM-FIELDS-START -->
      <form
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        [formGroup]="signalForm"
        (ngSubmit)="submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmLabel for="code">
            {{ t('hub.app.Code') }}
            <span aria-hidden="true" class="text-muted-foreground/70 align-top text-xs">*</span>
          </label>
          <input id="code" aria-required="true" hlmInput formControlName="code" maxlength="64" />
          <hlm-field-error>
            {{ signalForm.get('code')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmLabel for="name">
            {{ t('hub.app.Name') }}
            <span aria-hidden="true" class="text-muted-foreground/70 align-top text-xs">*</span>
          </label>
          <input id="name" aria-required="true" hlmInput formControlName="name" maxlength="128" />
          <hlm-field-error>
            {{ signalForm.get('name')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12">
          <label hlmLabel for="url">
            {{ t('hub.app.Url') }}
            <span aria-hidden="true" class="text-muted-foreground/70 align-top text-xs">*</span>
          </label>
          <input id="url" aria-required="true" hlmInput formControlName="url" maxlength="2046" />
          <hlm-field-error>
            {{ signalForm.get('url')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12">
          <label hlmLabel for="description">{{ t('hub.app.Description') }}</label>
          <input id="description" hlmInput formControlName="description" />
          <hlm-field-error>
            {{ signalForm.get('description')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmLabel for="icon">{{ t('hub.app.Icon') }}</label>
          <input id="icon" hlmInput formControlName="icon" maxlength="2046"
            [placeholder]="t('hub.app.IconPlaceholder')" />
          <hlm-field-error>
            {{ signalForm.get('icon')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmLabel for="color">{{ t('hub.app.Color') }}</label>
          <input id="color" hlmInput formControlName="color" maxlength="8"
            placeholder="#3B82F6" />
          <hlm-field-error>
            {{ signalForm.get('color')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmLabel for="sort">{{ t('hub.app.Sort') }}</label>
          <input id="sort" hlmInput type="number" formControlName="sort" />
          <hlm-field-error>
            {{ signalForm.get('sort')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class AppFormComponent {
  // injections
  private readonly fb = inject(FormBuilder);

  // inputs
  readonly initial = input<HubApp | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<HubApp>();
  readonly cancel = output<void>();

  readonly signalForm: FormGroup = this.fb.group({
    id: [null],
    code: ['', [Validators.required, Validators.maxLength(64)]],
    name: ['', [Validators.required, Validators.maxLength(128)]],
    url: ['', [Validators.required, Validators.maxLength(2046)]],
    description: [null],
    icon: [null],
    color: [null],
    sort: [null],
    isActive: [true],
  });

  constructor() {
    effect(() => {
      const init = this.initial();
      if (!init) return;
      this.signalForm.reset(init);
    });
  }

  submit(): void {
    if (this.signalForm.invalid) {
      this.signalForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.signalForm.value as HubApp);
  }
}
