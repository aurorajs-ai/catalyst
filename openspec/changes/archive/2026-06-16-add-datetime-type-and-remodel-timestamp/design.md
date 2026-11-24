## Context

Aurora property types are mapped through a set of type-keyed lookup tables in `src/generator/domain/config.ts` and a `PropertyType` union in `src/generator/domain/model.ts`. Each type has, in parallel, a TypeScript mapping, a GraphQL scalar, a Sequelize column type, a Swagger type, a DTO type, a dashboard column type, an unaccent flag, a quotation flag, a width classification, a pick-model default, a control value type, and a form-widget dispatch. For a type to be coherent, all of these must agree.

Today `timestamp` is incoherent. Its current mappings (verified at HEAD):

| Facet | `timestamp` today | `date` today |
|---|---|---|
| `JAVASCRIPT_TYPES` / `JAVASCRIPT_MODEL_TYPES` | `string` | `string` |
| `GRAPHQL_TYPES` | `GraphQLTimestamp` | `GraphQLISODateTime` |
| `SEQUELIZE_TYPES` | `DataTypes.DATE` | `DataTypes.DATE` |
| `SWAGGER_TYPES` | `String` | `String` |
| `DTO_TYPES` | `string` | `string` |
| `DASHBOARD_COLUMN_TYPES` | `TIMESTAMP` | `DATE` |
| `QUOTATION_TYPES` | `true` | `true` |
| `UNACCENT_MAP` | `false` | `false` |
| `getControlValueType` | `string \| null` (via `default:`) | `string \| null` (via `default:`) |
| `getPickModelDefault` | `null` | `null` |
| width helpers | date group | date group |
| widget | `date-field` (`form-body.eta` L147) | `date-field` |

The frontend `graphql-codegen` config (`aurora-catalyst/frontend/codegen.ts` L21-22) maps `GraphQLISODateTime → string` and `GraphQLTimestamp → number`. So a `timestamp` field is `string` in the backend TS, `number` in the frontend TS, and a `DATE` column at rest whose read pipeline (`JSON.stringify` of a Sequelize `DATE`) emits an ISO **string** on the wire. The `GraphQLTimestamp` scalar is a bare identity scalar (no resolver), so it passes the string through unchanged. Net: the runtime value is an ISO string; the frontend TYPE is wrong. That mismatch is why `refresh-token-form` does not compile — `au-date-picker` exposes `model<string | null>` and the generated `expiresAt` is declared `number`.

This change is **phase 1 of two**. Phase 1 (this change, in `aurora-catalyst-cli`) adds the generator capability. Phase 2 (downstream, in `aurora-catalyst`) sweeps the ~210 `type: timestamp` fields to `dateTime` and regenerates. Phase 2 cannot start until the new CLI is built, so it is explicitly out of scope here.

## Goals / Non-Goals

**Goals:**

- Introduce a first-class `dateTime` property type whose every facet (TS, GraphQL, Sequelize, Swagger, DTO, dashboard, quotation, unaccent, width, pick-model, control value type, widget) agrees on "ISO datetime string", and which aligns the generated TS type with the runtime reality (a string).
- Re-model `timestamp` into a genuine numeric epoch (`number` / `BIGINT`) so the name finally means what it says, and so the two types stop overlapping.
- Provide a date+time-capable form widget for `dateTime` (the current `au-date-picker` is date-only).
- Migrate the hand-written `authorization-code` form to the new datetime picker for o-auth consistency.
- Preserve the invariant that drives the whole re-model: after phase 2, **no field may remain `type: timestamp`**. This is the precondition that makes the `timestamp → BIGINT` flip safe.

**Non-Goals:**

- The phase-2 field sweep across the 64 `blueprint` YAMLs and the regeneration of every affected module. That is downstream in `aurora-catalyst` and requires this CLI built first.
- Registering a custom numeric `GraphQLTimestamp` scalar resolver, and handling node-postgres returning `BIGINT` as a string. **Deferred** — see Decisions.
- Any change to the `date` type (date-only string) — unchanged.
- Publishing the JSON Schema to SchemaStore. `aurora-1.4.json` (in `aurora-json-schema`) already has `dateTime` locally; no json-schema work is in this change.
- A DB migration. None is needed (see Decisions).
- Adding a runtime validator that rejects unknown property types. Optional hardening, noted as an Open Question, not implemented here.

## Decisions

### D1 — `dateTime` is a new type, NOT a renamed `timestamp`

`dateTime` is added as a brand-new member of the `PropertyType` union and a `DATE_TIME: 'dateTime'` entry in the `PROPERTY_TYPE` enum, with its own entry in all nine type-keyed maps. `timestamp` is kept (re-modeled), not renamed.

Rationale: a rename would force the phase-2 sweep and the type-definition change into one atomic step. Keeping both lets phase 1 ship the capability while every existing field still resolves (today `timestamp` still works as before until phase 2 moves it). The clean separation also makes the deferral of the `GraphQLTimestamp` numeric resolver tractable — see D5.

Alternative considered: redefine `timestamp` to mean ISO string and introduce `epoch` for the numeric case. Rejected: `timestamp` literally names a point in time; the numeric epoch is the more faithful meaning, and `dateTime` is the clearer name for the ISO-string case. Aligning names with meaning now avoids a second rename later.

### D2 — `dateTime` target mappings

| Facet | `dateTime` |
|---|---|
| `JAVASCRIPT_TYPES` / `JAVASCRIPT_MODEL_TYPES` | `string` |
| `GRAPHQL_TYPES` | `GraphQLISODateTime` (existing identity scalar; passes ISO string through) |
| `SEQUELIZE_TYPES` | `DataTypes.DATE` |
| `SWAGGER_TYPES` | `String` |
| `DTO_TYPES` | `string` |
| `DASHBOARD_COLUMN_TYPES` | `DATE` (reuse existing `DATE`; a new `DATETIME` column kind is unnecessary and would ripple into the dashboard) |
| `QUOTATION_TYPES` | `true` |
| `UNACCENT_MAP` | `false` |
| `getControlValueType` | `string \| null` (already the `default:` outcome; `dateTime` needs no explicit case, but the JSDoc comment listing the default-branch types is updated to name `dateTime`) |
| `getPickModelDefault` | `null` |
| width helpers (`column-width.ts`, `property-width.ts`, `calculateFormGroupCol`) | date group (same as `date`) |
| `isTimezone` | `true` (predicate extended to include `dateTime`) |
| widget | date+time picker via new `datetime-field` partial |

This makes `dateTime → GraphQLISODateTime → string` agree end to end with `aurora-catalyst/frontend/codegen.ts` (which already maps `GraphQLISODateTime → string`). The on-the-wire format is unchanged versus today's `timestamp`, so external GraphQL consumers are unaffected.

### D3 — `timestamp` re-modeled to numeric epoch

| Facet | `timestamp` (new) | Changed from |
|---|---|---|
| `JAVASCRIPT_TYPES` / `JAVASCRIPT_MODEL_TYPES` | `number` | `string` |
| `SEQUELIZE_TYPES` | `DataTypes.BIGINT` | `DataTypes.DATE` |
| `SWAGGER_TYPES` | `Number` | `String` |
| `DTO_TYPES` | `number` | `string` |
| `GRAPHQL_TYPES` | `GraphQLTimestamp` (unchanged) | — |
| `QUOTATION_TYPES` | `false` | `true` |
| `UNACCENT_MAP` | `false` (unchanged) | — |
| `DASHBOARD_COLUMN_TYPES` | unchanged (`TIMESTAMP`) unless dashboard needs numeric — left as-is, no live consumer | — |
| `getControlValueType` | `number \| null` (NEW explicit case — today it falls through `default:` to `string \| null`) | `string \| null` |
| `getPickModelDefault` | `null` (unchanged) | — |
| width helpers | numeric group | date group |
| `isTimezone` | `false` (the `timestamp` branch becomes dead once the predicate keys on `dateTime`) | true-for-timestamp |
| widget | number-field | date-field |
| mocker (`mockRandom`/`mockFixed`) | epoch number | ISO datetime string |

`GraphQLTimestamp → number` already holds in `frontend/codegen.ts`, so the frontend half is already correct for the numeric model; this change makes the backend half (TS `number`, `BIGINT`) match it.

### D4 — `frontend/codegen.ts` is NOT touched

`GraphQLISODateTime → string` and `GraphQLTimestamp → number` are already the correct mappings for the target state. The consumer's codegen config requires no change; the change is entirely in how the generator emits backend/frontend TS and which scalar each type uses.

### D5 — Defer the numeric `GraphQLTimestamp` scalar resolver and node-pg BIGINT-as-string handling

A genuine numeric `timestamp` would, strictly, need: (a) a custom `GraphQLTimestamp` scalar with a resolver that serializes/parses numbers, and (b) handling that node-postgres returns `BIGINT` as a JS string. Both are deferred.

Rationale: after the phase-2 sweep, **zero** fields are `type: timestamp`. With no live consumer, the re-model is a type-definition-only change. Wiring the resolver and the BIGINT coercion against a type nothing uses would be speculative. When a real numeric-timestamp field is first introduced, those two items become a follow-up. This is recorded as an explicit out-of-scope item, not a silent gap.

### D6 — Datetime form widget: new component vs. extend `au-date-picker`

The generated `date-field.eta` consumes `<au-date-picker>` from `@aurora` (the CLI does NOT emit the picker component — it only references it). `au-date-picker` is date-only. A date+time picker is required. Two options:

- **Option A — extend `au-date-picker`** with a `showTime` / `mode: 'date' | 'datetime'` input. Smaller surface; one component; the new `datetime-field.eta` binds `[showTime]="true"`.
- **Option B — new `au-datetime-picker`** component. Cleaner separation; no risk of regressing date-only consumers; `datetime-field.eta` binds the new component.

**Decision: Option B (new `au-datetime-picker`) — RESOLVED by spike.** A spike confirmed Spartan (Brain `@spartan-ng/brain/date-time` + all 56 Helm components) provides **zero** time-selection primitives: `@spartan-ng/brain/date-time` exports only date adapters (`BrnUtcDateAdapter`, `provideUtcDateAdapter`, …), and `hlm-date-picker` has no `showTime`/time mode. So Option A (extend `au-date-picker`) would mean injecting a time control into the host's untyped footer slot and bifurcating its UTC `onDateChange` heuristic — higher regression risk for its 2 date-only consumers. Option B composes `hlm-date-picker` (date) + native `<input type="time" hlmInput>` (time) into one component that reuses `provideUtcDateAdapter()` and emits a full ISO `string | null` (`YYYY-MM-DDTHH:mm:ssZ`), satisfying the same `FormValueControl<string | null>` contract as `au-date-picker` with zero impact on date-only consumers. The shared `utcDatePrefix(date)` UTC helper should be extracted from `au-date-picker` and reused. Note: the picker component lives in `aurora-catalyst`'s `@aurora` library, not emitted by the CLI — the component work is a consumer-repo task; the CLI emits only the new `datetime-field.eta` partial that references it. Implementation notes from the spike: bind the time control with `(input)` (not `(change)`) for keyboard reliability; decide the "time changed before a date is picked" UX (disable time until a date exists, recommended); `step="1"` shows seconds except on Safari; author the `*.stories.ts` as a framework-mode follow-up.

### D7 — Audit-field convention lives in the skill, not in generator code

Investigation confirmed the CLI does NOT seed/inject the mandatory audit fields (`createdAt`/`updatedAt`/`deletedAt`). They are hand-written in each `*.aurora.yaml`, and the convention is documented in the `catalyst-schema` skill ("Mandatory Fields") in the `aurora-catalyst` repo. `TIMESTAMP_FIELDS` in `config.ts` is used only to FILTER audit fields out of forms/inputs/read-queries, never to inject them.

Consequence: there is no generator "seeding" code to fix. To uphold the post-phase-2 invariant (no field stays `type: timestamp`), the audit-field convention must change at its single source — the `catalyst-schema` skill — so audit fields are declared `type: dateTime` going forward. This collapses the "audit-field-seeding fix" into the cross-repo skill update. (The phase-2 sweep then also retypes the existing audit fields in the 64 YAMLs.)

### D8 — No DB migration

`dateTime → DataTypes.DATE` is physically the same PostgreSQL column as today's `timestamp → DataTypes.DATE`; retyping a field from `timestamp` to `dateTime` in YAML produces an identical column, so no migration is needed for the fields that move. `timestamp → BIGINT` introduces a new column type, but it has zero live columns after phase 2, so there is nothing to migrate. Hand-written o-auth flow code that depends on the column being a `Date` (e.g. `o-auth-create-token-refresh.service.ts:58` calling `refreshRow.expiresAt.getTime()`) stays safe because `expiresAt → dateTime` keeps `DataTypes.DATE`.

## Risks / Trade-offs

- **[Phase 1 and phase 2 are decoupled; `aurora-catalyst` build is red in between]** → Sequence explicitly: merge phase 1, build/publish the CLI, then run phase 2 (sweep + regen) in `aurora-catalyst`. Communicate that the consumer build is expected red until phase 2 completes. Do NOT add phase-2 regen tasks to this change.

- **[A field left as `type: timestamp` after phase 2 silently becomes `number`/`BIGINT`]** → This breaks any code reading it as a string/Date. GUARD: phase 2 must assert zero `type: timestamp` occurrences remain across the YAMLs after the sweep (a grep gate). The `timestamp → BIGINT` re-model is safe ONLY under this guarantee. The hand-written `expiresAt.getTime()` consumer is safe because `expiresAt` moves to `dateTime` (stays `DATE`), not because `timestamp` is harmless.

- **[Spartan `hlm-date-picker` may not support a time mode]** → The datetime picker (D6) is real UI work in `aurora-catalyst`'s `@aurora` library; the legacy used Material `mtx-datetimepicker`. Mitigation: spike Spartan's time capability before choosing Option A vs B; the spec is written to the control contract so the spec passes under either. Tracked as an Open Question.

- **[Editors validate YAML against the published JSON Schema 1.3, which lacks `dateTime`]** → In-editor, `type: dateTime` shows as invalid short-term (the local `aurora-1.4.json` has it, but it is not published to SchemaStore). The codegen does NOT validate property types at runtime, so generation works regardless. Accepted trade-off; publishing 1.4 is out of scope.

- **[Unknown/mistyped property types fall through silently]** → e.g. a typo `datetime` (lowercase) would not be caught; switch `default:` branches return empty/skip. Optional hardening (a runtime whitelist guard keyed on `PROPERTY_TYPE`) is noted as an Open Question, not implemented, to keep the change focused.

- **[Deferred `GraphQLTimestamp` numeric resolver + node-pg BIGINT string (D5)]** → If a numeric `timestamp` field is introduced before the follow-up lands, GraphQL serialization and BIGINT coercion are unhandled. Mitigation: there are zero such fields after phase 2; the first real numeric-timestamp field triggers the follow-up. Recorded as out-of-scope, not a silent gap.

## Migration Plan

1. **Phase 1 (this change):** implement the generator capability in `aurora-catalyst-cli`; add `datetime-field.eta`; extend `form-body.eta` dispatch, `hasDateField`, and the picker imports; migrate the `authorization-code` form template; update the `catalyst-schema` skill (cross-repo) including the audit-field convention. Build and publish the CLI.
2. **Phase 2 (downstream, NOT in this change):** in `aurora-catalyst`, sweep ~210 `type: timestamp` fields → `dateTime` across the 64 `blueprint` YAMLs (including audit fields), assert zero `timestamp` occurrences remain, regenerate affected modules, reconcile `.origin` files, and re-green the build.
3. **Rollback:** phase 1 is additive for `dateTime` and re-models a `timestamp` that has no users yet at the CLI layer (existing consumer YAMLs are migrated only in phase 2). Reverting phase 1 before phase 2 ships is a clean git revert of the CLI change. Once phase 2 has run, rollback means reverting both phases together.

## Open Questions

- ~~Datetime picker: Option A vs Option B?~~ **RESOLVED (spike): Option B — new `au-datetime-picker`** composing `hlm-date-picker` + `<input type="time" hlmInput>`; Spartan has no native time primitive. See D6.
- **"Time changed before a date is picked" UX:** disable the time input until a date exists (recommended) vs default to UTC today. Confirm during implementation.
- **Should `timestamp`'s `DASHBOARD_COLUMN_TYPES` change to a numeric column kind?** Left unchanged (no live consumer post-phase-2). Revisit when a real numeric-timestamp field appears.
- **Add a runtime property-type whitelist guard?** Deferred as optional hardening; would catch typos like lowercase `datetime` that currently fall through silently.
