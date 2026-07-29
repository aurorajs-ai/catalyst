## ADDED Requirements

### Requirement: Generator helper `getTargetDisplayFieldInfo`

The generator SHALL expose `getTargetDisplayFieldInfo(modulePath: string, cwd?: string): TargetDisplayFieldInfo` (sister to the existing `getTargetDisplayField`), resolving in a SINGLE load of the target schema everything the columns template needs to emit a relation column whose target display-field may be an embedded-i18n field. The returned shape MUST be:

```ts
interface TargetDisplayFieldInfo {
  name: string;              // first identifier of the target's front.displayField
  isEmbeddedI18n: boolean;   // true iff `name` is an isI18n property AND the target is NOT table-strategy
  i18nName?: string;         // '<base>I18n' — present only when isEmbeddedI18n
  searchTextName?: string;   // '<base>I18nSearchText' — present only when isEmbeddedI18n
}
```

`name` MUST be computed exactly as `getTargetDisplayField` does today (first identifier of `front.displayField`, default `'name'`). `isEmbeddedI18n` MUST be derived by locating the property named `name` in the target aggregate and applying `isEmbeddedI18n(Boolean(prop?.isI18n), targetSchema.i18nStrategy)`. When `isEmbeddedI18n` is true, `i18nName`/`searchTextName` MUST come from `buildI18nEmbeddedColumns(name)`; when false they MUST be absent. The existing `getTargetDisplayField` SHALL remain unchanged and continue to power the search-select pipe args and delete-toast property access.

#### Scenario: Target with embedded-i18n displayField reports the derived names

- **WHEN** `getTargetDisplayFieldInfo('iam/section')` runs for a target whose `front.displayField` is `label`, an `isI18n: true` field under the default (embedded) strategy
- **THEN** it returns `{ name: 'label', isEmbeddedI18n: true, i18nName: 'labelI18n', searchTextName: 'labelI18nSearchText' }`

#### Scenario: Target with table-strategy i18n displayField is not embedded

- **WHEN** `getTargetDisplayFieldInfo('iam/section-table')` runs for a target whose `front.displayField` is `label`, an `isI18n: true` field under `i18nStrategy: 'table'`
- **THEN** it returns `{ name: 'label', isEmbeddedI18n: false }` (no `i18nName`/`searchTextName`) — the scalar IS the read-path contract

#### Scenario: Target with plain scalar displayField is not embedded

- **WHEN** `getTargetDisplayFieldInfo('iam/widget')` runs for a target whose `front.displayField` is `name`, a non-i18n scalar
- **THEN** it returns `{ name: 'name', isEmbeddedI18n: false }`

### Requirement: Shared runtime helper `resolveI18nValue` for embedded-i18n column display

The `<mod>.columns.ts` template SHALL resolve the display value of every embedded-i18n column — BOTH the aggregate's OWN `isI18n` columns AND relation columns whose target display-field is embedded-i18n — by emitting a CALL to a single shared runtime helper `resolveI18nValue`, never a per-field closure. The two patterns MUST NOT coexist: the pre-existing own-column emission (the per-field `resolve<Field>` closures) SHALL be refactored to call the same helper.

`resolveI18nValue` is hand-authored in the consumer's `@aurora` library (like `useAggregateShell` and `ToOptionsPipe`) and is NOT emitted by the CLI. Its contract MUST be `resolveI18nValue(map, activeLang, translatedLocales?)` with `activeLang: string | undefined`, applying the fallback chain `map[activeLang] ?? map[environment.lang.base] ?? map[translatedLocales?.[0]] ?? ''` (the helper resolves an `undefined` `activeLang` internally via its own `environment` import — the CALLER never needs to fall back to `environment.lang.base` itself). The generator SHALL import it from the `@aurora` barrel (`path: '@aurora'`, alongside `DataTableColumnDef`/`BooleanCell`/`EnumCell`), adding `resolveI18nValue` to the import list whenever any own OR relation embedded-i18n column is emitted. The generator SHALL NOT import `environment` in this template at all — the call site passes only `translator?.getActiveLang()` as the active-language argument, and `environment` has no other reference in `columns.ts`.

#### Scenario: Own embedded-i18n column emits a helper call, not a closure

- **WHEN** the codegen emits `columns.ts` for an aggregate with an own `label` field marked `isI18n: true` under embedded strategy
- **THEN** the column's `accessorFn` calls `resolveI18nValue(row.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), row.translatedLocales)`
- **AND** the file does NOT emit a per-field `resolveLabel` closure

#### Scenario: The helper is imported from the @aurora barrel

- **WHEN** the codegen emits `columns.ts` for any aggregate that has at least one own or relation embedded-i18n column
- **THEN** the import manager imports `resolveI18nValue` from `@aurora`
- **AND** it does NOT import `environment` from `environments/environment`

#### Scenario: No embedded-i18n column emits no helper import

- **WHEN** the codegen emits `columns.ts` for an aggregate with no own i18n fields and no relation to an embedded-i18n target
- **THEN** the file imports neither `resolveI18nValue` nor `environment` and the output is byte-equivalent to pre-change

## MODIFIED Requirements

### Requirement: FK column auto-include uses target's `displayField` for data accessor

The `<mod>.columns.ts` template, when emitting an FK column for a many-to-one relationship, SHALL resolve the target aggregate's display-field via `it.crossSchema.getTargetDisplayFieldInfo(modulePath)` and branch on whether that display-field is embedded-i18n.

For a NON-embedded-i18n target (table-strategy or plain scalar), the column is emitted exactly as before: `accessorFn: (row) => row.<rel>?.<name> ?? ''`, `id: '<rel>.<name>'`, `relation: { association: '<rel>' }`, and the many-to-one defaults for `size`, `minSize`, `label`, `sortable`, `filterable`, `exportable`, and `cell`. Aggregates whose target has `name` and declares no explicit `displayField` produce byte-equivalent output to pre-change.

For an EMBEDDED-i18n target, the column MUST instead:

- use `accessorFn: (row) => resolveI18nValue(row.<rel>?.<i18nName> as Record<string, string> | undefined, translator?.getActiveLang(), row.<rel>?.translatedLocales)`, resolving the per-locale map of the related row via the shared helper;
- set `id` to `'<rel>.<searchTextName>'` (e.g. `'section.labelI18nSearchText'`), the physical derived search-text column the backend actually search/filter/sorts against — NOT the non-existent logical scalar;
- keep `sortable: true` (consistent with own embedded-i18n columns, which sort over their search-text column), plus `searchable`/`filterable`/`exportable: true`;
- keep the `relation: { association: '<rel>' }` hint and the translated `label`.

Resolution rules for the target's display-field name (identifier shape → bare identifier; template shape → first identifier left-to-right, flagged by a code comment; default unset → `'name'`) are unchanged and computed by `getTargetDisplayFieldInfo`.

#### Scenario: FK column to aggregate with identifier-shape email displayField

- **WHEN** an aggregate has a many-to-one FK to a target whose schema declares `front.displayField: 'email'` (non-i18n)
- **THEN** the emitted column entry's `accessorFn` is `(row) => row.<rel>?.email ?? ''` and its `id` is `'<rel>.email'`

#### Scenario: FK column to aggregate with template-shape displayField uses first identifier

- **WHEN** an aggregate has a many-to-one FK to a target whose schema declares `front.displayField: '{code} - {name}'`
- **THEN** the emitted column entry's `id` is `'<rel>.code'` (the first identifier in the template)
- **AND** a code comment flags that the accessor was resolved via the first-identifier rule

#### Scenario: FK column to aggregate with default name is unchanged

- **WHEN** an aggregate has a many-to-one FK to a target whose schema has a `name` property and no explicit `front.displayField`
- **THEN** the emitted column entry's `accessorFn` is `(row) => row.<rel>?.name ?? ''` and `id` is `'<rel>.name'` (byte-equivalent to pre-change)

#### Scenario: FK column to aggregate with embedded-i18n displayField resolves the map

- **WHEN** an aggregate has a many-to-one FK `section` to a target whose `front.displayField` is `label`, an `isI18n: true` field under embedded strategy
- **THEN** the emitted column's `accessorFn` calls `resolveI18nValue(row.section?.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), row.section?.translatedLocales)`
- **AND** its `id` is `'section.labelI18nSearchText'`
- **AND** it keeps `sortable: true`, `searchable`/`filterable`/`exportable: true`, and `relation: { association: 'section' }`

### Requirement: One-to-one column emission with null-safe accessor

The codegen SHALL emit a column entry in the `getXxxStandaloneColumns` array of `<module>.columns.ts` for every one-to-one property whose related aggregate has a resolved `front.displayField` (or default display field) and that is NOT carrying a `widget`. The target display-field MUST be resolved via `it.crossSchema.getTargetDisplayFieldInfo(modulePath)` and the column MUST branch on whether that display-field is embedded-i18n.

For a NON-embedded-i18n target, the column entry MUST use `accessorFn` with optional chaining against the navigation alias (no dot-path `accessorKey`), MUST set `id` to `<navAlias>.<name>`, MUST include a `relation: { association: '<navAlias>' }` hint so `getRelationIncludes` picks it up for join inclusion, and MUST mirror the many-to-one column's defaults for `size`, `minSize`, `label`, `sortable`, `filterable`, `exportable`, and `cell`.

For an EMBEDDED-i18n target, the column MUST use `accessorFn: (row) => resolveI18nValue(row.<navAlias>?.<i18nName> as Record<string, string> | undefined, translator?.getActiveLang(), row.<navAlias>?.translatedLocales)`, MUST set `id` to `<navAlias>.<searchTextName>`, MUST keep the `relation` hint and `sortable: true`, and MUST keep `searchable`/`filterable`/`exportable: true`.

#### Scenario: HasOne navigation column uses accessorFn and relation hint

- **GIVEN** an aggregate `OAuthAccessToken` declares property `refreshToken` (HasOne navigation to `OAuthRefreshToken`, `front.displayField: token` resolved on target, non-i18n)
- **WHEN** the frontend module codegen runs for `OAuthAccessToken`
- **THEN** the generated `<module>.columns.ts` contains a column entry whose `accessorFn` is `(row) => row.refreshToken?.token ?? ''`
- **AND** whose `id` is `'refreshToken.token'`
- **AND** whose `relation` is `{ association: 'refreshToken' }`
- **AND** that does NOT use `accessorKey` for this column

#### Scenario: BelongsTo one-to-one column reuses many-to-one branch behavior

- **GIVEN** an aggregate declares a one-to-one property with `relationship.field` set (BelongsTo FK-owning side) and the FK is `nullable: false`
- **WHEN** the frontend module codegen runs
- **THEN** the generated column for the navigation alias matches the many-to-one column emission exactly (same `accessorFn`/`id`, `relation` hint, sizing, and flags)

#### Scenario: HasOne navigation column to embedded-i18n target resolves the map

- **GIVEN** an aggregate declares a HasOne navigation `detail` to a target whose `front.displayField` is `label`, an `isI18n: true` field under embedded strategy
- **WHEN** the frontend module codegen runs
- **THEN** the emitted column's `accessorFn` calls `resolveI18nValue(row.detail?.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), row.detail?.translatedLocales)`
- **AND** its `id` is `'detail.labelI18nSearchText'`

### Requirement: Many-to-many relationship list column

The standalone columns factory in `__module_name__.columns.ts` SHALL emit one column per `many-to-many` relationship property of the aggregate, so the relation is visible, searchable, filterable, and exportable in the list — regardless of `front.detailMode` and regardless of the property's `widget.type`. The target display-field MUST be resolved via `it.crossSchema.getTargetDisplayFieldInfo(modulePath)` and the column MUST branch on whether that display-field is embedded-i18n.

For a NON-embedded-i18n target, the emitted column MUST use an `accessorFn` that joins the target display-field of each related row with `', '`, null-guarding the array and each element (`(row.<rel> ?? []).map((x) => x?.<name>).filter(Boolean).join(', ')`); MUST set `id` to `'<rel>.<name>'` and `relation: { association: '<rel>' }`; MUST set `searchable`, `filterable`, and `exportable` to `true`; MUST NOT set `sortable` (the backend rejects ordering by a to-many relation); and MUST declare an explicit `header` (the same translated label as `label`), because the sort-header synthesis only generates a header for `sortable` columns.

For an EMBEDDED-i18n target, the column MUST instead use an `accessorFn` that joins per-row resolved values via the shared helper, casting each row's map the same way the own-column and FK/HasOne branches do (`(row.<rel> ?? []).map((x) => resolveI18nValue(x?.<i18nName> as Record<string, string> | undefined, translator?.getActiveLang(), x?.translatedLocales)).filter(Boolean).join(', ')`) and MUST set `id` to `'<rel>.<searchTextName>'`. All other attributes are unchanged: `relation` hint, explicit `header`, `searchable`/`filterable`/`exportable: true`, and NO `sortable`.

#### Scenario: many-to-many relationship emits a joined, non-sortable list column

- **WHEN** the codegen emits `columns.ts` for an aggregate with a `many-to-many` property `processes` (singularName `process`, target display-field `name`, non-i18n)
- **THEN** the standalone columns factory contains a column with `id: 'processes.name'`, `relation: { association: 'processes' }`, an `accessorFn` that joins `row.processes` display-fields with `', '`, an explicit `header`, `searchable`/`filterable`/`exportable: true`, and NO `sortable` key

#### Scenario: many-to-many relationship to embedded-i18n target resolves each row's map

- **WHEN** the codegen emits `columns.ts` for an aggregate with a `many-to-many` property `sections` (singularName `section`, target display-field `label` embedded-i18n)
- **THEN** the column's `accessorFn` joins `(row.sections ?? []).map((section) => resolveI18nValue(section?.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), section?.translatedLocales)).filter(Boolean).join(', ')`
- **AND** its `id` is `'sections.labelI18nSearchText'`
- **AND** it still declares an explicit `header`, `searchable`/`filterable`/`exportable: true`, and NO `sortable` key
