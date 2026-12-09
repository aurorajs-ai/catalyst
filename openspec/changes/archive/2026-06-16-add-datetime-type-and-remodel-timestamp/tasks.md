## 1. Type registration (generator domain)

- [x] 1.1 In `src/generator/domain/model.ts`, add `'dateTime'` to the `PropertyType` union (currently L11–34).
- [x] 1.2 In `src/generator/domain/model.ts`, update the `applyTimezone` JSDoc (L189–190) so it reads for `dateTime` (and `timestamp` if still applicable), not only `timestamp`.
- [x] 1.3 In `src/generator/domain/config.ts`, add `DATE_TIME: 'dateTime' as const,` to the `PROPERTY_TYPE` enum (L350–371).
- [x] 1.4 Confirm `TIMESTAMP_FIELDS` (config.ts L19, name-based audit-field list) is left UNCHANGED.

## 2. Type-keyed mappings (config.ts)

- [x] 2.1 `JAVASCRIPT_TYPES`: add `dateTime: 'string'`; change `timestamp` from `'string'` to `'number'`.
- [x] 2.2 `JAVASCRIPT_MODEL_TYPES`: add `dateTime: 'string'`; change `timestamp` from `'string'` to `'number'`.
- [x] 2.3 `SWAGGER_TYPES`: add `dateTime: 'String'`; change `timestamp` from `'String'` to `'Number'`.
- [x] 2.4 `GRAPHQL_TYPES`: add `dateTime: 'GraphQLISODateTime'`; leave `timestamp: 'GraphQLTimestamp'` unchanged.
- [x] 2.5 `DASHBOARD_COLUMN_TYPES`: add `dateTime: 'DATE'`; leave `timestamp: 'TIMESTAMP'` unchanged (no live consumer post-phase-2).
- [x] 2.6 `UNACCENT_MAP`: add `dateTime: false`; leave `timestamp: false` unchanged.
- [x] 2.7 `QUOTATION_TYPES`: add `dateTime: true`; change `timestamp` from `true` to `false`.
- [x] 2.8 `SEQUELIZE_TYPES`: add `dateTime: () => 'DataTypes.DATE'`; change `timestamp` from `() => 'DataTypes.DATE'` to `() => 'DataTypes.BIGINT'`.
- [x] 2.9 `DTO_TYPES`: add `dateTime: () => 'string'`; change `timestamp` from `() => 'string'` to `() => 'number'`.

## 3. Width / sizing classification

- [x] 3.1 `src/generator/domain/column-width.ts`: add `case 'dateTime':` to the date group (alongside `case 'date':`, L68–71); move `case 'timestamp':` to the numeric group.
- [x] 3.2 `src/generator/domain/property-width.ts`: add `case 'dateTime':` to the date group in `getDefaultSpan` (L49–52); move `case 'timestamp':` to the numeric group.
- [x] 3.3 `src/generator/domain/property-mappers.ts`: add `case 'dateTime':` to the date group in `calculateFormGroupCol` (L354–358); move `case 'timestamp':` to the numeric group.

## 4. Predicates, pick-model, mocker

- [x] 4.1 `src/generator/domain/property-predicates.ts`: extend `isTimezone` (L43–46) to return `true` for `dateTime` (respecting `applyTimezone === false`); the `timestamp` branch becomes dead (returns `false`).
- [x] 4.2 `src/generator/domain/property-pick-model.ts`: add an explicit `case 'timestamp': return 'number | null';` to `getControlValueType` (today it falls through `default:` to `string | null`, L98–101); update the JSDoc comment to list `dateTime` among the string-default types (no explicit `dateTime` case needed — `string | null` is the default).
- [x] 4.3 `src/generator/domain/property-pick-model.ts`: verify `getPickModelDefault` returns `'null'` for both `dateTime` and `timestamp` (timestamp already in the `null` group L26–34; add `dateTime` to it).
- [x] 4.4 `src/generator/utils/mocker.ts` `mockRandom`: add a `dateTime` case returning an ISO datetime string (model on the current `timestamp` case L209–212); change the `timestamp`/`timestamp.recent` case to return an epoch number.
- [x] 4.5 `src/generator/utils/mocker.ts` `mockFixed`: add a `dateTime` case returning a deterministic ISO datetime string; change the `timestamp`/`timestamp.recent` case (L341–344) to return a fixed epoch number.

## 5. Legacy / consistency helpers

- [x] 5.1 `src/generator/domain/property-filters.ts` `getPropertyImports` (L563–581): add a `dateTime` case mapping to the datetime-picker import; reconcile the `timestamp` case (currently `MtxDatetimepickerModule`) with the re-model (number-field, no datetime import) — verify no orphaned import is emitted.
- [x] 5.2 Grep the generator for any remaining `=== 'timestamp'` / `case 'timestamp'` sites not covered above and confirm each is consistent with the numeric re-model (no silent string assumptions left).

## 6. Form templates (date+time widget)

- [x] 6.1 Create `src/templates/codegen/partials/fields/datetime-field.eta`, modeled on `date-field.eta`, binding a datetime-capable picker to `signalForm.<propCamel>` (control value `string | null`) and including `field-label` + `field-errors`.
- [x] 6.2 `src/templates/codegen/partials/form/form-body.eta` (dispatch L147–148): add a branch routing `property.type === 'dateTime'` to `datetime-field`; keep `date` routing to `date-field`. (Move `timestamp` out of the date-field branch — it now renders as a number-field.)
- [x] 6.3 `__module_name__-form.component.ts.eta` (`hasDateField` L151, picker import L191/L249): extend the `.some()` predicate to include `'dateTime'`; ensure the datetime-capable picker is imported when a `dateTime` field is present.
- [x] 6.4 `__module_name__-form-embed.component.ts.eta` (`hasDateField` L161, imports L190/L249): same extension as 6.3.

## 7. Cross-repo: `aurora-catalyst` consumer (declare here, execute in that repo)

- [x] 7.1 Create `au-datetime-picker` in the `@aurora` library (Option B — RESOLVED by spike; Spartan has no time primitive). Compose `hlm-date-picker` (date) + `<input type="time" hlmInput>` (time) bound with `(input)`; reuse `provideUtcDateAdapter()`; expose `value = model<string | null>` emitting full ISO `YYYY-MM-DDTHH:mm:ssZ`. Extract the shared `utcDatePrefix(date)` UTC helper from `au-date-picker` and reuse in both. Disable the time input until a date is picked. The `datetime-field.eta` partial references this component.
- [x] 7.1b Author `datetime-picker.stories.ts` for `au-datetime-picker` (framework-mode follow-up; `catalyst-component-story-composer`).
- [x] 7.2 DEFERRED to phase-2 regeneration. Investigated: `authorization-code-form.component.ts` is `@aurora-catalyst-generated` but STALE (Reactive Forms — `FormGroup`/`formControlName`/`ValidationMessageLegacyPipe`/`#region AURORA` markers), generated by an older CLI. Hand-migrating only `expiresAt` to `<au-datetime-picker>` (Signal Forms) would leave the rest of the form Reactive and incoherent. Phase-2 regeneration with the new CLI rewrites the whole form to the current Signal-Forms pattern with `<au-datetime-picker>` automatically. Migration is correct ONLY as part of that regen, not as a hand-edit now.
- [x] 7.3 Update the `catalyst-schema` skill in `aurora-catalyst` (`.claude/skills/catalyst-schema/`): in `types-reference.md` add a `dateTime` row and mark `timestamp` as a numeric epoch; in `SKILL.md` change the "What Type Should This Field Be?" decision tree ("Date and time → `dateTime`") and change the "Mandatory Fields" audit-field convention (`createdAt`/`updatedAt`/`deletedAt`) from `type: timestamp` to `type: dateTime`. (No generator seeding exists — the audit-field convention lives only in this skill, so this is the audit-field-reintroduction guard.)
- [x] 7.4 No-op — verified `REGISTRY.md` is unaffected: the catalyst-schema edit changed only SKILL.md/types-reference.md BODY content; the registry indexes name/trigger/path/file-list (all unchanged), and the frontmatter was not touched. No regeneration needed.

## 8. Validation & docs

- [x] 8.1 Add / update CLI unit tests (Mocha) for the new `dateTime` mappings and the re-modeled `timestamp` mappings (config maps, `isTimezone`, `getControlValueType`, mocker, width helpers). TDD: write the failing test first.
- [x] 8.2 Update `aurora-catalyst-cli/CLAUDE.md` "Frontend module emission" only if a present-state invariant changes (e.g. the new `datetime-field` partial in the widget dispatch list); keep migration prose out of CLAUDE.md. [NO CHANGE NEEDED — no disabled widget invariant changed; detailed contract lives in spec.md]
- [ ] 8.3 Build the CLI (`pnpm build`) so `dist/` reflects template + generator changes before any consumer regen.

## 9. Explicitly OUT of scope (do NOT implement in this change)

- [ ] 9.1 Phase-2 sweep: retype the ~210 `type: timestamp` fields → `dateTime` across the 64 `blueprint/*.aurora.yaml` in `aurora-catalyst`, assert zero `timestamp` occurrences remain, regenerate affected modules, reconcile `.origin`, re-green the build. (Downstream; requires this CLI built first.)
- [ ] 9.2 Register a custom numeric `GraphQLTimestamp` scalar resolver. (Deferred — zero `timestamp` consumers after phase 2.)
- [ ] 9.3 Handle node-postgres returning `BIGINT` as a string for `timestamp`. (Deferred — same rationale.)
- [ ] 9.4 Publish `aurora-1.4.json` to SchemaStore. (Out of scope; local schema already has `dateTime`.)
- [ ] 9.5 Add a runtime property-type whitelist guard. (Optional hardening; not in this change.)
- [ ] 9.6 Any DB migration. (None needed — `dateTime`/`timestamp` column physics covered in design D8.)
