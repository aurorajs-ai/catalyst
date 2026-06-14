/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { Component, effect, input, output, signal } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { SearchSelect, SignalValidationMessagePipe, ToOptionsPipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type IamBoundedContext, type IamPermission } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-permission-form',
  imports: [
    FormField,
    TranslocoDirective,
    SignalValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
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
            for="name"
          >
            {{ t('iam.permission.Name') }}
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
            for="boundedContextId"
          >
            {{ t('iam.permission.BoundedContextId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-search-select
            aria-required="true"
            [inputId]="'boundedContextId'"
            [formField]="signalForm.boundedContextId"
            [options]="boundedContextOptions() | toOptions: '{name}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.boundedContextId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class PermissionFormComponent {
  // inputs
  readonly initial = input<IamPermission | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamPermission>();
  readonly cancel = output<void>();
  readonly boundedContextOptions = input<IamBoundedContext[]>([]);

  // form
  protected readonly model = signal<{
    id: string | null;
    name: string;
    boundedContextId: string | null;
  }>({
    id: null,
    name: '',
    boundedContextId: null,
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
    required(path.boundedContextId);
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
        name: init.name ?? '',
        boundedContextId: init.boundedContextId ?? null,
      });
    });
  }

  submit(): void {
    // Signal Forms `submit()` marks every field touched (revealing errors) and
    // runs the action only when the form is valid.
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as IamPermission);
    });
  }
}
