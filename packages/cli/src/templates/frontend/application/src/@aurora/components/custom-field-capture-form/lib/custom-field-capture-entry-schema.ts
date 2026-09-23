import type { Signal } from '@angular/core';
import { PathKind, validate, type SchemaFn } from '@angular/forms/signals';
import type {
  CustomFieldCaptureDefinition,
  CustomFieldCaptureValue,
} from './custom-field-capture-form.types';
import { isCustomFieldValueMissing, isOptionMember } from './validate-custom-field-capture-value';

/**
 * The `applyEach` schema (design D1/D6) the host applies ONCE to every entry
 * of its `customFieldValues` record — no `definitionId` is ever enumerated,
 * which is why the host can read `input.required()` catalog signals and
 * build the form before those inputs are bound (see the component's own
 * JSDoc for the NG8118 rationale).
 *
 * Both rules read the definition through `ctx.key()` — the Signal Forms
 * entry's own key in its parent record — from a SIGNAL of the catalog, not a
 * value captured when the schema was built. A catalog that arrives late or
 * changes (a definition turning required) therefore re-evaluates the SAME
 * rule without rebuilding the form (AC#2).
 *
 * `required` is a custom `validate()`, not the built-in `required()`:
 * measured against `@angular/forms` 22.1.5, the built-in treats `false` as
 * empty and does not treat `[]`/whitespace as empty, which would wrongly
 * flag a required boolean left at `false`, or pass a required empty
 * multiselect. `isCustomFieldValueMissing`/`isOptionMember` are the same
 * pure predicates the pre-migration component validated with.
 */
export function customFieldCaptureEntrySchema(
  definitionsById: Signal<ReadonlyMap<string, CustomFieldCaptureDefinition>>,
): SchemaFn<CustomFieldCaptureValue, PathKind.Child> {
  return (path) => {
    validate(path, (ctx) => {
      const definition = definitionsById().get(ctx.key());
      if (definition?.required && isCustomFieldValueMissing(ctx.value())) {
        return { kind: 'required' };
      }
      return null;
    });

    validate(path, (ctx) => {
      const definition = definitionsById().get(ctx.key());
      if (!definition || (definition.type !== 'select' && definition.type !== 'multiselect')) {
        return null;
      }
      const allowedOptionIds = new Set((definition.options ?? []).map((option) => option.id));
      return isOptionMember(ctx.value(), allowedOptionIds) ? null : { kind: 'customFieldOption' };
    });
  };
}
