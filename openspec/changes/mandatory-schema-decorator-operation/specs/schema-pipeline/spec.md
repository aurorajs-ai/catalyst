## RENAMED Requirements

- FROM: `### Requirement: El contrato `readonly` queda documentado en TYPE-HANDLERS.md`
- TO: `### Requirement: The readOnly and createOnly contracts, and the scope of the createOnly guarantee, are documented in TYPE-HANDLERS.md`

## ADDED Requirements

### Requirement: The write decorators accept only the object form, with a mandatory operation

`@Sanitize` and `@ApplySchema` SHALL accept ONE parameter shape: an options object. The array shape
`@ApplySchema(schema)` / `@Sanitize(schema)` SHALL NOT be accepted, and the union type that admitted
it SHALL be removed from the package's public surface. A call written in the array shape SHALL fail
to COMPILE — not warn, not default, not run.

Those options SHALL declare `operation` as a REQUIRED property whose value is one of the declared
write operations (`'create'` or `'update'`). A call that omits `operation` SHALL fail to COMPILE.
`operation` SHALL be propagated to the sanitize pipeline unchanged and SHALL be forwarded through
the relation recursion at every level.

`payloadIndex` SHALL remain OPTIONAL with a default of `0`. It describes WHERE the payload sits in
the argument list, which is positional plumbing the call site can always read off its own signature;
`operation` describes WHAT the handler does, which nothing else in the call site reveals. The two
options are deliberately not symmetric.

`@Format` SHALL be unchanged and SHALL keep accepting a bare `FieldSchema[]`: the read direction
knows no operations, so there is no implicit semantics for a mandatory option to make explicit.

`@ApplySchema` SHALL keep composing the sanitize and format directions from a single declaration, so
one decorator still governs both.

Requiring the option removes an entire class of defect rather than an instance of it. The array
shape left `operation` undefined, and the pipeline resolved undefined to `'create'`; an update or
upsert handler could therefore be declared as a create with nothing in the source saying so, and the
`createOnly` rejection silently stopped firing. Nothing now has to be declared correctly for the
guard to work: a handler that does not say what it does does not build.

Making the option required is a BREAKING change to the published surface of the package, and it is
deliberately breaking at COMPILE time rather than at runtime: a silent behavioural default is
exactly the failure mode being removed, so replacing it with a different silent default would leave
the defect in place.

#### Scenario: The array form does not compile

- **WHEN** a call site is written as `@ApplySchema(SomeFieldSchema)` or `@Sanitize(SomeFieldSchema)`
- **THEN** it SHALL be a compile error, because the parameter admits only the options object

#### Scenario: Omitting the operation does not compile

- **WHEN** a call site is written as `@ApplySchema({ schema: SomeFieldSchema })`, with or without
  `payloadIndex`
- **THEN** it SHALL be a compile error naming the missing `operation` property

#### Scenario: The declared operation reaches the pipeline

- **WHEN** a handler uses `@ApplySchema({ schema, operation: 'update' })` over a payload carrying a
  `createOnly` key
- **THEN** the call SHALL be rejected with a `BadRequestException` naming that key

#### Scenario: The declared operation reaches the relation recursion

- **WHEN** a handler uses `@ApplySchema({ schema, operation: 'update' })` over a payload whose nested
  relation value carries a key declared `createOnly: true` in the TARGET schema
- **THEN** the call SHALL be rejected with a `BadRequestException` naming that nested key with its
  dot-path

#### Scenario: The object form composes sanitize and format as one declaration

- **WHEN** a handler uses `@ApplySchema({ schema, operation: 'create' })` over a payload carrying a
  nested relation
- **THEN** the decorator SHALL sanitize the whole payload (root plus nested) before the method and
  format the whole response (root plus nested) after it

#### Scenario: payloadIndex stays optional

- **WHEN** a call site is written as `@ApplySchema({ schema, operation: 'create' })` for a handler
  whose payload is the first argument
- **THEN** it SHALL compile and SHALL behave as `payloadIndex: 0`

#### Scenario: A non-zero payloadIndex still works alongside the mandatory operation

- **WHEN** a call site is written as `@Sanitize({ schema, payloadIndex: 1, operation: 'create' })` for
  a handler whose payload is the second argument
- **THEN** the pipeline SHALL sanitize the argument at index 1 and SHALL leave the argument at index 0
  untouched

#### Scenario: @Format keeps its array parameter

- **WHEN** a read handler is written as `@Format(SomeFieldSchema)`
- **THEN** it SHALL compile unchanged, and no operation SHALL be accepted or required on it

#### Scenario: An existing handler using @Format recurses automatically when the schema gains relation entries

- **WHEN** an existing handler uses `@Format(IamAccountFieldSchema)` and that schema is updated to
  include `relation` entries emitted by the generator
- **THEN** the handler SHALL require no code change, and the recursion SHALL apply automatically to
  any record that arrives with the relation keys loaded

## MODIFIED Requirements

### Requirement: The readOnly and createOnly contracts, and the scope of the createOnly guarantee, are documented in TYPE-HANDLERS.md

The module documentation (`src/modules/type-handlers/TYPE-HANDLERS.md`) SHALL describe the
`readOnly?` and `createOnly?` fields of `FieldSchemaScalar` in a section of their own, covering: the
canonical shape of each entry; that the rejection accumulates in `errorSink` and surfaces as the
root call's single `BadRequestException` (400); that `createOnly` rejects ONLY when the declared
operation is `'update'`; that the READ direction (`formatRecordInPlace`) is not affected at all; and
that a write the server itself performs through a service does not cross the decorator and therefore
does not cross the rejection.

The section SHALL state the SCOPE of the `createOnly` guarantee. Because every write decorator now
carries an explicit operation, the guarantee covers the whole relation recursion: a frozen key is
rejected on an update through a PARENT aggregate exactly as it is on the child's own update, whether
or not the parent declares any `createOnly` property of its own. The section SHALL NOT present any
operation DEFAULT for the decorators — they have none, and a call that omits the option does not
compile. Where a default still exists (the sanitize function called DIRECTLY, outside any decorator)
the section SHALL say so explicitly and SHALL name the decorators as the supported entry point.

The section SHALL record the one limitation the scope carries: the upsert handler declares the
update operation, so a frozen key is set through a create and never through the upsert path. It
SHALL state that this is not a new restriction, because the upsert handler's payload type is the
update-by-id input, which already omits every `createOnly` property.

The section SHALL document the COMPATIBILITY WINDOW of the deprecated `readonly?` alias: that it is
still accepted with identical effect, that the effective value is the canonical spelling and, in its
absence, the alias, that its use emits a per-field deduplicated warning, and in which MAJOR of the
package it stops being accepted. It SHALL explain why the alias exists: a project that upgrades the
package without regenerating keeps the old spelling in its `*.field-schema.ts`, and reading only the
canonical one would switch off its write guard with no error.

The section SHALL warn explicitly that decorating a SERVICE with `@ApplySchema` or `@Sanitize` would
turn every internal cascade into a `400`, and SHALL make clear that neither flag masks the value
(that is `secret` / `password`) and that neither introduces payload whitelisting.

#### Scenario: Onboarding developer finds the readonly contract in docs

- **WHEN** a developer opens `TYPE-HANDLERS.md` looking for what `readOnly` does in a `FieldSchema`
- **THEN** they find the dedicated section with the entry shape, the error it produces, and the two
  exemptions (read direction, and a write performed through a service)

#### Scenario: Onboarding developer finds the createOnly contract in docs

- **WHEN** a developer opens `TYPE-HANDLERS.md` looking for why a create accepts a key that an update
  rejects
- **THEN** they find `createOnly` documented together with the decorator's mandatory `operation`
  option, and the statement that the guarantee covers the whole relation recursion

#### Scenario: The docs do not promise a decorator default

- **WHEN** a developer looks up what happens if a handler omits `operation`
- **THEN** the documentation SHALL say the call does not compile, and SHALL NOT present any
  decorator-level default value

#### Scenario: The upsert limitation is stated where the scope is stated

- **WHEN** a developer reads the scope statement and asks how a frozen key is ever populated
- **THEN** they find, in the same section, that the upsert handler declares the update operation, that
  a frozen key is therefore set through a create, and that the upsert input type already omitted it

#### Scenario: The deprecation window is findable without reading a changelog

- **WHEN** a developer finds `readonly: true` in an existing `*.field-schema.ts` and looks up whether
  it is still valid
- **THEN** they find in `TYPE-HANDLERS.md` that it is still accepted, which spelling is canonical, and
  in which MAJOR it stops being accepted

### Requirement: Documentation updated in TYPE-HANDLERS.md

La documentación del módulo (`src/modules/type-handlers/TYPE-HANDLERS.md`) SHALL incluir una
sección "Nested schemas via relation entries" que describa: la forma canónica de la entry, por qué
`target` es un thunk, la semántica de path en errores, cómo se combina con los decoradores, y qué
queda fuera de scope (columnas del pivot).

La sección SHALL declarar explícitamente que la firma de `@Sanitize` y `@ApplySchema` SÍ cambió —
ambos exigen ahora la forma de objeto con `operation` obligatorio, y la forma de array deja de
compilar. Lo que permanece SIN cambios es la RECURSIÓN en sí: es transparente al call site sea cual
sea la forma del decorador que la activa, y el mismo `operation` declarado gobierna todo el árbol
recursivo, incluida una relación anidada cuyo propio schema declare `createOnly` que el schema padre
no declara.

#### Scenario: Onboarding developer finds the recursion contract in docs

- **WHEN** un desarrollador abre `TYPE-HANDLERS.md` buscando cómo validar datos anidados
- **THEN** encuentra la sección dedicada con ejemplo de entry `relation`, advertencia explícita sobre
  pivot, y la declaración de que la firma de los decoradores de escritura sí cambió mientras la
  recursión permanece transparente al call site

## REMOVED Requirements

### Requirement: Decorators surface remains unchanged

**Reason**: The requirement's entire subject was backward compatibility of the decorator signatures —
that the array form `@ApplySchema(schema)` keeps compiling, that `operation` is ADDITIVE and
OPTIONAL, and that omitting it is indistinguishable from `'create'`. This change asserts the exact
opposite on every one of those three points, and two of the requirement's own scenario names state
the retired behaviour literally ("Omitting the operation preserves the previous behavior"), so the
requirement is replaced rather than edited.

**Migration**: Superseded by "The write decorators accept only the object form, with a mandatory
operation" (ADDED above), which keeps every still-true guarantee of the retired requirement — the
`@Format` signature and its automatic recursion, the composition of sanitize and format from one
declaration, `payloadIndex` remaining optional with a default of 0, and the declared operation
reaching the pipeline — and replaces the compatibility guarantee with a compile-time one. Call sites
in the array form migrate by wrapping the schema and naming the operation the handler performs:
`@ApplySchema(S)` becomes `@ApplySchema({ schema: S, operation: 'create' })` on a create and
`{ schema: S, operation: 'update' }` on an update or upsert. Generated handlers migrate by
regeneration, not by hand.
