import { Component, computed, input, linkedSignal } from '@angular/core';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import {
  provideValidationMessages,
  ValidationMessagePipe,
  type FormValidationError,
} from '../../pipes/validation-message.pipe';
import { DatePicker } from '../date-picker';
import { MultipleSearchSelect } from '../multiple-search-select';
import { SearchSelect } from '../search-select';
import type { Option } from '../types';
import { buildCustomFieldCaptureModel } from './lib/build-custom-field-capture-model';
import type {
  CustomFieldCaptureDefinition,
  CustomFieldCaptureGroup,
  CustomFieldCaptureValue,
  CustomFieldValueRow,
  CustomFieldValueSubmission,
} from './lib/custom-field-capture-form.types';
import { areCustomFieldCaptureValuesEqual } from './lib/custom-field-capture-value-equality';
import {
  isCustomFieldValueMissing,
  isOptionMember,
} from './lib/validate-custom-field-capture-value';

/** Half-width-ish grid class per value type — mirrors the type→proportion intuition of
 * `catalyst-form-composer-auditor` (boolean/date are short, text/select need more room),
 * simplified for a runtime-length list (the audited grid-tier math targets a STATIC,
 * compile-time-known field count). */
const FIELD_COL_SPAN_CLASS: Record<CustomFieldCaptureDefinition['type'], string> = {
  boolean: 'col-span-12 pt-9 md:col-span-4',
  date: 'col-span-12 md:col-span-4',
  number: 'col-span-12 md:col-span-4',
  select: 'col-span-12 md:col-span-6',
  multiselect: 'col-span-12 md:col-span-6',
  text: 'col-span-12 md:col-span-12',
};

/**
 * Presentational, entity-agnostic form section that captures values for a
 * set of `custom_field_definition`s, grouped by `custom_field_group`. Renders
 * one section per group (in the given array order — sorting by
 * `group.sort` is the HOST's responsibility, not this component's) and picks
 * a control per `type`: text→input, number→input[type=number],
 * date→`<au-date-picker>`, boolean→`<hlm-switch>`, select→`<au-search-select>`,
 * multiselect→`<au-multiple-search-select>`.
 *
 * Does NOT orchestrate persistence — the host gates its own "Save" action on
 * BOTH its own form's validity AND this section's `valid()`
 * (`hostForm.valid() && customFields.valid()`), matching the backend's
 * required and type rules: a required custom field left empty, or an
 * invalid option, blocks saving the host entity, exactly as a required
 * static field would. The host builds its mutation payload from
 * `submissionValues()` (shape matches a `<Bc>CustomFieldValueSubmissionInput[]`:
 * `{definitionId, value}`). Client-side validation (required/option-membership)
 * is a UX convenience; the backend is the actual source of truth for these rules.
 * `scale` is deliberately NOT one of them (fix for code-review finding #6):
 * the backend ROUNDS a `number` value to `scale` via `toFixed(scale)` before
 * persisting and never rejects it, so blocking the save here would be
 * STRICTER than the backend itself — the doc used to say "mirrors backend"
 * while actually rejecting where the backend silently rounds.
 *
 * **Why plain signals, not `@angular/forms/signals`.** `au-tag-form` and
 * `au-custom-field-definition-form` use Signal Forms' `form()` because their
 * field SET is fixed at compile time. This component's field set is only
 * known at RUNTIME (`groups()` — a required input populated after
 * construction). `form()`'s schema function compiles EAGERLY the instant
 * `form()` is called; it cannot safely depend on a not-yet-bound required
 * input (Angular applies bound inputs AFTER a component's constructor/field
 * initializers run, for every component, always — not a test-only quirk).
 * Wrapping `form()` in a lazy `computed()` does not work either: `form()`
 * schedules an internal `effect()`, and Angular forbids creating an `effect()`
 * from inside a `computed()`'s tracking context (NG0602). Plain signals plus
 * this module's own pure validators (`isCustomFieldValueMissing`/
 * `isOptionMember`) sidestep both constraints and are a better
 * fit for a genuinely dynamic field set.
 *
 * @example
 * <au-custom-field-capture-form
 *   #customFields
 *   [groups]="customFieldGroups()"
 *   [values]="tag()?.customFieldValues ?? []"
 * />
 * <button
 *   [disabled]="!hostForm.valid() || !customFields.valid()"
 *   (click)="save(customFields.submissionValues())"
 * >
 *   {{ t('Save') }}
 * </button>
 */
@Component({
  selector: 'au-custom-field-capture-form',
  imports: [
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    DatePicker,
    SearchSelect,
    MultipleSearchSelect,
  ],
  providers: [
    // Scoped to this component's injector subtree — merges with
    // `DEFAULT_VALIDATION_RULES` (required/min/max/... stay resolvable) so a
    // host anywhere in the app gets a translated message for the one custom
    // `kind` this component's own validators introduce, with no setup of
    // its own. No `customFieldScale` entry — scale is NOT a blocking
    // validation (fix for code-review finding #6, see `errorsByDefinitionId`).
    provideValidationMessages({
      customFieldOption: { key: 'Validations.CustomFieldOption' },
    }),
  ],
  host: { class: 'block' },
  template: `
    <div class="flex flex-col gap-6">
      @for (group of groups(); track group.groupId) {
        <section class="flex flex-col gap-4">
          <h3 class="border-b pb-2 text-sm font-semibold">{{ group.label }}</h3>
          <div class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
            @for (definition of group.definitions; track definition.definitionId) {
              <hlm-field [class]="fieldColSpanClass(definition.type)">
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
                      [value]="textValueOf(definition.definitionId)"
                      hlmInput
                      (input)="onTextInput(definition.definitionId, $event)"
                    />
                  }
                  @case ('number') {
                    <input
                      type="number"
                      [attr.aria-required]="definition.required"
                      [id]="definition.definitionId"
                      [value]="numberValueOf(definition.definitionId)"
                      hlmInput
                      (input)="onNumberInput(definition.definitionId, $event)"
                    />
                  }
                  @case ('date') {
                    <au-date-picker
                      [inputId]="definition.definitionId"
                      [value]="dateValueOf(definition.definitionId)"
                      (valueChange)="setValue(definition.definitionId, $event)"
                    />
                  }
                  @case ('boolean') {
                    <hlm-switch
                      [inputId]="definition.definitionId"
                      [checked]="booleanValueOf(definition.definitionId)"
                      (checkedChange)="setValue(definition.definitionId, $event)"
                    />
                  }
                  @case ('select') {
                    <au-search-select
                      [inputId]="definition.definitionId"
                      [options]="optionsOf(definition)"
                      [value]="selectValueOf(definition.definitionId)"
                      (valueChange)="setValue(definition.definitionId, $event)"
                    />
                  }
                  @case ('multiselect') {
                    <au-multiple-search-select
                      [inputId]="definition.definitionId"
                      [options]="optionsOf(definition)"
                      [value]="multiselectValueOf(definition.definitionId)"
                      (valueChange)="setValue(definition.definitionId, $event)"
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
  readonly values = input<ReadonlyArray<CustomFieldValueRow>>([]);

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

  /** The seed model derived from `groups()`/`values()`, computed ONCE per input change (fix for
   * finding #8: `model` and `initialModel` used to each call `buildCustomFieldCaptureModel`
   * independently — a double seed on every input change). Both the editable `model` and the
   * pristine `initialModel` derive from this single memoized computation. */
  private readonly seededModel = computed<Record<string, CustomFieldCaptureValue>>(() =>
    buildCustomFieldCaptureModel(this.definitions(), this.values()),
  );

  /** The edited model, keyed by `definitionId` — the single source of truth this
   * component reads from and writes to. Seeded from `seededModel` and re-seeded whenever
   * `groups()`/`values()` change identity. Editing writes a NEW object, so `initialModel`
   * (which reads the same memoized `seededModel`) is never mutated by an edit. */
  protected readonly model = linkedSignal<Record<string, CustomFieldCaptureValue>>(() =>
    this.seededModel(),
  );

  /** The pristine snapshot `model` was seeded from — the SAME memoized `seededModel`, so it only
   * changes if `groups()`/`values()` themselves change (the stability contract), never as
   * a side effect of editing. Used to derive `dirty()` and to filter `submissionValues()`. */
  private readonly initialModel = this.seededModel;

  /** Whether the edited model differs from the pristine snapshot. A host combining this
   * section with its own entity form (e.g. gating a single "Save" button) typically wants
   * `(hostFormDirty || customFields.dirty())` to decide whether there is anything to save, AND
   * `(hostForm.valid() && customFields.valid())` to decide whether saving it is allowed — `dirty()`
   * answers only the first question. Gating Save on this section's validity is deliberate
   * (`complete-custom-fields-capability`, task 3.4): a required custom field left empty, or an
   * invalid option, blocks saving the host entity, matching the backend's required and type
   * rules.
   *
   * Compares per-key instead of two full `JSON.stringify` calls (fix for code-review finding
   * #10) — cheap for this component's realistic definition counts (tens, not thousands) and
   * avoids re-serializing the whole model on every keystroke. */
  readonly dirty = computed<boolean>(() => {
    const model = this.model();
    const initial = this.initialModel();
    const keys = Object.keys(model);
    if (keys.length !== Object.keys(initial).length) return true;
    return keys.some(
      (key) => !areCustomFieldCaptureValuesEqual(model[key] ?? null, initial[key] ?? null),
    );
  });

  private readonly errorsByDefinitionId = computed<ReadonlyMap<string, FormValidationError[]>>(
    () => {
      const model = this.model();
      const errors = new Map<string, FormValidationError[]>();

      for (const definition of this.definitions()) {
        const value = model[definition.definitionId] ?? null;
        const fieldErrors: FormValidationError[] = [];

        if (definition.required && isCustomFieldValueMissing(value)) {
          fieldErrors.push({ kind: 'required' });
        }

        if (definition.type === 'select' || definition.type === 'multiselect') {
          const allowedOptionIds = new Set((definition.options ?? []).map((option) => option.id));
          if (!isOptionMember(value, allowedOptionIds)) {
            fieldErrors.push({ kind: 'customFieldOption' });
          }
        }

        errors.set(definition.definitionId, fieldErrors);
      }

      return errors;
    },
  );

  /** Whether every captured value passes client-side validation. Gate the host's "Save" on this. */
  readonly valid = computed<boolean>(() =>
    Array.from(this.errorsByDefinitionId().values()).every((errors) => errors.length === 0),
  );

  /** The edited model, reduced to the `{definitionId, value}[]` shape a submission mutation expects.
   *
   * A value is emitted when it either (a) DIFFERS from the pristine seed — the user touched it — or
   * (b) belongs to a REQUIRED definition and is present. Rule (a) drops untouched optional defaults
   * on both create (fresh `''`/`null`/`[]`/`false`) and edit (unchanged stored value), avoiding the
   * churn + junk-row class (finding #4) — crucially, an untouched OPTIONAL boolean's empty default
   * `false`, which `isCustomFieldValueMissing` does not treat as missing, is no longer emitted as a
   * spurious `valueBoolean=false` row. Rule (b) is what keeps a REQUIRED boolean deliberately left at
   * `false` in the payload: the backend enforces `required` by presence in the submission, so an
   * answered-but-seed-equal required field (e.g. "I do NOT consent") must still be sent or the backend
   * rejects it as missing. A field cleared from a previously-set value differs from the seed → emitted
   * (rule a), letting the backend clear it. Host gates the submit while any required field is invalid. */
  readonly submissionValues = computed<ReadonlyArray<CustomFieldValueSubmission>>(() => {
    const model = this.model();
    const initial = this.initialModel();
    const requiredIds = new Set(
      this.definitions()
        .filter((definition) => definition.required)
        .map((definition) => definition.definitionId),
    );
    return Object.entries(model)
      .filter(
        ([definitionId, value]) =>
          !areCustomFieldCaptureValuesEqual(value ?? null, initial[definitionId] ?? null) ||
          (requiredIds.has(definitionId) && !isCustomFieldValueMissing(value)),
      )
      .map(([definitionId, value]) => ({
        definitionId,
        // T-163 fix 4: an emptied TEXT (or otherwise blank string) value must
        // send `null`, not ''. An empty string is itself a valid TEXT
        // primitive the backend would happily persist — only `null` tells
        // the generated value service to DELETE the row (spec
        // `custom-field-value-frontend`, "Clearing a value sends null").
        // Date, select, multiselect and boolean never hold a blank string —
        // clearing them already produces `null`/`[]`/`false` upstream.
        value: typeof value === 'string' && value.trim() === '' ? null : value,
      }));
  });

  // ─── template helpers ──────────────────────────────────────────────────

  protected fieldColSpanClass(type: CustomFieldCaptureDefinition['type']): string {
    return FIELD_COL_SPAN_CLASS[type];
  }

  protected optionsOf(definition: CustomFieldCaptureDefinition): Option[] {
    return this.optionsByDefinitionId().get(definition.definitionId) ?? [];
  }

  protected errorsOf(definitionId: string): ReadonlyArray<FormValidationError> {
    return this.errorsByDefinitionId().get(definitionId) ?? [];
  }

  protected setValue(definitionId: string, value: CustomFieldCaptureValue): void {
    this.model.update((current) => ({ ...current, [definitionId]: value }));
  }

  protected onTextInput(definitionId: string, event: Event): void {
    this.setValue(definitionId, (event.target as HTMLInputElement).value);
  }

  protected onNumberInput(definitionId: string, event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.setValue(definitionId, raw === '' ? null : Number(raw));
  }

  // Typed readers — one per control type, since the model's value type is a
  // union across ALL definitions (`CustomFieldCaptureValue`) but each control
  // binds a narrowed, concrete type. The cast is scoped locally; the matching
  // `@case` in the template guarantees it holds at runtime.
  protected textValueOf(definitionId: string): string {
    return (this.model()[definitionId] as string | undefined) ?? '';
  }

  protected numberValueOf(definitionId: string): number | null {
    return (this.model()[definitionId] as number | null | undefined) ?? null;
  }

  protected dateValueOf(definitionId: string): string | null {
    return (this.model()[definitionId] as string | null | undefined) ?? null;
  }

  protected booleanValueOf(definitionId: string): boolean {
    return (this.model()[definitionId] as boolean | undefined) ?? false;
  }

  protected selectValueOf(definitionId: string): string | null {
    return (this.model()[definitionId] as string | null | undefined) ?? null;
  }

  protected multiselectValueOf(definitionId: string): string[] {
    return (this.model()[definitionId] as string[] | undefined) ?? [];
  }
}
