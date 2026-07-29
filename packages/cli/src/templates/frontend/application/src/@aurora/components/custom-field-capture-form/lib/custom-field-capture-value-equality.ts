import type { CustomFieldCaptureValue } from './custom-field-capture-form.types';

/**
 * Value equality for ONE captured field, across every `CustomFieldCaptureValue` shape this
 * component's model can hold (`string | number | boolean | ReadonlyArray<string> | null`).
 * `setValue`/`onTextInput`/`onNumberInput` always write a NEW array reference for a multiselect
 * pick (even when the picked ids end up unchanged), so array comparison must be by CONTENT, not
 * identity — `a === b` alone would report "dirty" on a no-op multiselect re-pick.
 *
 * Extracted so `dirty()` (fix for code-review finding #10) can compare per-key without two full
 * `JSON.stringify` calls on every keystroke.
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
