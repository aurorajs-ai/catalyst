# readonly-property-semantics Specification

## Purpose

This capability defines the cross-surface contract of the `readonly: true` flag in an Aurora YAML property: the client neither instantiates nor modifies the property, and the generator emits NOTHING for it on the form (no control, no model entry, no default, no validator), while the read surfaces (list column, GraphQL output type, fragment) and the persistence column stay exactly as `nullable` / `defaultValue` dictate. It also defines the internal service payload type that keeps the backend able to write such a field atomically even though the field is absent from the public write contract. It is the structural sibling of `secret-property-type`, which does the same for a property TYPE instead of a flag.

The contract is enforced in TWO layers, because compile-time exclusion alone was MEASURED not to stop a write: the generated write contracts (DTOs, GraphQL inputs, and the internal service payload type) shape what each caller can EXPRESS, and the generated `*.field-schema.ts` carries `readonly: true` so the runtime write pipeline (`sanitizeRecord`, reached through `@ApplySchema` / `@Sanitize`) REJECTS the property when it arrives anyway. The boundary between the two layers is the handler: a payload entering from outside is rejected at runtime, while a write the backend itself performs through a generated service never crosses a decorator and keeps writing the field.

## Requirements

### Requirement: The canonical spelling of the flag is `readOnly`

The flag MUST be spelled `readOnly` — camelCase — in every layer it travels through: the Aurora YAML
property, the in-memory generator model, the emitted `*.field-schema.ts` entry, and the runtime
`FieldSchemaScalar` type. Every requirement of this capability SHALL be read with `readOnly` as the
canonical name; `readonly` is the DEPRECATED alias governed by the compatibility-window requirement
below and carries identical meaning while it is accepted.

The rename changes the NAME only. No requirement of this capability changes its meaning: the client
still neither instantiates nor modifies the property, the generator still emits nothing for it on
the form, the read surfaces and the persistence column are still untouched, the internal service
payload type is still emitted, and the write pipeline still rejects the key with a `400`.

The spelling is normative for three verifiable reasons. The official grammar `aurora-2.0.json` is a
JSON Schema, and JSON Schema — like OpenAPI and the DOM — spells the keyword `readOnly`. Every other
multi-word key in the Aurora grammar is camelCase (`maxLength`, `autoIncrement`, `defaultValue`,
`primaryKey`, `indexName`, `enumOptions`). And `readonly` collides with the TypeScript modifier, so
in the generator's own source the modifier drowns the handful of real flag accesses, which is how a
reader mistakes one for the other.

#### Scenario: A schema declaring the canonical spelling is honored

- **WHEN** a `*.module.yaml` property declares `readOnly: true`
- **THEN** the generator SHALL apply every requirement of this capability to that property

#### Scenario: The emitted field-schema entry uses the canonical spelling

- **WHEN** the field schema is emitted for a property declaring the canonical spelling
- **THEN** the emitted entry SHALL declare `readOnly: true`

#### Scenario: The runtime type declares the canonical spelling

- **WHEN** a `FieldSchemaScalar` entry declares `readOnly: true`
- **THEN** it SHALL type-check without a cast, and the write pipeline SHALL reject a payload carrying that key

### Requirement: The deprecated `readonly` spelling stays accepted in BOTH layers during the compatibility window

The old spelling MUST keep working, unchanged in effect, in the TWO layers it reaches, for the whole
duration of the compatibility window. Accepting it in the schema loader alone is NOT sufficient and
MUST NOT be implemented that way: the key travels past the YAML into every generated
`*.field-schema.ts`, and the runtime write pipeline reads it back from there. A runtime that read
only the canonical spelling would leave every project that upgrades the package without regenerating
carrying the old key in its schema files, and the write guard would STOP FIRING WITH NO ERROR — the
property would silently become writable. That is a silent loss of a write guard and it is the
failure this requirement exists to prevent.

- **Authoring layer.** The schema loader SHALL accept a property declaring the deprecated spelling,
  normalize it to the canonical one in the in-memory model, and emit exactly ONE deprecation warning
  naming the schema file, the property and the remedy. Downstream of the loader nothing SHALL read
  the deprecated name.
- **Runtime layer.** The scalar entry type SHALL declare BOTH keys, the deprecated one marked as
  such, and the write pipeline SHALL use the effective value: the canonical key when only it is
  present, the deprecated key when only it is present, and — when BOTH are present and disagree —
  the STRICTER value (`true` if EITHER spelling says `true`), never the canonical spelling
  unconditionally (a `readOnly: false` + `readonly: true` entry MUST NOT resolve to writable). The
  first use of the deprecated key alone for a given field path SHALL emit one deduplicated warning;
  a disagreement between the two spellings SHALL ALSO emit its own deduplicated warning naming the
  resolved value; repeated writes SHALL NOT re-emit either warning.
- **Rejecting the deprecated key is forbidden while the window is open.** The "reject, never discard
  in silence" rule of this capability governs CLIENT PAYLOADS. A schema authored or generated before
  the rename is not a client payload, and failing it would break every un-regenerated consumer at
  boot instead of warning them.
- **Both spellings on one property is an error.** A property declaring both SHALL fail at schema
  load time naming the file and the property, because choosing a winner would silently change the
  declared contract.

The window SHALL close on the next MAJOR of both artifacts — the runtime package and the CLI — and
never on a minor or a patch. Its closing date SHALL be recorded in the write-pipeline documentation,
in the Aurora schema authoring reference and in the official grammar's key description, so a reader
finds it without reading a changelog.

#### Scenario: A schema declaring the deprecated spelling still generates the same output

- **WHEN** a `*.module.yaml` property declares `readonly: true`
- **THEN** the generated artifacts SHALL be identical to those generated from the canonical spelling, except for the emitted entry key, which SHALL be the canonical one
- **AND** exactly one deprecation warning SHALL name the schema file and the property

#### Scenario: An un-regenerated field schema keeps its write guard

- **WHEN** the write pipeline processes a payload carrying a key whose field-schema entry declares the DEPRECATED `readonly: true` and no canonical key
- **THEN** the write SHALL be rejected with a `400 BadRequest` naming that field, exactly as for the canonical key
- **AND** one deduplicated warning SHALL name that field as using a deprecated key

#### Scenario: The deprecation warning does not repeat per write

- **WHEN** the same deprecated entry is processed on many consecutive writes
- **THEN** the warning SHALL be emitted once for that field path, not once per write

#### Scenario: A schema declaring both spellings on one property fails to load

- **WHEN** `catalyst generate` loads a schema whose property declares both `readOnly` and `readonly`
- **THEN** the run SHALL fail with an error naming the schema file and the property
- **AND** no file SHALL be written

#### Scenario: Both spellings present and disagreeing fail closed

- **WHEN** the write pipeline processes an entry declaring `readOnly: false` and the deprecated `readonly: true`
- **THEN** the effective value SHALL be `true`
- **AND** one deduplicated warning SHALL name the field path and the resolved value

#### Scenario: A schema declaring neither spelling is unaffected

- **WHEN** a property declares neither key
- **THEN** every generated artifact and every runtime behavior SHALL be exactly as before this change

### Requirement: `readonly: true` means the client neither instantiates nor modifies the property

The generator MUST treat a property declaring `readonly: true` as non-instantiable and non-modifiable by any client: the property SHALL be absent from every generated write contract (create input, update inputs, their DTOs) and from every part of the generated form (rendered control, model entry, initial value, validators). The flag is the single switch for that intent — no second flag, and no per-surface opt-out. A field whose value is produced by the database (column default, trigger, procedure) or mutated exclusively by backend flows and explicit API actions is exactly what the flag declares.

Absence from the generated write contracts is NECESSARY BUT NOT SUFFICIENT to prevent a write, and this requirement MUST NOT be read as if it were. It was MEASURED that a REST DTO in this backend is a compile-time-only type with no runtime effect: there is no global `ValidationPipe` anywhere in `backend/src` (no `useGlobalPipes`, no `APP_PIPE`, no `whitelist` / `forbidNonWhitelisted`), and the generated create DTO carries zero `class-validator` decorators — only `@ApiProperty`, which is Swagger metadata. A property excluded from the DTO therefore still reaches the repository intact. The flag is consequently enforced at RUNTIME as well, through the generated `*.field-schema.ts` entry and the write pipeline that reads it — see the runtime requirements below.

The flag SHALL NOT change any read surface and SHALL NOT change the persistence column: those remain governed by the property's own `nullable`, `defaultValue`, `type` and `index` declarations.

#### Scenario: A readonly property disappears from every write and form surface

- **WHEN** the generator processes an aggregate with a property declaring `readonly: true`
- **THEN** the property SHALL be absent from the create input, from both update inputs, from the create and update DTOs, from the form template, from the form model and from the form validators
- **AND** the property SHALL still be present in the GraphQL output type, in the generated list columns and in the Drizzle column definition

#### Scenario: Creating a record omits the readonly field and the database default applies

- **WHEN** a record of an aggregate whose non-nullable enum property `status` is declared `readonly: true` with `defaultValue: PENDING` is created through the generated create endpoint
- **THEN** the request SHALL be accepted without any `status` key
- **AND** the persisted row SHALL carry the column default `PENDING`

### Requirement: A readonly property is not rendered in the generated form

The generated form MUST NOT emit any markup for a property declaring `readonly: true`: no `<hlm-field>` wrapper, no label, no control, no relationship dispatch, no field error slot. The exclusion SHALL apply to both the standalone form component and the embed form component, and SHALL happen BEFORE the tab/group grouping and the dispatch step, so the property participates in no part of the layout.

A readonly property SHALL NOT count toward the visible field list the grid layout consumes to size columns, nor toward the per-tab field list — same treatment `widget.isDetailHidden` already receives. The generator emits a UNIFORM 12-column grid (no compact/medium/full tiers — `property-width.ts`): each visible field's column span is resolved by `resolveFieldSpan`, and `applyAutoExpand` fills the last row's remainder by widening the last field. Because the readonly property is filtered out of the visible field list before that list is built, it contributes no span and plays no part in the row-wrap or last-row auto-expand accounting.

The generator MUST NOT emit any substitute rendering for the field either — no disabled control, no read-only input, no badge and no label chip. Displaying the value is the consumer's hand-written concern.

#### Scenario: Readonly field renders no markup

- **WHEN** the form body is emitted for an aggregate with a property declaring `readonly: true`
- **THEN** the emitted template SHALL contain no `<hlm-field>`, control, label or error slot for that property
- **AND** it SHALL contain no disabled or read-only substitute control, and no badge, for that property

#### Scenario: Readonly field excluded from the span and auto-expand accounting

- **WHEN** an aggregate has 7 form-eligible properties of which 3 declare `readonly: true`
- **THEN** the visible field list used to resolve column spans and the final-row auto-expand SHALL contain only the remaining 4 properties

#### Scenario: Embed form applies the same exclusion

- **WHEN** the embed form component is emitted for an aggregate with a readonly property
- **THEN** the readonly property SHALL be absent from its template, its model and its validators, exactly as in the standalone form

### Requirement: A readonly property is absent from the form model and the emitted payload

The generated form model MUST NOT declare a control for a property with `readonly: true`: the property SHALL be absent from the model's type declaration, from its initializer, and therefore from the object the form emits on `save`. The emitted payload SHALL OMIT the key entirely; it MUST NOT carry the key with a `null`, `undefined` or empty-string value.

Omitting the key is normative, not cosmetic. The backend's `@ApplySchema` skips a field that is ABSENT from the payload and enforces `nullable: false` only when the key is present, so an omitted key is accepted and reaches the persistence layer without the field, whereas an explicit `null` is rejected with a `400 BadRequest` type error. A form that sent `null` would fail even if the transport allowed the key through.

#### Scenario: Readonly field absent from model type and initializer

- **WHEN** the form component is emitted for an aggregate with a property declaring `readonly: true`
- **THEN** the model type SHALL NOT declare that property
- **AND** the model initializer SHALL NOT assign it any value

#### Scenario: Save payload omits the key rather than sending null

- **WHEN** the generated form emits its `save` payload for an aggregate with a readonly property
- **THEN** the payload object SHALL NOT contain that property as a key

#### Scenario: An explicit null for a non-nullable readonly field is rejected server-side

- **WHEN** a create payload carries the readonly non-nullable property explicitly set to `null`
- **THEN** the request SHALL be rejected with a `400 BadRequest` type error
- **AND** the same request with the key omitted SHALL be accepted

### Requirement: A readonly property carries no validators anywhere in the form

The generator MUST NOT emit any validator for a property declaring `readonly: true` — not `required`, not `maxLength`, not `minLength`, not the many-to-many minimum-length rule, none. This holds for both validator dialects the generator emits (the Signal Forms schema-callback statements and the classic `Validators.*` list).

The two derived markers of requiredness SHALL exclude readonly properties as well, so predicate and markers stay in lockstep: the visual asterisk on the label and the `aria-required="true"` attribute on the control. The effective predicate for "this field is required" becomes `property.nullable === false && property.type !== 'boolean' && !property.readonly`.

#### Scenario: Non-nullable readonly property emits no required validator

- **WHEN** validators are computed for a property with `nullable: false` and `readonly: true`
- **THEN** the emitted validator list SHALL be empty

#### Scenario: Length-bearing readonly property emits no length validator

- **WHEN** validators are computed for a `varchar` property with `maxLength: 36` and `readonly: true`
- **THEN** the emitted validator list SHALL be empty

#### Scenario: No orphan validator can survive a hand-removed control

- **WHEN** an aggregate declares a property `readonly: true` and the form is regenerated
- **THEN** the emitted form SHALL contain neither a control nor a validator for that property, so no validator can gate submit on a value no control can supply

### Requirement: Readonly does not alter read surfaces or the persistence column

A property declaring `readonly: true` MUST keep appearing on every read surface and in persistence exactly as it would without the flag: the GraphQL output type field (with its `!` derived from `nullable`), the generated list column, the read fragment selection, the generated `*.field-schema.ts` entry (which gains a `readonly: true` key consumed by the WRITE pipeline only, per the runtime requirements below), and the Drizzle column (with `.notNull()` / `.default(...)` derived from `nullable` / `defaultValue`).

An informative lifecycle field is meant to be READ everywhere; only writing it from the client is forbidden.

#### Scenario: Output type keeps the non-null marker

- **WHEN** the SDL is emitted for an aggregate whose readonly property declares `nullable: false`
- **THEN** the aggregate output type SHALL expose the field as non-null

#### Scenario: List column is still generated

- **WHEN** the list columns file is emitted for an aggregate with a readonly property
- **THEN** a column for that property SHALL be emitted

#### Scenario: Drizzle column is unaffected by the flag

- **WHEN** the Drizzle schema is emitted for a readonly property with `nullable: false` and `defaultValue: PENDING`
- **THEN** the column SHALL carry `.notNull()` and the declared default, identical to the same property without the flag

### Requirement: Readonly properties stay excluded from the public write contract

The generator MUST exclude every property declaring `readonly: true` from the create input, from the update-by-id input, from the bulk update input, and from the create and update DTOs. Exclusion — not "optional" — is the contract: a readonly field is never accepted from a client, so the public schema does not advertise it as writable.

Because the TypeScript aggregate types in `@api/graphql` are generated FROM the SDL, this exclusion necessarily removes the field from the TypeScript input types as well; a field cannot exist in the TypeScript type and not in the SDL. That consequence is what the internal service payload type below exists to absorb.

Exclusion governs the SHAPE of the public contract, not the runtime outcome. MEASURED against the real create handler: `handler.main({ ...validFields, status: 'DONE' }, meta)` handed `{ ..., "status": "DONE" }` to the repository, and `handler.main({ ...validFields, bogusField: 'x' }, meta)` handed `{ ..., "bogusField": "x" }` through with no exception — a key present in NEITHER the DTO NOR the field schema survives intact. So this requirement is the compile-time half of the contract only; the runtime half is the rejection requirement below, and neither half substitutes for the other.

#### Scenario: Readonly field absent from create and update inputs

- **WHEN** the SDL is emitted for an aggregate with a readonly property
- **THEN** neither the create input nor either update input SHALL declare that field

#### Scenario: Readonly field absent from the write DTOs

- **WHEN** the create and update DTOs are emitted for an aggregate with a readonly property
- **THEN** neither DTO SHALL declare that property

### Requirement: An internal service payload type widens the public input with the readonly fields

The generator MUST emit, for every aggregate declaring at least one `readonly: true` property, an internal payload type per write shape, defined as the public input type intersected with an object that declares each readonly property as OPTIONAL and typed as its aggregate type (the SDL-derived enum type for an enum property, so an enum member remains assignable). One type per distinct input shape: the create shape (shared by create and upsert), the update-by-id shape, and the bulk update shape (shared by bulk update and update-and-increment).

The generated write SERVICES SHALL type their payload parameter with the internal type. Handlers, resolvers and controllers SHALL keep receiving the narrower public input, which is assignable to the wider internal type. Backend flows that write a readonly field alongside other fields SHALL therefore keep doing so in a SINGLE write — no second update call, no second audit entry.

For an aggregate with no `readonly: true` property the generator MUST NOT emit the type at all, and the services SHALL keep their public input type unchanged.

The type SHALL be reachable from the module's public barrel so a cross-module cascade can name it, and the barrel re-export MUST be type-only so it adds no runtime require to the barrel graph (per HR-BARRELS-001).

#### Scenario: Internal type widens the update-by-id input

- **WHEN** the generator emits backend artifacts for an aggregate declaring a readonly enum property `status` and a readonly `varchar` property `code`
- **THEN** it SHALL emit an update-by-id payload type equal to the update-by-id input intersected with `{ status?: <AggregateStatusEnum>; code?: string }`
- **AND** the update-by-id service SHALL type its payload parameter with that type

#### Scenario: Cascade write stays atomic

- **WHEN** a backend flow calls the update-by-id service with an object literal that carries the readonly field together with other fields
- **THEN** the call SHALL type-check
- **AND** the readonly field SHALL be persisted in the same write as the other fields

#### Scenario: Public transports keep the narrow input

- **WHEN** a resolver or controller for a write operation is emitted for the same aggregate
- **THEN** its declared input type SHALL remain the public create/update input, without the readonly fields

#### Scenario: Aggregate without readonly properties emits no internal type

- **WHEN** the generator emits backend artifacts for an aggregate with no `readonly: true` property
- **THEN** no internal payload type SHALL be emitted
- **AND** every write service SHALL keep typing its payload with the public create/update input

#### Scenario: A readonly `relationship`-typed property is excluded from the intersection, not mapped

A property declaring `type: relationship` (the canonical many-to-many shape) that ALSO declares
`readonly: true` MUST NOT be included in the internal payload type's intersection, and MUST NOT by
itself trigger emission of the payload-types file. There is no validated use case for a readonly
many-to-many, and its payload shape would be `<singular>Ids: string[]` — the write-key sibling entry
— not a scalar the intersection can express alongside the other readonly fields.

- **WHEN** the generator computes the readonly properties of an aggregate that declares a
  `relationship`-typed property with `readonly: true`
- **THEN** that property SHALL be excluded from the internal payload type's intersection
- **AND** if it is the ONLY property declaring `readonly: true`, no internal payload type SHALL be
  emitted at all
- **AND** the generator SHALL NOT throw (design.md D18: this is a filter, not a type mapping — `DTO_TYPES` has no `relationship` entry)

### Requirement: The generated field schema declares `readonly: true` for a readonly property

The generator MUST emit `readOnly: true` on the generated `*.field-schema.ts` entry of every
property declaring the flag in the YAML — under either spelling, since the loader normalizes the
deprecated one — alongside the entry's existing canonical keys (`name`, `type`, `nullable`,
`maxLength`, `enumOptions`, `decimals`, `rules`). The key SHALL be emitted ONLY when the flag is
present and `true`; a property without the flag SHALL keep its entry exactly as it is emitted today,
with no `readOnly` key at all. The generator SHALL NEVER emit the deprecated `readonly` key: newly
generated code uses the canonical spelling only, and the deprecated key survives solely in files
generated before the rename.

The field schema is the declaration the backend reads on EVERY write (`@ApplySchema` / `@Sanitize` →
`sanitizeRecord`), so emitting the flag there is what turns a compile-time intent into a runtime
rule. Emission SHALL apply to scalar entries only: a `relation` entry never carries the flag, because
relationship membership is governed by its own mechanisms (the write-key sibling entry and its
`rules`).

#### Scenario: Readonly scalar property emits the key in its field-schema entry

- **WHEN** the field schema is emitted for a property declaring `{ name: 'status', type: 'enum', nullable: false, readOnly: true }`
- **THEN** the emitted entry SHALL declare `readOnly: true` in addition to its `name`, `type`, `nullable` and `enumOptions` keys

#### Scenario: The deprecated spelling in the YAML still emits the canonical key

- **WHEN** the field schema is emitted for a property declaring the deprecated `readonly: true` in its YAML
- **THEN** the emitted entry SHALL declare `readOnly: true`, never `readonly: true`

#### Scenario: Non-readonly property emits no readonly key

- **WHEN** the field schema is emitted for a property that does not declare the flag
- **THEN** the emitted entry SHALL NOT contain a `readOnly` key and SHALL NOT contain a `readonly` key

#### Scenario: Relation entries never carry the flag

- **WHEN** the field schema is emitted for an aggregate whose readonly property also declares a `relationship` block
- **THEN** the additional `relation` entry SHALL NOT declare `readOnly`, while the scalar FK entry SHALL declare it

### Requirement: A client write carrying a readonly property is rejected at runtime

The write pipeline MUST REJECT a payload that carries a key whose field-schema entry declares `readonly: true`, instead of validating it, sanitizing it, or silently dropping it. For each such entry whose `name` is PRESENT in the payload, `sanitizeRecord` SHALL push an error into the same `errorSink` the type handlers already use and SHALL SKIP that entry's `handler.validate` and `handler.sanitize`; the accumulated errors SHALL surface through the single `400 BadRequest` the pipeline already throws at the root call, in the established `{"message":["<field>: <reason>"], …}` shape.

Rejecting rather than silently dropping is normative, not a stylistic preference. GraphQL ALREADY rejects such a field — it is absent from the generated input type, so sending it is an unknown-field validation error — and a silent drop on REST would leave REST permissive while GraphQL stays strict, which is exactly the incoherence this contract removes. Rejection aligns both transports on one answer: the write is refused.

The message SHALL be composed by a shared helper living in the same module as `buildUnregisteredTypeErrorMessage`, so the wording of the pipeline's own errors cannot drift between call sites, and SHALL follow the established `${fieldName}: <reason>` shape, with the same dot-path (`user.status`, `roles[1].status`) the rest of the pipeline already produces for nested entries.

#### Scenario: Create payload carrying the readonly key is rejected

- **WHEN** a create payload carries a key whose field-schema entry declares `readonly: true`
- **THEN** the request SHALL be rejected with a `400 BadRequest` naming that field
- **AND** no value for that field SHALL reach the repository

#### Scenario: Update payload carrying the readonly key is rejected

- **WHEN** an update payload carries a key whose field-schema entry declares `readonly: true`
- **THEN** the request SHALL be rejected with a `400 BadRequest` naming that field
- **AND** the persisted row SHALL keep its previous value for that field

#### Scenario: Payload omitting the readonly key is still accepted

- **WHEN** a create or update payload omits every readonly key
- **THEN** the request SHALL be accepted exactly as before this capability existed

#### Scenario: The field is rejected, never dropped

- **WHEN** a payload carries a readonly key with a valid value for its declared type
- **THEN** the pipeline SHALL NOT return a sanitized payload with the key removed
- **AND** it SHALL raise the validation error instead

#### Scenario: Nested readonly field reports its dot-path

- **WHEN** a payload carries a readonly key inside a `relation` entry with `cardinality: 'many'` (for example `positions[1].status`)
- **THEN** the error message SHALL name the field with that dot-path, including the array index

### Requirement: Runtime rejection behaves coherently over REST and GraphQL

Both transports the generated module exposes MUST refuse a client write that carries a readonly property, so no transport becomes a permissive back door around the other's strictness. GraphQL refuses EARLIER — the field is absent from the generated input type, so the operation fails query validation and never reaches the pipeline — while REST reaches `sanitizeRecord` and is refused there with `400 BadRequest`. The error SHAPE differs by transport (a GraphQL validation error versus the pipeline's `400`); what SHALL be identical is the outcome: the write does not happen and no readonly value is persisted.

Transport parity is the reason the enforcement point is the field schema and not a REST-only guard: one declaration governs every write path that goes through a handler, present and future.

#### Scenario: REST create carrying the field is refused

- **WHEN** a REST create request carries the readonly property in its JSON body
- **THEN** the response SHALL be `400 BadRequest`
- **AND** no row SHALL be persisted with the submitted value

#### Scenario: GraphQL mutation carrying the field is refused

- **WHEN** a GraphQL create or update mutation declares the readonly property in its input object
- **THEN** the operation SHALL fail validation because the field does not exist on the input type
- **AND** no resolver SHALL execute

#### Scenario: Neither transport is more permissive than the other

- **WHEN** the same readonly property is submitted over REST and over GraphQL
- **THEN** neither transport SHALL persist the submitted value

### Requirement: Runtime enforcement never fires on the read path

The enforcement MUST be confined to the WRITE path, so a readonly property stays fully readable everywhere. The `readonly` branch SHALL live exclusively inside `sanitizeRecord`, whose only consumers are the `@Sanitize` decorator (and `@ApplySchema`, which composes it) and its own recursion. The READ direction runs a DIFFERENT function, `formatRecordInPlace` in `format-record.functions.ts`, which SHALL NOT gain any `readonly` branch.

Consequently a `readonly: true` entry SHALL keep being formatted and returned on every read surface — detail query, list query, and the entity a write operation returns — with no error and no masking. Masking is what `type: 'secret'` and `type: 'password'` are for; `readonly` is orthogonal to it.

#### Scenario: Read handler returns the readonly field

- **WHEN** a find-by-id or paginate handler decorated with `@Format` returns a record whose schema declares a readonly entry
- **THEN** the response SHALL include that field with its persisted value
- **AND** no validation error SHALL be raised

#### Scenario: Format pipeline carries no readonly branch

- **WHEN** `formatRecordInPlace` processes a schema entry declaring `readonly: true`
- **THEN** it SHALL behave exactly as it does for the same entry without the flag

#### Scenario: A write operation still returns the entity including the readonly field

- **WHEN** a create or update handler decorated with `@ApplySchema` completes successfully with the readonly key omitted from the payload
- **THEN** the returned entity SHALL include the readonly field with the value the database produced

### Requirement: Runtime enforcement never fires for server-side service calls

The enforcement MUST NOT block a write the backend itself performs, so the boundary it defends is the HANDLER, not the aggregate. `@ApplySchema` decorates HANDLERS ONLY — verified: zero occurrences in any `backend/src/**/*.service.ts` — and the backend's own lifecycle cascades call the generated SERVICE directly (for example `production-planning-provision-production-order-header.handler.ts:71` → `this.updateByIdService.main({ id, status: targetStatus }, …)`). Those calls therefore bypass `sanitizeRecord` entirely and SHALL keep writing the readonly field, in a SINGLE write together with the rest of the payload.

This is not a lucky coincidence: it is the pre-existing handler/service separation being put to use. The two layers of the contract meet exactly there — the internal service payload type (compile time) keeps the backend able to EXPRESS the write, and the field-schema rejection (runtime) keeps any client from reaching it. Nothing SHALL move the enforcement down into the services, and no generated service SHALL be decorated with `@ApplySchema` or `@Sanitize` to "make it consistent".

#### Scenario: Cascade write through the service persists the readonly field

- **WHEN** a backend flow calls the generated update-by-id service with an object literal carrying the readonly field alongside other fields
- **THEN** the write SHALL succeed
- **AND** the readonly field SHALL be persisted in the same write, producing a single audit entry

#### Scenario: The same payload entering through the handler is rejected

- **WHEN** the identical object is submitted to the corresponding update handler as a client payload
- **THEN** it SHALL be rejected with a `400 BadRequest`

#### Scenario: No generated service carries a schema decorator

- **WHEN** the generated write services are emitted for an aggregate declaring a readonly property
- **THEN** none of them SHALL be decorated with `@ApplySchema` or `@Sanitize`
