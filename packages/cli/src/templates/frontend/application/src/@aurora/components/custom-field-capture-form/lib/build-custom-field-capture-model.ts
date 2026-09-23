import { pickCustomFieldValue } from '../../data-table/lib/custom-field-column';
import type {
  CustomFieldCaptureDefinition,
  CustomFieldCaptureValue,
  CustomFieldValueRow,
  CustomFieldValueType,
} from './custom-field-capture-form.types';

/** The value a definition holds when nothing has been captured yet, per type. */
function emptyValueFor(type: CustomFieldValueType): CustomFieldCaptureValue {
  switch (type) {
    case 'text':
      return '';
    case 'boolean':
      return false;
    case 'multiselect':
      return [];
    case 'number':
    case 'date':
    case 'select':
      return null;
    // add-encrypted-custom-field-type, design.md D5: the API never returns the stored value, so
    // there is nothing to seed the write-only input with — always empty, in create AND edit.
    case 'encrypted':
      return '';
  }
}

/**
 * Builds the seed the HOST's `customFieldValues` record is initialized (and
 * re-seeded, see `mergeCustomFieldCaptureModel`) from: one entry per
 * definition, keyed by `definitionId`, reusing `pickCustomFieldValue` (the
 * same typed-column reader `mergeCustomFieldColumns` uses for cell
 * rendering) so both the list and the capture form pick a definition's ONE
 * populated `value*` column identically. A `definitionId` with no matching
 * row (nothing persisted yet) gets its type's empty default.
 */
export function buildCustomFieldCaptureModel(
  definitions: ReadonlyArray<CustomFieldCaptureDefinition>,
  values: ReadonlyArray<CustomFieldValueRow>,
): Record<string, CustomFieldCaptureValue> {
  const model: Record<string, CustomFieldCaptureValue> = {};

  for (const definition of definitions) {
    const row = values.find((value) => value.definitionId === definition.definitionId);
    const picked = pickCustomFieldValue(row, definition.type);
    if (picked === undefined || picked === null) {
      model[definition.definitionId] = emptyValueFor(definition.type);
      continue;
    }
    // T-163 fix 2: GraphQLFloat is a passthrough scalar over a Postgres
    // `numeric` column, so `valueNumber` arrives on the wire as a numeric
    // STRING (e.g. '33.33'), not a JS number. Seed the model with a real
    // number so `numberValueOf`'s `number | null` cast is honest and
    // `areCustomFieldCaptureValuesEqual` compares like with like.
    model[definition.definitionId] =
      definition.type === 'number' && typeof picked === 'string'
        ? Number(picked)
        : (picked as CustomFieldCaptureValue);
  }

  return model;
}
