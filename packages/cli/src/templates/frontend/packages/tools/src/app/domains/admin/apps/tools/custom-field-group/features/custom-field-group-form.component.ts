/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { disabled, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { MultipleSearchSelect, Option, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type ToolsCustomFieldGroup } from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';

@Component({
  selector: 'au-custom-field-group-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    MultipleSearchSelect,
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
          <label hlmFieldLabel>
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
          <label hlmFieldLabel>
            {{ t('tools.custom-field-group.Label') }}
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
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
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
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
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
        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <!-- No 'for' on the label: hlm-switch registers the BrnLabelable that BrnLabel
               reads for [attr.for], and the label also wraps the switch so BrnSwitch finds
               it via closest(label). A static 'for' would WIN over that binding and could
               then disagree with the id the switch really renders. -->
          <!-- has-data-checked:bg-transparent cancels the tint that HlmFieldLabel paints
               when a checkable control inside it is on. Spartan means that as a card
               affordance; a switch row does not want it. Neutralized here instead of in
               the vendored directive, so a Spartan update cannot silently bring it back. -->
          <label
            class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
            hlmFieldLabel
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isTab"
              inputId="isTab"
            />
            {{ t('tools.custom-field-group.IsTab') }}
          </label>
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.custom-field-group.HeaderClasses') }}
          </label>
          <input
            id="headerClasses"
            [formField]="signalForm.headerClasses"
            hlmInput
          />
          @for (error of signalForm.headerClasses().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.custom-field-group.EntityTypes') }}
          </label>
          <au-multiple-search-select
            [inputId]="'entityTypes'"
            [formField]="signalForm.entityTypes"
            [options]="entityTypes()"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.entityTypes().errors(); track error.kind) {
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
  // D3: true while editing a translation whose language is not the base one —
  // disables every field in getNotI18nProperties (only the isI18n fields stay editable).
  readonly disableNotI18nFields = input<boolean>(false);
  // Embedded stores the full per-locale map on the row and the backend
  // ignores Content-Language for embedded writes — this form edits ONE
  // locale slice (defaulting to the base language) and the shell merges it
  // back into the map client-side on submit.
  readonly editLang = input<string>(environment.lang.base);

  // outputs
  readonly save = output<ToolsCustomFieldGroup>();
  readonly cancel = output<void>();
  readonly entityTypes = input<Option[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    code: string;
    label: string;
    sort: number | null;
    icon: string;
    isTab: boolean;
    headerClasses: string;
    entityTypes: string[];
  }>(() => {
    const init = this.initial();
    const labelMap = (init?.labelI18n ?? {}) as Record<string, string>;
    return {
      id: init?.id ?? null,
      code: init?.code ?? '',
      label: labelMap[this.editLang()] ?? labelMap[environment.lang.base] ?? '',
      sort: init?.sort ?? null,
      icon: init?.icon ?? '',
      isTab: init?.isTab ?? false,
      headerClasses: init?.headerClasses ?? '',
      entityTypes: (init?.entityTypes ?? []).flatMap((v) => (v != null ? [v] : [])),
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    maxLength(path.label, 128);
    maxLength(path.icon, 2046);
    maxLength(path.headerClasses, 510);
    disabled(path.id, { when: () => this.disableNotI18nFields() });
    disabled(path.code, { when: () => this.disableNotI18nFields() });
    disabled(path.sort, { when: () => this.disableNotI18nFields() });
    disabled(path.icon, { when: () => this.disableNotI18nFields() });
    disabled(path.isTab, { when: () => this.disableNotI18nFields() });
    disabled(path.headerClasses, { when: () => this.disableNotI18nFields() });
    disabled(path.entityTypes, { when: () => this.disableNotI18nFields() });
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
      this.save.emit({ ...rest, labelI18n } as unknown as ToolsCustomFieldGroup);
    });
  }
}
