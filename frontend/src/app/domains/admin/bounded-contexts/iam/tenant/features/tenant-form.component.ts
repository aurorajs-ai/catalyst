/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { Component, effect, input, output, signal } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { SearchSelect, SignalValidationMessagePipe, ToOptionsPipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type IamTenant } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-tenant-form',
  imports: [
    FormField,
    TranslocoDirective,
    SignalValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <!-- #region AURORA:FORM-FIELDS-START -->
      <form class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="parentId"
          >
            {{ t('iam.tenant.ParentId') }}
          </label>
          <au-search-select
            [inputId]="'parentId'"
            [formField]="signalForm.parentId"
            [options]="parentOptions() | toOptions: '{name}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.parentId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('iam.tenant.Name') }}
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
            [formField]="signalForm.name"
            hlmInput
          />
          @for (error of signalForm.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="code"
          >
            {{ t('iam.tenant.Code') }}
          </label>
          <input
            id="code"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-12">
          <label
            class="flex items-center"
            hlmLabel
            for="isActive"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('iam.tenant.IsActive') }}
          </label>
        </hlm-field>
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class TenantFormComponent {
  // inputs
  readonly initial = input<IamTenant | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamTenant>();
  readonly cancel = output<void>();
  readonly parentOptions = input<IamTenant[]>([]);

  // form
  protected readonly model = signal<{
    id: string | null;
    parentId: string | null;
    name: string;
    code: string;
    logo: string | null;
    isActive: boolean;
  }>({
    id: null,
    parentId: null,
    name: '',
    code: '',
    logo: null,
    isActive: false,
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
    maxLength(path.code, 64);
  });

  constructor() {
    // Edit mode: project the denormalized read shape into the form model. M2M
    // relations (`init.<plural>: T[]`) become the normalized `<singular>Ids:
    // string[]`; every other field maps straight across, coalescing null to the
    // control default. Signal Forms binds the controls — no manual change
    // detection bridge is needed.
    effect(() => {
      const init = this.initial();
      if (!init) return;
      this.model.set({
        id: init.id ?? null,
        parentId: init.parentId ?? null,
        name: init.name ?? '',
        code: init.code ?? '',
        logo: init.logo ?? null,
        isActive: init.isActive ?? false,
      });
    });
  }

  submit(): void {
    // Signal Forms `submit()` marks every field touched (revealing errors) and
    // runs the action only when the form is valid.
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as IamTenant);
    });
  }
}
