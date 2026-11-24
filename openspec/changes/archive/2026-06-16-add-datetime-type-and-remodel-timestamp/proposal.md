## Why

The Aurora generator has no property type that maps cleanly to "an ISO datetime string". Today `timestamp` is used for that purpose, but its TypeScript mapping is `string` while its GraphQL scalar is `GraphQLTimestamp`, which the frontend `graphql-codegen` config maps to `number`. The two halves disagree. The triggering symptom: `refresh-token-form` fails to **compile** because the `au-date-picker` expects `model<string | null>` while the generated `expiresAt` is typed `number`. At runtime the value is already an ISO string (the read pipeline `JSON.stringify`s a Sequelize `DATE` column, and `GraphQLTimestamp` is a bare identity scalar with no resolver), so only the TypeScript type is wrong.

We want two distinct, internally-consistent types:

- A first-class `dateTime` type whose TS, GraphQL, and Sequelize mappings all agree on "ISO datetime string", with a date+time-capable form widget.
- A re-modeled `timestamp` that finally means what its name implies: a numeric epoch (`number`), backed by `BIGINT`.

This change delivers **only the generator capability** (phase 1). The downstream sweep of the ~210 `type: timestamp` fields across the 64 `blueprint` YAMLs to `dateTime` and the regeneration happen later in `aurora-catalyst` (phase 2), and require this new CLI to be built first.

## What Changes

- **NEW property type `dateTime`** (ISO datetime string): TS `string` (backend + frontend), GraphQL scalar `GraphQLISODateTime` (already declared as a bare identity scalar — passes the ISO string through), Sequelize `DataTypes.DATE`, dashboard column `DATE`, quotation `true`, unaccent `false`, pick-model default `null`, control value type `string | null`, timezone-aware. Widget is a **date+time picker** (not the date-only `au-date-picker`), wired through a new `datetime-field.eta` partial and a new dispatch branch in `form-body.eta`.
- **RE-MODELED property type `timestamp`** → numeric epoch: TS `number` (backend + frontend), Sequelize `DataTypes.BIGINT` (was `DATE`), Swagger `Number`, DTO `number`, quotation `false`, control value type `number | null`; GraphQL stays `GraphQLTimestamp`; mocker returns an epoch number; width helpers move it to the numeric group; widget becomes the number-field. The name-based `TIMESTAMP_FIELDS` filter (audit-field exclusion) is unchanged.
- **`date` is unchanged** (date-only string) — out of scope.
- A new datetime-capable picker for the frontend (extend `au-date-picker` with a time mode, or add a new `au-datetime-picker`) — decided in design.md.
- The `authorization-code` form template migrates from raw `hlm-date-picker` (Reactive Forms, `Date | null`) to the new datetime picker, for o-auth consistency.
- **BREAKING (for the type contract, not the wire format):** any field declared `type: timestamp` after this change resolves to `number`/`BIGINT` instead of `string`/`DATE`. The on-the-wire GraphQL format does NOT change for `dateTime`, so external GraphQL consumers are unaffected. The breakage is contained because phase 2 leaves **zero** fields on `timestamp`.
- Cross-repo: the `catalyst-schema` skill in `aurora-catalyst` (type table + "What type should this field be?" decision tree + the "Mandatory Fields" audit-field convention) is updated so `dateTime` is the recommended type for date+time and audit fields, and `timestamp` is documented as a numeric epoch.

## Capabilities

### New Capabilities
- `datetime-property-type`: the generator's support for the new `dateTime` property type — its TS / GraphQL / Sequelize / DTO / Swagger / dashboard mappings, quotation and unaccent behavior, pick-model default and control value type, timezone awareness, width/sizing classification, and the date+time form widget dispatch.

### Modified Capabilities
- `frontend-module-generator`: the form-body widget dispatch gains a `dateTime` branch routed to a new `datetime-field` partial; the `hasDateField` detection and date-picker import logic in the form/embed component templates extend to `dateTime`; a new datetime picker component is consumed by the generated forms.

<!-- No spec exists today for the backend/property-type mapping layer itself, so `datetime-property-type` is introduced as a new capability rather than a delta. `frontend-module-generator` already has openspec/specs/frontend-module-generator/spec.md; its widget-dispatch requirements change here. The `timestamp` re-model is a behavior change of the SAME property-type mapping layer and is captured inside the `datetime-property-type` spec (it is the sibling half of the same dispatch tables) rather than as a separate capability. -->

## Impact

- **Generator domain** (`aurora-catalyst-cli/src/generator/domain/`): `model.ts` (PropertyType union + JSDoc), `config.ts` (9 type-keyed maps + `PROPERTY_TYPE` enum), `column-width.ts`, `property-width.ts`, `property-predicates.ts` (`isTimezone`), `property-pick-model.ts` (`getControlValueType`, `getPickModelDefault`), `property-mappers.ts` (`calculateFormGroupCol`), `property-filters.ts` (`getPropertyImports`).
- **Generator utils** (`src/generator/utils/mocker.ts`): `mockRandom` + `mockFixed`.
- **Templates** (`src/templates/codegen/`): `partials/form/form-body.eta` dispatch, both `__module_name__-form*.component.ts.eta` (`hasDateField`), a NEW `partials/fields/datetime-field.eta`, and a NEW datetime picker component (location/shape per design).
- **Consumer repo** (`aurora-catalyst`): the `authorization-code` form migration; the `catalyst-schema` skill docs. (The ~210-field sweep + regeneration is phase 2, NOT in this change.)
- **No DB migration**: `dateTime → DATE` is physically the same column as today's `timestamp`; `timestamp → BIGINT` has zero live columns after phase 2.
- **Deferred (explicitly out of scope, see design.md)**: registering a custom numeric `GraphQLTimestamp` scalar resolver, and handling node-postgres returning `BIGINT` as a string. With zero `timestamp` fields after phase 2, this is a type-definition-only change with no live consumer.
- **Build sequencing**: the `aurora-catalyst` build stays red between phase 1 (this change merged + CLI built) and phase 2 (the sweep + regen).
