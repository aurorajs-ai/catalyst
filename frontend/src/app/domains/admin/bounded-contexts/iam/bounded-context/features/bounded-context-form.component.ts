/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import { Component, effect, input, output, signal } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { SignalValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type IamBoundedContext } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-bounded-context-form',
  imports: [
    FormField,
    TranslocoDirective,
    SignalValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
  ],
  providers: [provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <form class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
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
            [formField]="signalForm.name"
            hlmInput
          />
          @for (error of signalForm.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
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
            [formField]="signalForm.root"
            hlmInput
          />
          @for (error of signalForm.root().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | signalValidationMessage }}
            </hlm-field-error>
          }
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
            [formField]="signalForm.sort"
            step="1"
            hlmInput
          />
          @for (error of signalForm.sort().errors(); track error.kind) {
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
            {{ t('iam.bounded-context.IsActive') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class BoundedContextFormComponent {
  // inputs
  readonly initial = input<IamBoundedContext | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamBoundedContext>();
  readonly cancel = output<void>();

  // form
  protected readonly model = signal<{
    id: string | null;
    name: string;
    root: string;
    sort: number | null;
    isActive: boolean;
  }>({
    id: null,
    name: '',
    root: '',
    sort: null,
    isActive: false,
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
    required(path.root);
    maxLength(path.root, 64);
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
        root: init.root ?? '',
        sort: init.sort ?? null,
        isActive: init.isActive ?? false,
      });
    });
  }

  submit(): void {
    // Signal Forms `submit()` marks every field touched (revealing errors) and
    // runs the action only when the form is valid.
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as IamBoundedContext);
    });
  }
}
