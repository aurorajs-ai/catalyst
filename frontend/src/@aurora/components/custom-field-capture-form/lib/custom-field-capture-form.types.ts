// Deep leaf imports (NOT the `data-table` barrel) — this component's barrel
// is itself re-exported from the `@aurora` root barrel, so importing via
// `data-table`'s own index (or `@aurora`) here would close a barrel cycle
// (see reference_barrel_cycle_metatype_crash — NestJS-side instance of the
// same class of bug; the frontend barrel graph has the identical hazard).
import type { CustomFieldValueRow } from '../../data-table/lib/custom-field-column';
import type { CustomFieldValueType } from '../../data-table/types';

/** Re-exported so consumers of this component don't need a second import from `data-table`. */
export type { CustomFieldValueRow, CustomFieldValueType };

/** A selectable choice for a `select`/`multiselect` definition, already resolved to the active locale. */
export interface CustomFieldCaptureOption {
  readonly id: string;
  readonly label: string;
}

/**
 * The minimal shape this component needs to render and validate ONE
 * definition's value editor — the consumer-shaped projection of a
 * `custom_field_definition` (mirrors `CustomFieldDefinitionInput` in
 * `merge-custom-field-columns.ts`, but for value CAPTURE instead of list
 * columns: full option catalog instead of a resolver, plus `required`/`scale`
 * for client-side validation). Entered via `input()` at the call site — this
 * module imports nothing from `@app` (HR-PORTS-001).
 */
export interface CustomFieldCaptureDefinition {
  readonly definitionId: string;
  /** Auto-increment tiebreaker for the `tools/custom-field` ordering rule — ascending `sort`,
   * NULLs last, ties by `rowId` (see `lib/custom-field-capture-layout.ts`). */
  readonly rowId: number;
  readonly type: CustomFieldValueType;
  readonly label: string;
  readonly required: boolean;
  /** Decimal digits allowed — `number` definitions only. */
  readonly scale?: number | null;
  /** Display order among the other definitions of its group — see `rowId` above. */
  readonly sort?: number | null;
  /** CSS utility classes merged over the type's default width classes (design D6/D7). */
  readonly classes?: string | null;
  /** Full preloaded option catalog — `select`/`multiselect` definitions only. */
  readonly options?: ReadonlyArray<CustomFieldCaptureOption>;
}

/** One `custom_field_group` section, pre-scoped to the consuming entity. */
export interface CustomFieldCaptureGroup {
  readonly groupId: string;
  /** Auto-increment tiebreaker for the `tools/custom-field` ordering rule — see
   * `CustomFieldCaptureDefinition.rowId`. */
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
  readonly definitions: ReadonlyArray<CustomFieldCaptureDefinition>;
}

/** The raw, untyped value a single definition holds while being edited. */
export type CustomFieldCaptureValue = string | number | boolean | ReadonlyArray<string> | null;

/** The submission shape `buildCustomFieldSubmission` reduces the HOST's edited
 * `customFieldValues` record to — matches a consumer's
 * `<Bc>CustomFieldValueSubmissionInput` GraphQL input 1:1 (`{ definitionId,
 * value }`), so a host can spread it straight into its mutation payload. */
export interface CustomFieldValueSubmission {
  readonly definitionId: string;
  readonly value: CustomFieldCaptureValue;
}
