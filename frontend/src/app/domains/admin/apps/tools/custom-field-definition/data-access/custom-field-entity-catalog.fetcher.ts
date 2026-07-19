// #region customizations — curated custom-field entity catalog fetcher
// (remodel-custom-field-group-association, design.md D4/D5). Targeted read
// of the `tools` key-value entry that backs the custom-field-group form's
// entityTypes multiple-select — NOT a reusable key-value read composable
// (design.md Non-Goals: "Building a reusable frontend key-value read
// composable... a targeted fetcher suffices"). Imports the sibling
// `key-value/data-access` public barrel (HR-BARRELS-001) — no cycle risk,
// the `key-value` module never references `custom-field-definition`.
import { inject, Injector, runInInjectionContext } from '@angular/core';
import { queryFind, type Option } from '@aurora';
import { type ToolsKeyValue } from '@src/src/app/aurora.types';
import { map, type Observable } from 'rxjs';
import { fields, findQuery } from '../../key-value/data-access';

/**
 * Key of the curated catalog entry in the `tools` key-value store (seeded at
 * boot via `TOOLS_KEY_VALUE_SEEDER` — see `backend/src/@app/tools/tools.seed.ts`).
 * Kept in sync by hand with the backend seed: there is no shared constants
 * package between the two stacks for a single key-value key.
 */
export const CUSTOM_FIELD_ENTITY_CATALOG_KEY = 'tools.customField.entityCatalog';

/**
 * Parses the raw `ToolsKeyValue.value` text column into `Option[]`.
 *
 * The value is seeded/serialized as `JSON.stringify({value,label}[])` (design.md
 * D5 — ARRAY type). Never throws: malformed JSON, a non-array payload, or an
 * entry missing a string `value`/`label` all degrade to being dropped/empty
 * rather than breaking the form's options input.
 */
export function parseEntityCatalogOptions(rawValue: unknown): Option[] {
  if (typeof rawValue !== 'string' || rawValue.length === 0) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawValue);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  return parsed.filter((entry): entry is Option => {
    return (
      !!entry &&
      typeof entry === 'object' &&
      typeof (entry as Option).value === 'string' &&
      typeof (entry as Option).label === 'string'
    );
  });
}

/**
 * Resolves the curated custom-field entity catalog as `Option[]`, ready to
 * feed the group form's `entityTypes` `au-multiple-search-select` input
 * (design.md D4, Gap B hand-wiring). Resolves to `[]` — never throws — when
 * the key is missing or inactive (`ToolsFindKeyValue` returns `null`).
 */
export function fetchCustomFieldEntityCatalogOptions(): Observable<Option[]> {
  const injector = inject(Injector);

  return runInInjectionContext(injector, () =>
    queryFind<ToolsKeyValue>(findQuery, 'object', fields, {
      query: { where: { key: { eq: CUSTOM_FIELD_ENTITY_CATALOG_KEY } } },
    }),
  ).pipe(map((keyValue) => parseEntityCatalogOptions(keyValue?.value ?? null)));
}
// #endregion
