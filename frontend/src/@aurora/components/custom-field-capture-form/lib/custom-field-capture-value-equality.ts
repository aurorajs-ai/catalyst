import type { CustomFieldCaptureValue } from './custom-field-capture-form.types';

/**
 * Value equality for ONE captured field, across every `CustomFieldCaptureValue` shape a
 * `customFieldValues` record entry can hold (`string | number | boolean | ReadonlyArray<string> |
 * null`). A native `[formField]`-bound multiselect control writes a NEW array reference on every
 * re-pick (even when the picked ids end up unchanged), so array comparison must be by CONTENT, not
 * identity — `a === b` alone would report a change on a no-op multiselect re-pick.
 *
 * Used by `buildCustomFieldSubmission` to compare the edited value against its seed per key,
 * without two full `JSON.stringify` calls.
 */
export function areCustomFieldCaptureValuesEqual(
  a: CustomFieldCaptureValue,
  b: CustomFieldCaptureValue,
): boolean {
  if (Array.isArray(a) || Array.isArray(b)) {
    const arrA = Array.isArray(a) ? a : [];
    const arrB = Array.isArray(b) ? b : [];
    if (arrA.length !== arrB.length) return false;
    return arrA.every((value, index) => value === arrB[index]);
  }
  return a === b;
}
