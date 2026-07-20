// #region customizations — curated custom-field entity catalog fetcher
// (remodel-custom-field-group-association, design.md D5 amendment). Reads
// the self-registering `tools/custom-field-entity` registry (filtered
// isActive: true) that backs the custom-field-group form's entityTypes
// multiple-select — NOT a reusable key-value read composable (design.md
// Non-Goals: "Building a reusable frontend key-value read composable... a
// targeted fetcher suffices" — this successor fetcher keeps that same
// targeted-read posture, just against the new aggregate). Deep leaf import of
// the OTHER module's list-config (not its barrel) mirrors
// `custom-field-catalog.fetcher.ts`'s established pattern for cross-module
// list-config imports.
import { inject, Injector, runInInjectionContext } from '@angular/core';
import { queryGet, type Option } from '@aurora';
import { type ToolsCustomFieldEntity } from '@src/src/app/aurora.types';
import { map, type Observable } from 'rxjs';
import { CUSTOM_FIELD_ENTITY_LIST_CONFIG } from '../../custom-field-entity/data-access/custom-field-entity.list-config';

/**
 * Resolves the curated custom-field entity catalog as `Option[]`, ready to
 * feed the group form's `entityTypes` `au-multiple-search-select` input
 * (design.md D4, Gap B hand-wiring). Only `isActive: true` rows are offered
 * as choices — `isActive` is operator-owned (see
 * `ToolsCustomFieldEntityRegistrarAdapter`), so a manually deactivated
 * registration stops appearing here without disappearing from the table.
 * `label` falls back to the raw `entityType` when unset, matching the
 * registry's own fallback semantics.
 */
export function fetchCustomFieldEntityCatalogOptions(): Observable<Option[]> {
  const injector = inject(Injector);

  return runInInjectionContext(injector, () =>
    queryGet<ToolsCustomFieldEntity>(
      CUSTOM_FIELD_ENTITY_LIST_CONFIG.queryGet,
      CUSTOM_FIELD_ENTITY_LIST_CONFIG.getKey,
      CUSTOM_FIELD_ENTITY_LIST_CONFIG.fields,
      { query: { where: { isActive: { eq: true } } } },
    ),
  ).pipe(
    map((entities) =>
      entities.map((entity) => ({
        value: entity.entityType,
        label: entity.label ?? entity.entityType,
      })),
    ),
  );
}
// #endregion
