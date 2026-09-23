import type { CustomFieldCaptureValue } from './custom-field-capture-form.types';

/**
 * Merges the HOST's `customFieldValues` model when the catalog arrives late
 * or changes (design D4), keeping values the user already typed for
 * definitions that survive and seeding a NEW definition from `seed` — the
 * value built from the entity's persisted values for the CURRENT catalog,
 * not the type's empty default. Seeding a late key from the empty default
 * while `seed` holds a persisted value would make the next submission see a
 * difference and send `null`, deleting the persisted row (AC#5).
 *
 * The result's keys are exactly `seed`'s keys: a key already present in
 * `previous` keeps its value, a new key takes its seed value, and a key
 * that no longer exists in `seed` (the definition vanished from the
 * catalog) is dropped — it is simply never iterated.
 */
export function mergeCustomFieldCaptureModel(
  previous: Readonly<Record<string, CustomFieldCaptureValue>>,
  seed: Readonly<Record<string, CustomFieldCaptureValue>>,
): Record<string, CustomFieldCaptureValue> {
  const merged: Record<string, CustomFieldCaptureValue> = {};

  for (const definitionId of Object.keys(seed)) {
    merged[definitionId] = definitionId in previous ? previous[definitionId] : seed[definitionId];
  }

  return merged;
}
