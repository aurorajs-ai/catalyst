import { Component, computed, input } from '@angular/core';
import { FormField, type FieldTree, type ValidationError } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import {
  provideValidationMessages,
  ValidationMessagePipe,
} from '../../pipes/validation-message.pipe';
import { DatePicker } from '../date-picker';
import { MultipleSearchSelect } from '../multiple-search-select';
import { AuroraPasswordInput } from '../password-input';
import { SearchSelect } from '../search-select';
import type { Option } from '../types';
import type {
  CustomFieldCaptureDefinition,
  CustomFieldCaptureGroup,
  CustomFieldCaptureValue,
} from './lib/custom-field-capture-form.types';
import {
  customFieldFieldClasses,
  customFieldGroupHeaderClasses,
} from './lib/custom-field-capture-layout';

/**
 * Presentational, entity-agnostic form section that renders controls and
 * per-field errors for a set of `custom_field_definition`s, grouped by
 * `custom_field_group`. It owns NO validity, dirty state or submission of
 * its own: `fields` is the `FieldTree` of the HOST's own `customFieldValues`
 * record — built by the host's Signal Forms `form()`, with an `applyEach`
 * schema applied to it (`customFieldCaptureEntrySchema`, in `lib/`). Every
 * control binds `[formField]` straight into that record, so the HOST form is
 * the ONLY source of validity and dirty state: a required custom field left
 * empty makes the host form invalid, exactly like a required static field
 * would.
 *
 * Renders one section per group (in the given array order — ordering by
 * `group.sort`/`definition.sort` is the HOST's responsibility, through
 * `orderCustomFieldGroups` in `lib/custom-field-capture-layout.ts`, not this
 * component's) and picks a control per `type`: text→input, number→input[type=number],
 * date→`<au-date-picker>`, boolean→`<hlm-switch>`, select→`<au-search-select>`,
 * multiselect→`<au-multiple-search-select>`, encrypted→`<aurora-password-input>`
 * (add-encrypted-custom-field-type, design.md D5 — write-only, never seeded, no
 * generate button; reuses the string reader `textFieldOf`, so no new cast is
 * written). The record's entry type is the
 * `CustomFieldCaptureValue` union, so each `@case` narrows the field to its
 * concrete control type with a local, scoped cast — the matching `@case`
 * guarantees the cast holds at runtime.
 *
 * **Why this waited for Signal Forms.** The blocker was never that `form()`
 * cannot depend on a not-yet-bound input. It is NG8118: reading an
 * `input.required()` while fields are initialized fails at compile time, and
 * a schema that enumerated the definition ids (one `required(path.<id>)` per
 * definition) would need exactly that. `applyEach` over the record avoids
 * it — the host applies ONE schema to every entry, so no key is ever
 * enumerated and no input is read when the form is built. Declaring a field
 * for a key that does not exist yet does NOT fail.
 *
 * The backend is the actual source of truth for required/option-membership
 * rules; client-side validation is a UX convenience. `scale` is deliberately
 * NOT one of them: the backend ROUNDS a `number` value to `scale` before
 * persisting and never rejects it, so blocking the save here would be
 * STRICTER than the backend itself.
 *
 * @example
 * <au-custom-field-capture-form
 *   [fields]="signalForm.customFieldValues"
 *   [groups]="customFieldGroups()"
 * />
 * <button [disabled]="signalForm().invalid() || !signalForm().dirty()">
 *   {{ t('Save') }}
 * </button>
 */
@Component({
  selector: 'au-custom-field-capture-form',
  imports: [
    FormField,
    TranslocoPipe,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    AuroraPasswordInput,
    DatePicker,
    SearchSelect,
    MultipleSearchSelect,
  ],
  providers: [
    // Scoped to this component's injector subtree — merges with
    // `DEFAULT_VALIDATION_RULES` (required/min/max/... stay resolvable) so a
    // host anywhere in the app gets a translated message for the one custom
    // `kind` this component's own error rendering needs, with no setup of
    // its own. No `customFieldScale` entry — scale is NOT a blocking
    // validation (see class doc).
    provideValidationMessages({
      customFieldOption: { key: 'Validations.CustomFieldOption' },
    }),
  ],
  host: { class: 'block' },
  template: `
    <div class="flex flex-col gap-6">
      @for (group of groups(); track group.groupId) {
        <section class="flex flex-col gap-4">
          @if (showGroupHeader()) {
            <h3 [class]="groupHeaderClasses(group)">
              @if (group.icon) {
                <img
                  alt=""
                  class="mr-2 inline-block size-4 align-text-bottom"
                  [src]="group.icon"
                />
              }
              {{ group.label }}
            </h3>
          }
          <div class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
            @for (definition of group.definitions; track definition.definitionId) {
              <hlm-field [class]="fieldColSpanClass(definition)">
                <label hlmFieldLabel>
                  {{ definition.label }}
                  @if (definition.required) {
                    <span
                      aria-hidden="true"
                      class="text-muted-foreground/70 align-top text-xs"
                    >
                      *
                    </span>
                  }
                </label>
                @switch (definition.type) {
                  @case ('text') {
                    <input
                      [attr.aria-required]="definition.required"
                      [id]="definition.definitionId"
                      [formField]="textFieldOf(definition.definitionId)"
                      hlmInput
                    />
                  }
                  @case ('number') {
                    <input
                      type="number"
                      [attr.aria-required]="definition.required"
                      [id]="definition.definitionId"
                      [formField]="numberFieldOf(definition.definitionId)"
                      hlmInput
                    />
                  }
                  @case ('date') {
                    <au-date-picker
                      [inputId]="definition.definitionId"
                      [formField]="dateFieldOf(definition.definitionId)"
                    />
                  }
                  @case ('boolean') {
                    <hlm-switch
                      [inputId]="definition.definitionId"
                      [formField]="booleanFieldOf(definition.definitionId)"
                    />
                  }
                  @case ('select') {
                    <au-search-select
                      [inputId]="definition.definitionId"
                      [options]="optionsOf(definition)"
                      [formField]="selectFieldOf(definition.definitionId)"
                    />
                  }
                  @case ('multiselect') {
                    <au-multiple-search-select
                      [inputId]="definition.definitionId"
                      [options]="optionsOf(definition)"
                      [formField]="multiselectFieldOf(definition.definitionId)"
                    />
                  }
                  @case ('encrypted') {
                    <aurora-password-input
                      [inputId]="definition.definitionId"
                      [ariaRequired]="definition.required"
                      [formField]="textFieldOf(definition.definitionId)"
                      [showGenerate]="false"
                      [showPasswordLabel]="'ShowPassword' | transloco"
                      [hidePasswordLabel]="'HidePassword' | transloco"
                    />
                  }
                }
                @for (error of errorsOf(definition.definitionId); track error.kind) {
                  <hlm-field-error [validator]="error.kind">
                    {{ error | validationMessage }}
                  </hlm-field-error>
                }
              </hlm-field>
            }
          </div>
        </section>
      }
    </div>
  `,
})
export class CustomFieldCaptureForm {
  // inputs
  readonly groups = input.required<ReadonlyArray<CustomFieldCaptureGroup>>();
  /** The `FieldTree` of the HOST's own `customFieldValues` record (design D1). */
  readonly fields = input.required<FieldTree<Record<string, CustomFieldCaptureValue>>>();
  /** Whether a group's section renders its `<h3>` header. Default `true`; a group-tab panel
   * passes `false` — its card title already shows the label, and this also keeps
   * `headerClasses` applying only to groups drawn as sections (design D7). */
  readonly showGroupHeader = input<boolean>(true);

  // internal
  protected readonly definitions = computed<ReadonlyArray<CustomFieldCaptureDefinition>>(() =>
    this.groups().flatMap((group) => group.definitions),
  );
  private readonly optionsByDefinitionId = computed<ReadonlyMap<string, Option[]>>(
    () =>
      new Map(
        this.definitions().map((definition) => [
          definition.definitionId,
          (definition.options ?? []).map((option) => ({ value: option.id, label: option.label })),
        ]),
      ),
  );

  // ─── template helpers ──────────────────────────────────────────────────

  protected fieldColSpanClass(definition: CustomFieldCaptureDefinition): string {
    return customFieldFieldClasses(definition);
  }

  protected groupHeaderClasses(group: CustomFieldCaptureGroup): string {
    return customFieldGroupHeaderClasses(group);
  }

  protected optionsOf(definition: CustomFieldCaptureDefinition): Option[] {
    return this.optionsByDefinitionId().get(definition.definitionId) ?? [];
  }

  protected errorsOf(definitionId: string): ReadonlyArray<ValidationError.WithFieldTree> {
    return this.fields()[definitionId]().errors();
  }

  // Typed readers — one per control type, since the record's value type is a
  // union across ALL definitions (`CustomFieldCaptureValue`) but each control
  // binds a `FieldTree` of its own narrowed, concrete type (design D6). The
  // cast is scoped locally; the matching `@case` in the template guarantees
  // it holds at runtime.
  protected textFieldOf(definitionId: string): FieldTree<string> {
    return this.fields()[definitionId] as unknown as FieldTree<string>;
  }

  protected numberFieldOf(definitionId: string): FieldTree<number | null> {
    return this.fields()[definitionId] as unknown as FieldTree<number | null>;
  }

  protected dateFieldOf(definitionId: string): FieldTree<string | null> {
    return this.fields()[definitionId] as unknown as FieldTree<string | null>;
  }

  protected booleanFieldOf(definitionId: string): FieldTree<boolean> {
    return this.fields()[definitionId] as unknown as FieldTree<boolean>;
  }

  protected selectFieldOf(definitionId: string): FieldTree<string | null> {
    return this.fields()[definitionId] as unknown as FieldTree<string | null>;
  }

  protected multiselectFieldOf(definitionId: string): FieldTree<string[]> {
    return this.fields()[definitionId] as unknown as FieldTree<string[]>;
  }
}
