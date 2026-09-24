import type { FieldTree } from '@angular/forms/signals';
import { hlm } from '@spartan-ng/helm/utils';
import type {
  CustomFieldCaptureDefinition,
  CustomFieldCaptureGroup,
  CustomFieldCaptureValue,
} from './custom-field-capture-form.types';

/**
 * The `tools/custom-field` ordering rule (proposal, add-custom-field-layout): ascending `sort`,
 * NULLs after every value that has one, ties broken by `rowId` ascending. Shared by groups and
 * definitions — both carry the same `{ sort, rowId }` shape, so one comparator orders either.
 */
function compareBySortThenRowId(
  a: Readonly<{ sort?: number | null; rowId: number }>,
  b: Readonly<{ sort?: number | null; rowId: number }>,
): number {
  if (a.sort == null && b.sort == null) return a.rowId - b.rowId;
  if (a.sort == null) return 1;
  if (b.sort == null) return -1;
  return a.sort - b.sort || a.rowId - b.rowId;
}

/**
 * Orders the catalog's groups by `group.sort`, and each group's definitions by
 * `definition.sort` — both ascending, NULLs last, ties by `rowId` (design D6). Replaces the
 * host's former `sort ?? Infinity` computed in the generated form/form-embed. Returns new
 * arrays; never mutates `groups` or any group's `definitions`.
 */
export function orderCustomFieldGroups(
  groups: ReadonlyArray<CustomFieldCaptureGroup>,
): CustomFieldCaptureGroup[] {
  return [...groups].sort(compareBySortThenRowId).map((group) => ({
    ...group,
    definitions: [...group.definitions].sort(compareBySortThenRowId),
  }));
}

/**
 * `true` when any of the group's definitions has a field that is `invalid()` and `touched()` —
 * the same semantics as the generated `<tab>HasErrors` computed a YAML tab already has. A
 * definition with no field in `fields` (removed from the record, or never seeded) counts as no
 * error rather than throwing, since the record is dynamically keyed (design D6).
 */
export function customFieldGroupHasErrors(
  group: Pick<CustomFieldCaptureGroup, 'definitions'>,
  fields: FieldTree<Record<string, CustomFieldCaptureValue>>,
): boolean {
  return group.definitions.some((definition) => {
    const field = fields[definition.definitionId];
    if (!field) return false;
    const state = field();
    return state.invalid() && state.touched();
  });
}

/** Half-width-ish grid class per value type — mirrors the type→proportion intuition of
 * `catalyst-form-composer-auditor` (boolean/date are short, text/select need more room),
 * simplified for a runtime-length list (the audited grid-tier math targets a STATIC,
 * compile-time-known field count). Lives beside its merge counterpart (`customFieldFieldClasses`)
 * so the default and the merge stay in one place (design D6). */
const FIELD_COL_SPAN_CLASS: Record<CustomFieldCaptureDefinition['type'], string> = {
  boolean: 'col-span-12 pt-9 md:col-span-4',
  date: 'col-span-12 md:col-span-4',
  number: 'col-span-12 md:col-span-4',
  select: 'col-span-12 md:col-span-6',
  multiselect: 'col-span-12 md:col-span-6',
  text: 'col-span-12 md:col-span-12',
  encrypted: 'col-span-12 md:col-span-6',
};

/** Default classes of the capture section's group header — the generated form's `<h3>` today. */
const DEFAULT_GROUP_HEADER_CLASSES = 'border-b pb-2 text-sm font-semibold';

/**
 * Merges `definition.classes` over the per-type default width classes (`hlm()` —
 * `@spartan-ng/helm/utils`, clsx + tailwind-merge): the administrator's class wins only where it
 * conflicts with the default (e.g. `md:col-span-4` replaces `md:col-span-12`, not `col-span-12`).
 * A NULL/undefined value leaves the defaults unchanged.
 */
export function customFieldFieldClasses(
  definition: Pick<CustomFieldCaptureDefinition, 'type' | 'classes'>,
): string {
  return hlm(FIELD_COL_SPAN_CLASS[definition.type], definition.classes);
}

/**
 * Merges `group.headerClasses` over the default section-header classes, the same conflict rule
 * as {@link customFieldFieldClasses}. Only meaningful for a group rendered as a section — a
 * group-tab's panel title carries its own label instead (design D7).
 */
export function customFieldGroupHeaderClasses(
  group: Pick<CustomFieldCaptureGroup, 'headerClasses'>,
): string {
  return hlm(DEFAULT_GROUP_HEADER_CLASSES, group.headerClasses);
}
