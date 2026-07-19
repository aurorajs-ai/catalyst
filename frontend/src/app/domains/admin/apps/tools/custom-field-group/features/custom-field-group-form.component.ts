/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type ToolsCustomFieldGroup } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-custom-field-group-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
  ],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="custom-field-group-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="code"
          >
            {{ t('tools.custom-field-group.Code') }}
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
            for="searchText"
          >
            {{ t('tools.custom-field-group.SearchText') }}
          </label>
          <textarea
            id="searchText"
            [formField]="signalForm.searchText"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.searchText().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="sort"
          >
            {{ t('tools.custom-field-group.Sort') }}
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
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-8">
          <label
            hlmLabel
            for="icon"
          >
            {{ t('tools.custom-field-group.Icon') }}
          </label>
          <input
            id="icon"
            [formField]="signalForm.icon"
            hlmInput
          />
          @for (error of signalForm.icon().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class CustomFieldGroupFormComponent {
  // inputs
  readonly initial = input<ToolsCustomFieldGroup | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<ToolsCustomFieldGroup>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    code: string;
    labelI18N: string | null;
    searchText: string;
    translatedLocales: string[];
    sort: number | null;
    icon: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      code: init?.code ?? '',
      labelI18N: init?.labelI18N ?? null,
      searchText: init?.searchText ?? '',
      translatedLocales: init?.translatedLocales ?? [],
      sort: init?.sort ?? null,
      icon: init?.icon ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    maxLength(path.icon, 64);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ToolsCustomFieldGroup);
    });
  }
}
