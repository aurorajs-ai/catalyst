import type {
  CustomFieldCaptureDefinition,
  CustomFieldCaptureValue,
  CustomFieldValueSubmission,
} from './custom-field-capture-form.types';
import { areCustomFieldCaptureValuesEqual } from './custom-field-capture-value-equality';
import { isCustomFieldValueMissing } from './validate-custom-field-capture-value';

/**
 * Reduces the HOST's edited `customFieldValues` record to the
 * `{definitionId, value}[]` shape a submission mutation expects. The rules
 * are pinned by the case table in `build-custom-field-submission.fixtures.ts`:
 * a value sent as `null` deletes its row in the backend, so sending too much
 * or too little loses data.
 *
 * A value is emitted when it either (a) DIFFERS from `seed` — the user
 * touched it — or (b) belongs to a REQUIRED definition and is present. Rule
 * (a) drops untouched optional defaults on both create and edit. Rule (b) is
 * what keeps a REQUIRED boolean deliberately left at `false` in the payload:
 * the backend enforces `required` by presence in the submission. A blank or
 * whitespace-only string is sent as `null` — an empty string is a valid TEXT
 * primitive the backend would persist as-is, only `null` tells the generated
 * value service to DELETE the row.
 *
 * NOT derived from Signal Forms `dirty()`/`touched()` (design D3): a wrong
 * `null` deletes a persisted row (BR-TOOLS-CUSTOM-FIELD-006), so this stays
 * a content diff against `seed`, exactly as before the migration.
 */
export function buildCustomFieldSubmission(
  definitions: ReadonlyArray<CustomFieldCaptureDefinition>,
  value: Readonly<Record<string, CustomFieldCaptureValue>>,
  seed: Readonly<Record<string, CustomFieldCaptureValue>>,
): ReadonlyArray<CustomFieldValueSubmission> {
  const requiredIds = new Set(
    definitions
      .filter((definition) => definition.required)
      .map((definition) => definition.definitionId),
  );

  return Object.entries(value)
    .filter(
      ([definitionId, entryValue]) =>
        !areCustomFieldCaptureValuesEqual(entryValue ?? null, seed[definitionId] ?? null) ||
        (requiredIds.has(definitionId) && !isCustomFieldValueMissing(entryValue)),
    )
    .map(([definitionId, entryValue]) => ({
      definitionId,
      value: typeof entryValue === 'string' && entryValue.trim() === '' ? null : entryValue,
    }));
}
