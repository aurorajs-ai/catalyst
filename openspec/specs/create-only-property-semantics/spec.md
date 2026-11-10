# create-only-property-semantics Specification

## Purpose

This capability defines the cross-surface contract of the `createOnly: true` flag: what the
generator emits and does not emit on each surface (create vs update inputs and DTOs, the generated
form in `new` vs `edit` mode, the emitted save payload, the `*.field-schema.ts` entry), the
operation-aware runtime rejection, and the mutual exclusion with `readOnly`. It is the structural
sibling of `readonly-property-semantics`.

## Requirements

### Requirement: `createOnly: true` means the client instantiates the property once and never modifies it

The generator MUST treat a property declaring `createOnly: true` as instantiable by the client at
creation time and immutable afterwards. The property SHALL be PRESENT in every create write contract
(the create input, the create-many input, and their DTOs) and ABSENT from every update write
contract (the update-by-id input, the bulk update input, and their DTOs). The flag is the single
switch for that intent — no second flag and no per-surface opt-out.

`createOnly` SHALL NOT change any read surface and SHALL NOT change the persistence column: those
remain governed by the property's own `nullable`, `defaultValue`, `type` and `index` declarations,
exactly as without the flag.

The flag expresses a DOMAIN INVARIANT fixed at creation. It is NOT the mechanism for a UI-only lock
(that is `widget`), for a system-computed value the client never supplies (that is `readOnly`), or
for a freeze conditioned on a record's state or on a state machine (those stay hand-written, because
no declaration in the YAML can see the record).

#### Scenario: The property is present in create contracts and absent from update contracts

- **WHEN** the generator processes an aggregate with a property declaring `createOnly: true`
- **THEN** the property SHALL be present in the create input, in the create-many input and in the create DTO
- **AND** the property SHALL be absent from the update-by-id input, from the bulk update input and from both update DTOs

#### Scenario: Read surfaces and the persistence column are unaffected

- **WHEN** the generator emits the output type, the list columns, the read fragment and the Drizzle column for a `createOnly` property
- **THEN** each SHALL be emitted exactly as it would be without the flag

#### Scenario: Creating a record supplies the value

- **WHEN** a create request carries the `createOnly` property with a valid value
- **THEN** the request SHALL be accepted
- **AND** the persisted row SHALL carry the submitted value

### Requirement: The generated field schema declares `createOnly: true` for a create-only property

The generator MUST emit `createOnly: true` on the generated `*.field-schema.ts` entry of every
property declaring `createOnly: true` in the YAML, alongside the entry's existing canonical keys. The
key SHALL be emitted ONLY when the flag is present and `true`; a property without the flag SHALL
keep its entry exactly as emitted today, with no `createOnly` key at all. Emission SHALL apply to
scalar entries only: a `relation` entry never carries the flag.

The field schema is the declaration the backend reads on EVERY write, so emitting the flag there is
what turns a compile-time intent into a runtime rule. Excluding the property from the update write
contracts is NECESSARY BUT NOT SUFFICIENT: it was MEASURED for `readOnly` that a REST DTO in this
backend is a compile-time-only type with no runtime effect, so a property excluded from the DTO
still reaches the repository intact.

#### Scenario: Create-only scalar property emits the key in its field-schema entry

- **WHEN** the field schema is emitted for a property declaring `{ name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true }`
- **THEN** the emitted entry SHALL declare `createOnly: true` in addition to its `name`, `type`, `nullable` and `maxLength` keys

#### Scenario: Property without the flag emits no key

- **WHEN** the field schema is emitted for a property that does not declare the flag
- **THEN** the emitted entry SHALL NOT contain a `createOnly` key

#### Scenario: Relation entries never carry the flag

- **WHEN** the field schema is emitted for an aggregate whose `createOnly` property also declares a `many-to-one` `relationship` block
- **THEN** the scalar FK entry SHALL declare `createOnly: true`
- **AND** the additional `relation` entry SHALL NOT declare it

### Requirement: An update carrying a create-only property is rejected at runtime

The write pipeline MUST REJECT an UPDATE payload that carries a key whose field-schema entry
declares `createOnly: true`, instead of validating it, sanitizing it, or silently dropping it. The
same key arriving in a CREATE payload SHALL be accepted and written. The rejection SHALL use the
same `errorSink` accumulation, the same single `400 BadRequest` raised at the root call, and the
same `${fieldName}: <reason>` message shape with the established dot-path that the `readOnly`
rejection already uses, and its message SHALL be produced by a helper declared beside the existing
pipeline-message helpers so the wording cannot drift between call sites.

Rejecting rather than silently dropping is normative, not stylistic, for the reason already fixed
for `readOnly`: GraphQL ALREADY rejects the field on an update (it is absent from the generated
update input type, so sending it is an unknown-field validation error), so a silent drop on REST
would leave REST permissive while GraphQL stays strict. Rejection aligns both transports on one
answer. A silent drop is also indistinguishable from a bug: a `400` naming the field tells the
integrator what they did wrong, which a drop destroys.

#### Scenario: Update payload carrying the key is rejected

- **WHEN** an update payload carries a key whose field-schema entry declares `createOnly: true`
- **THEN** the request SHALL be rejected with a `400 BadRequest` naming that field
- **AND** the persisted row SHALL keep its previous value for that field

#### Scenario: Create payload carrying the key is accepted

- **WHEN** a create payload carries the same key with a valid value
- **THEN** the request SHALL be accepted
- **AND** the value SHALL reach the repository

#### Scenario: The field is rejected, never dropped

- **WHEN** an update payload carries a `createOnly` key with a value valid for its declared type
- **THEN** the pipeline SHALL NOT return a sanitized payload with the key removed
- **AND** it SHALL raise the validation error instead

#### Scenario: Nested create-only field reports its dot-path

- **WHEN** an update payload carries a `createOnly` key inside a `relation` entry with `cardinality: 'many'` (for example `positions[1].code`)
- **THEN** the error message SHALL name the field with that dot-path, including the array index

#### Scenario: The read direction is untouched

- **WHEN** the read pipeline processes a record whose schema declares a `createOnly` entry
- **THEN** it SHALL format and return the value exactly as for the same entry without the flag
- **AND** no error SHALL be raised

### Requirement: Every generated write handler declares its own operation explicitly

The generator MUST declare the write operation on EVERY generated handler that carries a schema
decorator, so the runtime can tell an update from a create without inferring it. The create and
create-many handlers SHALL declare the create operation; the update-by-id and bulk update handlers
SHALL declare the update operation; the upsert handler SHALL declare the UPDATE operation. No
generated handler SHALL rely on a default, and no emission SHALL be conditional on whether the
aggregate declares a `createOnly` property.

Declaring it unconditionally is what makes the guarantee's scope match the recursion the runtime
performs. It was MEASURED that the declared operation has exactly ONE effect in the write pipeline —
the `createOnly` rejection — and that the pipeline forwards the SAME value into the relation
recursion at every level without recomputing it. A gate that reads only the aggregate's OWN
properties therefore cannot cover a parent whose RELATED aggregate declares the flag: that parent
was emitted as a create and accepted the child's frozen key on an update through the parent, while
the child's own update rejected it. Declaring the operation always removes the asymmetry by
construction, and for an aggregate with no `createOnly` at any depth it is behaviour-identical,
because the only branch that reads the value never fires.

The guarantee therefore covers a frozen key at ANY depth reachable from the decorated handler's
schema, not only the keys of the aggregate the handler belongs to.

The upsert handler declares the UPDATE operation because its payload type IS the update-by-id
input — the same type the update-by-id handler takes — and that type omits every `createOnly`
property on every surface that generates it. Declaring update makes the runtime agree with the
contract already published instead of contradicting it. The consequence SHALL be documented, not
hidden: a frozen key is set through a CREATE and never through the upsert path, which is not a new
restriction, because the upsert's own input type already omitted the key. Whether row existence
should decide the operation instead is a question only the persistence layer can answer, and it is
out of scope here.

This does not collide with the requirement that generation is REFUSED when an aggregate declares a
`createOnly` property and does not exclude `upsert`: that refusal inspects the aggregate's OWN
properties, so an upsert handler never coexists with a frozen key of its own aggregate. The case the
declared operation covers is the one the refusal cannot see — a frozen key reached through a
RELATION of the aggregate being upserted.

Backend writes performed through a generated SERVICE never cross a handler decorator and therefore
never cross this rejection; the boundary the flag defends is the HANDLER, exactly as for `readOnly`.
No generated service SHALL be decorated to "make it consistent".

#### Scenario: Update handlers declare the update operation

- **WHEN** the update-by-id handler and the bulk update handler are emitted for any aggregate
- **THEN** each SHALL declare the update operation on its schema decorator

#### Scenario: Create handlers declare the create operation explicitly

- **WHEN** the create and create-many handlers are emitted for any aggregate
- **THEN** each SHALL declare the create operation on its schema decorator, explicitly rather than by
  omission

#### Scenario: The upsert handler declares the update operation

- **WHEN** the upsert handler is emitted for any aggregate
- **THEN** it SHALL declare the update operation on its schema decorator

#### Scenario: An aggregate with no create-only property declares the operations anyway

- **WHEN** the write handlers are emitted for an aggregate that declares no `createOnly` property
- **THEN** each SHALL still declare its operation
- **AND** the runtime behaviour SHALL be identical to the behaviour before this requirement existed,
  because no schema entry carries the flag the operation gates

#### Scenario: A frozen key in a related aggregate is rejected on an update through the parent

- **WHEN** an update payload reaches the update-by-id handler of a parent aggregate that declares no
  `createOnly` property of its own, and that payload carries, inside a relation key, a field whose
  target schema entry declares `createOnly: true`
- **THEN** the request SHALL be rejected with a `400 BadRequest` naming that field with its dot-path
- **AND** the rejection SHALL NOT depend on whether the parent aggregate declares any `createOnly`
  property

#### Scenario: A frozen key cannot be set through the upsert path

- **WHEN** a payload reaches the upsert handler carrying a key whose schema entry declares
  `createOnly: true`, at any depth
- **THEN** the request SHALL be rejected, on the INSERT half of the upsert as on the update half
- **AND** the documented way to populate that key SHALL be the create operation

#### Scenario: Additional-API handlers declare no operation at all

- **WHEN** an additional-api handler is emitted for the same aggregate
- **THEN** it carries no `@ApplySchema` or `@Sanitize` decorator, so the write pipeline does not run
  for it and no operation applies

#### Scenario: A backend cascade through a service still writes the field

- **WHEN** a backend flow calls a generated update service with an object literal carrying the
  `createOnly` field
- **THEN** the write SHALL succeed, because the service carries no schema decorator

### Requirement: The generated form locks a create-only property in edit mode and omits it from the edit payload

The generated form MUST render and validate a `createOnly` property normally in `new` mode — the
control, the model entry, the initial value and every validator the property would otherwise carry,
including `required` when `nullable: false`. In `edit` mode the SAME form SHALL disable the control
and SHALL OMIT the property's key from the payload it emits on save.

Disabling SHALL be expressed with the form library's `disabled()` primitive, not with a read-only
attribute: it was MEASURED in this project that the read-only marker is silently dropped on
non-native controls, which would leave the field editable with no error.

Omitting the key is normative, not cosmetic: the update input no longer declares the field, so a
payload that still carried it would fail GraphQL validation, and over REST it would raise the
runtime rejection above. The payload SHALL omit the key entirely; it MUST NOT carry the key with a
`null`, `undefined` or empty-string value.

The exclusion SHALL apply to the standalone form component and to the embed form component alike.

#### Scenario: New mode renders and validates the control

- **WHEN** the generated form is rendered in `new` mode for an aggregate with a non-nullable `createOnly` property
- **THEN** the control SHALL be rendered and enabled
- **AND** its `required` validator and its required marker SHALL be present

#### Scenario: Edit mode disables the control

- **WHEN** the same form is rendered in `edit` mode
- **THEN** the control SHALL be disabled through the form library's `disabled()` primitive
- **AND** the current value SHALL still be displayed

#### Scenario: Edit-mode payload omits the key

- **WHEN** the form emits its `save` payload in `edit` mode
- **THEN** the payload object SHALL NOT contain the `createOnly` property as a key

#### Scenario: New-mode payload carries the key

- **WHEN** the form emits its `save` payload in `new` mode
- **THEN** the payload object SHALL contain the `createOnly` property with the value the user supplied

#### Scenario: Embed form applies the same behavior

- **WHEN** the embed form component is emitted for the same aggregate
- **THEN** it SHALL disable the property in `edit` mode and omit its key from the emitted payload, exactly as the standalone form

### Requirement: `readOnly` and `createOnly` on the same property fail at schema load time

The schema loader MUST REJECT a property that declares both `readOnly: true` and `createOnly: true`,
with an actionable error naming the schema file and the property, BEFORE any file is generated. The
two states are mutually exclusive by definition — `readOnly` means the client never writes the
property, `createOnly` means the client writes it exactly once — so picking a winner would silently
change the contract the author declared.

#### Scenario: Both flags on one property abort the run

- **WHEN** `catalyst generate` loads a schema whose property declares `readOnly: true` and `createOnly: true`
- **THEN** the run SHALL fail with an error naming the schema file and the property
- **AND** no file SHALL be written

#### Scenario: The two flags on different properties are valid

- **WHEN** an aggregate declares one property `readOnly: true` and a different property `createOnly: true`
- **THEN** generation SHALL proceed and each property SHALL follow its own contract

### Requirement: Generation is refused when upsert cannot honor a create-only property

The generator MUST FAIL at generation time, with an actionable message, when an aggregate declares
at least one `createOnly` property and does not exclude `upsert` from every layer it has in its
`excludedOperations` — either as the plain string `upsert` or as a layer-qualified entry (or union of
entries) listing all of its layers. A partial exclusion of `upsert` leaves part of its surface emitted
and does NOT satisfy this requirement. It was MEASURED that the generated upsert handler types its
payload with the UPDATE-BY-ID input; removing a `createOnly` key from that input would leave upsert
structurally unable to set the field on the INSERT half of its own operation, and a generator that
emitted that silently would produce a module whose upsert can never populate a non-nullable
create-only column.

Failing loudly is the contract until upsert is given a create-shaped input. The message SHALL name
the aggregate, the offending property, and the remedy (add `upsert` to `excludedOperations`, or drop
the flag).

#### Scenario: Create-only with upsert enabled aborts the run

- **WHEN** `catalyst generate` processes an aggregate that declares a `createOnly` property and does not exclude the `upsert` operation
- **THEN** the run SHALL fail naming the aggregate, the property and the remedy
- **AND** no file SHALL be written

#### Scenario: Create-only with upsert excluded generates normally

- **WHEN** the same aggregate lists `upsert` in `excludedOperations`
- **THEN** generation SHALL proceed and no upsert artifact SHALL be emitted

#### Scenario: Create-only with upsert only partially excluded aborts the run

- **WHEN** the same aggregate lists `{ operation: upsert, layers: [api] }` in `excludedOperations` and nothing else for `upsert`
- **THEN** the run SHALL fail with the same message as when `upsert` is not excluded
- **AND** no file SHALL be written

#### Scenario: Create-only with upsert excluded from every layer by a qualified entry generates normally

- **WHEN** the same aggregate lists `{ operation: upsert, layers: [api, app] }` in `excludedOperations`
- **THEN** generation SHALL proceed and no upsert artifact SHALL be emitted

#### Scenario: An aggregate without the flag is unaffected

- **WHEN** an aggregate declares no `createOnly` property and does not exclude `upsert`
- **THEN** generation SHALL proceed and the upsert artifacts SHALL be emitted as today

### Requirement: The create-only contract is documented where the next reader looks

The project MUST document, in the places an author and an AI agent actually consult before editing a
schema, what belongs in `createOnly` and what does NOT. The documentation SHALL state the three
writability states side by side (`readOnly`, `createOnly`, plain writable), and SHALL enumerate the
non-uses explicitly: a UI-only lock belongs to `widget`; a value the system computes and the client
never supplies belongs to `readOnly`; a freeze conditioned on the record's state or on a state
machine stays hand-written. It SHALL also record the coexistence decision: modules that carry the
invariant by hand today are not migrated.

The destinations SHALL be the Aurora schema authoring reference consulted before editing a
`*.module.yaml`, the key description in the official grammar, and the write-pipeline documentation
that already carries the `readOnly` contract.

#### Scenario: An author looking up the flag finds both states together

- **WHEN** a developer opens the Aurora schema authoring reference looking for how to freeze a field after creation
- **THEN** they find `readOnly` and `createOnly` documented side by side, with the surface-by-surface table and the explicit list of what does NOT belong in `createOnly`

#### Scenario: The write-pipeline documentation covers the operation-aware rejection

- **WHEN** a developer opens the write-pipeline documentation looking for what `createOnly` does at runtime
- **THEN** they find the entry shape, the `400` it raises on an update, that a create is accepted, and that a write performed by the backend through a service does not cross the rejection
