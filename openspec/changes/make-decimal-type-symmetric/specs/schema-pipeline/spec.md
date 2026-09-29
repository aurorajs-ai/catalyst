## ADDED Requirements

### Requirement: `decimal` type handler — one number contract on read and on write

A `decimal` field SHALL have the same shape on read and on write: a JavaScript `number`. The
contract is bounded to 15 significant digits, the largest count an IEEE 754 double round-trips
exactly; a precision above that is rejected before generation (see `field-schema-generator`).

On read, the pipeline SHALL convert a stored decimal to a `number`: a numeric string (the shape
Postgres `numeric` reaches the application in, e.g. `"21.00"`) written as plain numeric text (optional sign, digits, optional fraction) becomes the number it denotes; a value
that is already a finite `number` is returned unchanged; `null` stays `null`. Any other value — a
string that does not denote a finite number, or a non-numeric type — SHALL fail the read loudly with
an error that names the field and the received value. The read SHALL NOT fall back to a default
value.

On write, the pipeline SHALL accept only a finite `number` (with the usual passthrough of `null` /
`undefined` for a nullable field), and SHALL reject a value whose digits exceed the declared
`decimals: [precision, scale]`: more total digits than `precision`, or more fractional digits than
`scale`. A numeric string is rejected on write.

Because both directions share one shape, a record read through the pipeline and sent back unchanged
SHALL pass write validation.

#### Scenario: A record read and re-sent unchanged saves without error

- **GIVEN** a schema with `{ name: 'percentage', type: 'decimal', nullable: false, decimals: [5, 2] }`
  and a stored row whose `percentage` reaches the application as the string `"21.00"`
- **WHEN** the row is formatted for output, and that output is sent back as an update payload
- **THEN** the formatted `percentage` is the number `21`
- **AND** the update payload passes write validation with no error

#### Scenario: A numeric string is converted on read

- **WHEN** a `decimal` field whose stored value is `"40.4167754"` is formatted for output
- **THEN** the output value is the number `40.4167754`

#### Scenario: A number and a null pass through the read unchanged

- **WHEN** a `decimal` field whose value is already the number `12.5`, or is `null`, is formatted
- **THEN** the output value is `12.5`, or `null`, respectively

#### Scenario: A non-numeric stored value fails the read loudly

- **WHEN** a `decimal` field whose value is `"abc"` (or any value that does not denote a finite
  number) is formatted for output
- **THEN** the read fails with an error naming the field and the received value
- **AND** no default value is substituted

#### Scenario: A numeric string is rejected on write

- **WHEN** a write payload carries `"21.00"` in a non-nullable `decimal` field
- **THEN** write validation rejects it with `<field>: expected number, got string`

#### Scenario: A value within precision and scale is accepted on write

- **WHEN** a write payload carries `123.45` in a `decimal` field declared `decimals: [5, 2]`
- **THEN** write validation accepts it

#### Scenario: A value beyond the declared precision is rejected on write

- **WHEN** a write payload carries `12345.6` in a `decimal` field declared `decimals: [5, 2]`
- **THEN** write validation rejects it for exceeding a precision of 5 digits

#### Scenario: A value beyond the declared scale is rejected on write

- **WHEN** a write payload carries `1.234` in a `decimal` field declared `decimals: [5, 2]`
- **THEN** write validation rejects it for exceeding a scale of 2 decimal places

#### Scenario: A nullable decimal accepts null on write

- **WHEN** a write payload carries `null` in a nullable `decimal` field
- **THEN** it is accepted, and a non-nullable `decimal` field carrying `null` is rejected

### Requirement: The `decimal` contract is documented in TYPE-HANDLERS.md

`packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md` SHALL describe the `decimal` handler
as validate-and-format: its row in the handler table names the read conversion, and the document
states the contract — a `number` on read and on write, at most 15 significant digits — and the reason
for the bound (an IEEE 754 double round-trips at most 15 significant digits exactly).

#### Scenario: A developer finds the decimal contract in the handler docs

- **WHEN** a developer opens `TYPE-HANDLERS.md` to learn how a `decimal` field behaves
- **THEN** the `decimal` row names both the precision/scale validation and the string-to-number read
  conversion
- **AND** the document states the 15-significant-digit bound and why it exists

## MODIFIED Requirements

### Requirement: `float` and `blob` type handlers — complete public vocabulary coverage

El registro `typeHandlers` SHALL exponer una entrada `float` (`FloatTypeHandler`) y cuatro entradas — `blob`, `blob.tiny`, `blob.medium`, `blob.long` — que comparten UNA misma instancia (`BlobTypeHandler`), de modo que el vocabulario público de `type` declarable en `*.aurora.yaml` (aurora-2.0.json) tenga cobertura completa antes de que el fail-fast de tipo no registrado entre en vigor. Sin estos handlers, el guard de tipo-no-registrado convertiría cualquier schema legal que use uno de estos cinco types en un error, pese a ser vocabulario público válido.

`FloatTypeHandler.validate` SHALL espejar `DecimalTypeHandler.validate` SIN la comprobación de precisión/escala (`options.decimals`): sólo valida que el valor sea un `number` no-NaN, con passthrough cuando `nullable` y el valor es `null`/`undefined`. NO SHALL definir `sanitize` ni `format`, igual que `int`/`bigint`. `decimal` no entra en esa lista: define `format` (ver el requirement del handler `decimal`).

`BlobTypeHandler.validate` SHALL aceptar `string` o `Buffer`, con el mismo passthrough para `nullable`. NO SHALL definir `sanitize` ni `format`: es un pass-through deliberado — el valor persiste y se lee de vuelta byte-a-byte, a diferencia de `varchar` (trim) o `password` (hash). Las cuatro claves de registro comparten la misma instancia porque la única diferencia entre las variantes es el ancho de columna Postgres que el generador emite (una decisión de DDL/codegen), no el contrato en runtime de este pipeline.

`manyToMany` y `relationship` (ambos valores válidos del enum `type` de aurora-2.0.json) SHALL permanecer AUSENTES de `typeHandlers`: `aurora-catalyst-cli` nunca los emite como `type` literal de una entry de `FieldSchema` — ambos se resuelven en tiempo de generación a una entry `{ type: 'relation', cardinality, target }`, interceptada por `isFieldSchemaRelation` antes de que el registro sea consultado.

#### Scenario: Float validates a numeric value and persists/reads it verbatim

- **WHEN** `sanitizeRecord`/`formatRecord` procesan un campo `{ name: 'ratio', type: 'float' }` con un valor numérico
- **THEN** ninguna de las dos funciones lanza, y el valor resultante es idéntico al de entrada (no hay transformación de sanitize ni de format)

#### Scenario: Each blob size variant validates and persists/reads its value verbatim

- **WHEN** `sanitizeRecord`/`formatRecord` procesan un campo cuyo `type` es `'blob'`, `'blob.tiny'`, `'blob.medium'`, o `'blob.long'`, con un valor `string`
- **THEN** ninguna de las dos funciones lanza, y el valor resultante es idéntico al de entrada

#### Scenario: manyToMany and relationship never reach the registry

- **WHEN** el generador de `aurora-catalyst-cli` emite el `FieldSchema` de un aggregate con una propiedad `relationship` (incluyendo una `relationship.type: 'many-to-many'`)
- **THEN** la entry resultante tiene `type: 'relation'`, nunca `type: 'manyToMany'` ni `type: 'relationship'` — por lo tanto el pipeline nunca consulta `typeHandlers['manyToMany']` ni `typeHandlers['relationship']`
