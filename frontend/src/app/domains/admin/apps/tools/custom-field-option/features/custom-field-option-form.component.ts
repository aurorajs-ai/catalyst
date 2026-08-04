/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { disabled, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type ToolsCustomFieldOption } from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';

@Component({
  selector: 'au-custom-field-option-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="custom-field-option-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="code"
          >
            {{ t('tools.custom-field-option.Code') }}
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
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="label"
          >
            {{ t('tools.custom-field-option.Label') }}
          </label>
          <input
            id="label"
            [formField]="signalForm.label"
            hlmInput
          />
          @for (error of signalForm.label().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class CustomFieldOptionFormComponent {
  // inputs
  readonly initial = input<ToolsCustomFieldOption | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // D3: true while editing a translation whose language is not the base one —
  // disables every field in getNotI18nProperties (only the isI18n fields stay editable).
  readonly disableNotI18nFields = input<boolean>(false);
  // Embedded stores the full per-locale map on the row and the backend
  // ignores Content-Language for embedded writes — this form edits ONE
  // locale slice (defaulting to the base language) and the shell merges it
  // back into the map client-side on submit.
  readonly editLang = input<string>(environment.lang.base);

  // outputs
  readonly save = output<ToolsCustomFieldOption>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    definitionId: string | null;
    code: string;
    label: string;
  }>(() => {
    const init = this.initial();
    const labelMap = (init?.labelI18n ?? {}) as Record<string, string>;
    return {
      id: init?.id ?? null,
      definitionId: init?.definitionId ?? null,
      code: init?.code ?? '',
      label: labelMap[this.editLang()] ?? labelMap[environment.lang.base] ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    maxLength(path.label, 128);
    disabled(path.id, { when: () => this.disableNotI18nFields() });
    disabled(path.definitionId, { when: () => this.disableNotI18nFields() });
    disabled(path.code, { when: () => this.disableNotI18nFields() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { label, ...rest } = this.model();
      const labelI18n = { ...((this.initial()?.labelI18n ?? {}) as Record<string, string>) };
      if (label.trim()) {
        labelI18n[this.editLang()] = label;
      } else {
        delete labelI18n[this.editLang()];
      }
      this.save.emit({ ...rest, labelI18n } as unknown as ToolsCustomFieldOption);
    });
  }
}
