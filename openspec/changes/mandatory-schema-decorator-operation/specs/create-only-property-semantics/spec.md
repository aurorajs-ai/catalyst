## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Only the update handlers declare the update operation

**Reason**: The requirement's two load-bearing clauses are both retired. It required the update
operation to be declared on the two update handlers and "SHALL NOT declare it anywhere else", and it
required a handler with no declared operation to behave as a CREATE — a default the decorator surface
no longer has, since a call that omits the operation does not compile. Its own scenario names state
the retired behaviour literally ("Create handlers declare no operation", "An aggregate without the
flag is emitted unchanged"), so the requirement is replaced rather than edited. The requirement's
premise — that keeping every already-generated module byte-for-byte unchanged was worth a conditional
emission — was also measured to be the source of the defect this change closes: the condition read
only the aggregate's own properties while the runtime recursed through its relations.

**Migration**: Superseded by "Every generated write handler declares its own operation explicitly"
(ADDED above), which keeps the two guarantees of the retired requirement that still hold — the update
handlers declare the update operation, and a write through an undecorated SERVICE still bypasses the
rejection — and extends the declaration to the create, create-many and upsert handlers. Already
generated modules are no longer byte-for-byte unchanged: their decorator line changes SHAPE, with no
change in behaviour for any aggregate that declares no `createOnly` property at any depth. They
migrate by regeneration, not by hand.
