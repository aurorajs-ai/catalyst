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
  }
}

/**
 * Builds the editable model this component's Signal Forms `form()` is seeded
 * with: one entry per definition, keyed by `definitionId`, reusing
 * `pickCustomFieldValue` (the same typed-column reader `mergeCustomFieldColumns`
 * uses for cell rendering) so both the list and the capture form pick a
 * definition's ONE populated `value*` column identically. A `definitionId`
 * with no matching row (nothing persisted yet) gets its type's empty default.
 */
export function buildCustomFieldCaptureModel(
  definitions: ReadonlyArray<CustomFieldCaptureDefinition>,
  values: ReadonlyArray<CustomFieldValueRow>,
): Record<string, CustomFieldCaptureValue> {
  const model: Record<string, CustomFieldCaptureValue> = {};

  for (const definition of definitions) {
    const row = values.find((value) => value.definitionId === definition.definitionId);
    const picked = pickCustomFieldValue(row, definition.type);
    model[definition.definitionId] =
      picked === undefined || picked === null
        ? emptyValueFor(definition.type)
        : (picked as CustomFieldCaptureValue);
  }

  return model;
}
