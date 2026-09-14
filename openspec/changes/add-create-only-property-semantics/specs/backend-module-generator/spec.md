## ADDED Requirements

### Requirement: Write contracts are asymmetric for a create-only property

The generator MUST emit the create and update write contracts of an aggregate ASYMMETRICALLY for a
property declaring `createOnly: true`: the property SHALL be declared in the create input, in the
create-many input and in the create DTO, and SHALL be ABSENT from the update-by-id input, from the
bulk update input and from both update DTOs. Exclusion — not "optional" — is the contract on the
update side: the public schema does not advertise as modifiable something that is never accepted.

The three GraphQL input blocks and the three write DTOs are produced by the same property-allowance
predicate, so the asymmetry SHALL be expressed as an option on that predicate, set to exclude
`createOnly` on the UPDATE emissions only. An aggregate declaring no `createOnly` property SHALL
emit all six artifacts byte-for-byte as before.

Exclusion governs the SHAPE of the public contract, not the runtime outcome: it was MEASURED for
`readOnly` that a REST DTO in this backend is a compile-time-only type with no runtime effect. The
runtime half is the operation-aware rejection in the write pipeline, and neither half substitutes
for the other.

#### Scenario: Create-only field present in create contracts

- **WHEN** the SDL and the DTOs are emitted for an aggregate with a `createOnly` property
- **THEN** the create input, the create-many input and the create DTO SHALL each declare that field

#### Scenario: Create-only field absent from update contracts

- **WHEN** the same artifacts are emitted
- **THEN** neither update input nor either update DTO SHALL declare that field

#### Scenario: An aggregate without the flag emits unchanged contracts

- **WHEN** the SDL and the DTOs are emitted for an aggregate declaring no `createOnly` property
- **THEN** all six artifacts SHALL be identical to those emitted before this capability existed

#### Scenario: A read-only property stays excluded from every write contract

- **WHEN** the same aggregate also declares a `readOnly` property
- **THEN** that property SHALL remain absent from the create contracts as well, unchanged by this requirement

## MODIFIED Requirements

### Requirement: Array-form `@ApplySchema` is preserved without `payloadIndex`

Generated write handlers SHALL keep `@ApplySchema(<Aggregate>FieldSchema)` in
array form and MUST NOT emit a `payloadIndex` option. With the payload at
positional index 0 (per the payload-first ordering), the array form's default
`payloadIndex` of 0 sanitizes and validates the payload correctly.

There is exactly ONE exception, and it applies to two handlers only. When the aggregate declares at
least one `createOnly` property, the update-by-id handler and the bulk update handler SHALL emit the
object form `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })`, because the
write pipeline cannot otherwise tell an update from a create and would have to reject the property
on both. Even in that form `payloadIndex` SHALL NOT be emitted: the payload stays at positional
index 0 and the option's default remains correct. Every other handler of that aggregate that declares
a schema at all — create and create-many — SHALL keep the array form, and every handler of an
aggregate with no `createOnly` property SHALL keep the array form on all operations.

Additional-API handlers emit no `@ApplySchema` or `@Sanitize` decorator of any form, so
`sanitizeRecord` does not run for them and no operation applies. An additional API that must reject a
create-only property therefore carries that guard by hand, exactly as it carries every other rule it
needs; the generator makes no claim over a handler whose payload shape it does not own.

#### Scenario: handler keeps array-form ApplySchema

- **WHEN** a `hasTenant: true` write handler is generated
- **THEN** it emits `@ApplySchema(<Aggregate>FieldSchema)` and contains no `payloadIndex` token

#### Scenario: bulk create handler sanitizes the payload array

- **WHEN** a `hasTenant: true` module generates its create-bulk handler whose payload is typed `...Input[]`
- **THEN** the payload array is the first non-account argument of `main()`, so the array-form `@ApplySchema` operates on the payload array rather than on the account

#### Scenario: update handlers of a create-only aggregate declare the operation

- **WHEN** the update-by-id and bulk update handlers are generated for an aggregate declaring at least one `createOnly` property
- **THEN** each emits `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })`
- **AND** neither contains a `payloadIndex` token

#### Scenario: the other schema-declaring handlers of the same aggregate keep the array form

- **WHEN** the create and create-many handlers are generated for that same aggregate
- **THEN** each emits `@ApplySchema(<Aggregate>FieldSchema)` in array form

#### Scenario: an additional-API handler declares no operation

- **WHEN** an additional-API handler is generated for that same aggregate
- **THEN** it emits no `@ApplySchema` or `@Sanitize` decorator in any form, so `sanitizeRecord` does not run for it and no operation applies
