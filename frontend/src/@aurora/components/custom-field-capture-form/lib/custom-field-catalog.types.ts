// Deep leaf import (NOT the `data-table` barrel) — same barrel-cycle hazard documented in
// `custom-field-capture-form.types.ts` (this component's barrel is re-exported from the `@aurora`
// root barrel, so going through `data-table`'s own index here would close a cycle).
import type { CustomFieldValueType } from '../../data-table/types';
import type { CustomFieldCaptureOption } from './custom-field-capture-form.types';

/**
 * One `custom_field_definition` as the catalog port exposes it — the superset the generated
 * form/form-embed (`CustomFieldCaptureDefinition`'s fields) and the generated list
 * (`key`/`searchable`/`filterable`, consumed by `mergeCustomFieldColumns`/
 * `resolveCustomFieldFilter`) both read from ONE fetch. Reuses `CustomFieldCaptureOption` (same
 * folder) rather than declaring a second identical option shape — HR-PORTS-001 only forbids
 * reaching into the `tools` domain, not reusing a sibling type already local to this port.
 */
export interface CustomFieldCatalogDefinition {
  readonly definitionId: string;
  /** Auto-increment tiebreaker for the `tools/custom-field` ordering rule — see
   * `lib/custom-field-capture-layout.ts`. */
  readonly rowId: number;
  /** Stable business key, distinct from `definitionId` — read by the generated list only. */
  readonly key: string;
  readonly type: CustomFieldValueType;
  readonly label: string;
  readonly required: boolean;
  readonly searchable: boolean;
  readonly filterable: boolean;
  /** Decimal digits allowed — `number` definitions only. */
  readonly scale?: number | null;
  /** Display order among the other definitions of its group — see `rowId` above. */
  readonly sort?: number | null;
  /** CSS utility classes merged over the type's default width classes (design D6/D7). */
  readonly classes?: string | null;
  /** Full preloaded option catalog — `select`/`multiselect` definitions only. */
  readonly options?: ReadonlyArray<CustomFieldCaptureOption>;
}

/** One `custom_field_group` section, pre-scoped to the consuming entity type. */
export interface CustomFieldCatalogGroup {
  readonly groupId: string;
  /** Auto-increment tiebreaker for the `tools/custom-field` ordering rule — see
   * `CustomFieldCatalogDefinition.rowId`. */
  readonly rowId: number;
  readonly label: string;
  /** Image URL rendered as an `<img>` next to the label — no longer an icon-set name. */
  readonly icon?: string | null;
  readonly sort?: number | null;
  /** Whether this group renders as its own tab instead of a section (placement owned by the
   * host — design D1/D2). */
  readonly isTab?: boolean;
  /** CSS utility classes merged over the default section-header classes; ignored when the
   * group renders as a tab (design D7). */
  readonly headerClasses?: string | null;
  readonly definitions: ReadonlyArray<CustomFieldCatalogDefinition>;
}

/**
 * The full custom-field catalog for one consuming entity type — every group whose
 * `entityTypes` associates it, already resolved down to definitions and (for
 * select/multiselect) their options. Returned by `CustomFieldCatalogService.fetch`.
 */
export interface CustomFieldCatalog {
  readonly groups: ReadonlyArray<CustomFieldCatalogGroup>;
}
