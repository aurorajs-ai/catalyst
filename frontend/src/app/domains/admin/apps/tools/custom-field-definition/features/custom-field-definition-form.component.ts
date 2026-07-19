/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type ToolsCustomFieldDefinition } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-custom-field-definition-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSwitchImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="custom-field-definition-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="key"
          >
            {{ t('tools.custom-field-definition.Key') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="key"
            aria-required="true"
            [formField]="signalForm.key"
            hlmInput
          />
          @for (error of signalForm.key().errors(); track error.kind) {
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
            {{ t('tools.custom-field-definition.SearchText') }}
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
            for="type"
          >
            {{ t('tools.custom-field-definition.Type') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.type">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="type"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('tools.custom-field-definition.Type.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="TEXT">
                {{ t('tools.custom-field-definition.Type.TEXT') }}
              </hlm-select-item>
              <hlm-select-item value="NUMBER">
                {{ t('tools.custom-field-definition.Type.NUMBER') }}
              </hlm-select-item>
              <hlm-select-item value="DATE">
                {{ t('tools.custom-field-definition.Type.DATE') }}
              </hlm-select-item>
              <hlm-select-item value="BOOLEAN">
                {{ t('tools.custom-field-definition.Type.BOOLEAN') }}
              </hlm-select-item>
              <hlm-select-item value="SELECT">
                {{ t('tools.custom-field-definition.Type.SELECT') }}
              </hlm-select-item>
              <hlm-select-item value="MULTISELECT">
                {{ t('tools.custom-field-definition.Type.MULTISELECT') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="scale"
          >
            {{ t('tools.custom-field-definition.Scale') }}
          </label>
          <input
            id="scale"
            type="number"
            [formField]="signalForm.scale"
            step="1"
            hlmInput
          />
          @for (error of signalForm.scale().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="required"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.required"
              inputId="required"
            />
            {{ t('tools.custom-field-definition.Required') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="searchable"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.searchable"
              inputId="searchable"
            />
            {{ t('tools.custom-field-definition.Searchable') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-9">
          <label
            class="flex items-center"
            hlmLabel
            for="filterable"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.filterable"
              inputId="filterable"
            />
            {{ t('tools.custom-field-definition.Filterable') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class CustomFieldDefinitionFormComponent {
  // inputs
  readonly initial = input<ToolsCustomFieldDefinition | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<ToolsCustomFieldDefinition>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    key: string;
    groupId: string | null;
    labelI18N: string | null;
    searchText: string;
    translatedLocales: string[];
    type: string | null;
    scale: number | null;
    required: boolean;
    searchable: boolean;
    filterable: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      key: init?.key ?? '',
      groupId: init?.groupId ?? null,
      labelI18N: init?.labelI18N ?? null,
      searchText: init?.searchText ?? '',
      translatedLocales: init?.translatedLocales ?? [],
      type: init?.type ?? null,
      scale: init?.scale ?? null,
      required: init?.required ?? false,
      searchable: init?.searchable ?? false,
      filterable: init?.filterable ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.key);
    maxLength(path.key, 64);
    required(path.type);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ToolsCustomFieldDefinition);
    });
  }
}
