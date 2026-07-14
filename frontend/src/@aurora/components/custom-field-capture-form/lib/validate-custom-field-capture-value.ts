import type { CustomFieldCaptureValue } from './custom-field-capture-form.types';

/**
 * Whether a captured value counts as "not filled in" for `required`
 * purposes. `false` and `0` are real answers (a boolean toggle left off, a
 * number field explicitly set to zero) — only `null`/`undefined`, an empty
 * (or whitespace-only) string, and an empty array count as missing.
 */
export function isCustomFieldValueMissing(value: CustomFieldCaptureValue): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/**
 * Whether a `select`/`multiselect` value only references option ids present
 * in the definition's catalog. `null`/empty is NOT a membership violation —
 * that is `isCustomFieldValueMissing`'s concern (kept orthogonal so a
 * required+empty field reports exactly one error, not two).
 */
export function isOptionMember(
  value: CustomFieldCaptureValue,
  allowedOptionIds: ReadonlySet<string>,
): boolean {
  if (value === null || value === undefined) return true;
  if (Array.isArray(value)) return value.every((optionId) => allowedOptionIds.has(optionId));
  if (typeof value === 'string') return allowedOptionIds.has(value);
  return true;
}
