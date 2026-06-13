/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { SignalValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type IamTag } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-tag-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    TranslocoDirective,
    SignalValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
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
            {{ t('iam.tag.Name') }}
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
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class TagFormComponent {
  // inputs
  readonly initial = input<IamTag | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamTag>();
  readonly cancel = output<void>();
  // Signal Forms (Angular 22): a signal model + form() schema. Spartan controls
  // bind via [formField]; the schema declares only the rules, and messages
  // resolve from each error's kind via SignalValidationMessagePipe (transloco).
  protected readonly model = signal<{
    id: string | null;
    name: string;
  }>({
    id: null,
    name: '',
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 64);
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
      });
    });
  }

  submit(): void {
    // Signal Forms `submit()` marks every field touched (revealing errors) and
    // runs the action only when the form is valid.
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as IamTag);
    });
  }
}
