# sequelize-repository-generator Specification

## Purpose
TBD - created by archiving change fix-many-to-many-null-guard. Update Purpose after archive.
## Requirements
### Requirement: createdAggregateHook guards against undefined many-to-many payload fields

El generador SHALL emitir un `createdAggregateHook` en el Sequelize repository de cada aggregate con al menos una relación `many-to-many`. Para cada m2m declarada en el YAML, el hook SHALL iterar el array correspondiente del payload protegiendo el acceso con un guard defensivo `Array.isArray(aggregate?.<propName>) && aggregate.<propName>.length > 0` ANTES de invocar `model.$add('<relation>', ..., createOptions)`. Si el campo m2m está ausente (`undefined`), es `null`, o NO es un array, el bloque `$add` SHALL omitirse silenciosamente sin lanzar excepción.

#### Scenario: Payload without many-to-many fields does not crash the hook

- **WHEN** un cliente POSTea `create` sobre un aggregate con m2m sin incluir los campos m2m en el payload (p. ej. `POST /iam/account/create` sin `roleIds` ni `tenantIds`)
- **THEN** el `createdAggregateHook` ejecuta sin lanzar `TypeError: Cannot read properties of undefined (reading 'length')` y el aggregate se persiste correctamente

#### Scenario: Payload with empty array skips $add

- **WHEN** un payload trae `roleIds: []` (array vacío explícito)
- **THEN** el hook evalúa `Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0` como `false` y NO invoca `model.$add` (evita un round-trip a Sequelize innecesario)

#### Scenario: Payload with populated array invokes $add

- **WHEN** un payload trae `roleIds: ['uuid-1', 'uuid-2']`
- **THEN** el hook invoca `model.$add('roleIds', aggregate.roleIds, createOptions)` con el array intacto

#### Scenario: Payload where m2m field is not an array

- **WHEN** un payload trae `roleIds` con un valor no-array (edge defensivo — no debería ocurrir con el DTO tipado, pero si p. ej. un cliente envía `roleIds: null` o `roleIds: 'string'`)
- **THEN** el guard `Array.isArray` evalúa `false` y el hook omite `$add` sin crash

### Requirement: createdAggregateHook guard style aligned with updatedByIdAggregateHook

El generador SHALL usar el mismo estilo de guard defensivo (`Array.isArray(aggregate?.<prop>) && ...`) en el `createdAggregateHook` que el ya presente en `updatedByIdAggregateHook`. Las DOS únicas diferencias permitidas entre ambos guards SHALL ser:

1. La cláusula adicional `&& aggregate.<prop>.length > 0` en create (skippea `$add([])` que es no-op).
2. La operación invocada: `$add` en create vs `$set` en update.

#### Scenario: Both hooks use Array.isArray on the same template

- **WHEN** se inspecciona el output generado para un aggregate con m2m (p. ej. `IamAccount` con `roles` y `tenants`)
- **THEN** ambos hooks comienzan su condicional con `Array.isArray(aggregate?.<prop>)` — la diferencia estructural está limitada a la cláusula de length check (solo en create) y al método invocado (`$add` vs `$set`)

### Requirement: Repository emission scoped to aggregates with many-to-many

El generador SHALL emitir los hooks `createdAggregateHook` y `updatedByIdAggregateHook` en el repository SOLO si el aggregate declara al menos una relación `many-to-many` en su YAML. Aggregates sin m2m SHALL recibir el repository base sin hooks, idéntico al comportamiento actual.

#### Scenario: Aggregate without many-to-many has no hooks

- **WHEN** se regenera un aggregate sin relaciones `many-to-many` (p. ej. `IamTag`)
- **THEN** el repository generado contiene únicamente el constructor y NO declara `createdAggregateHook` ni `updatedByIdAggregateHook`

#### Scenario: Aggregate with one many-to-many declares both hooks

- **WHEN** se regenera un aggregate con exactamente un m2m (p. ej. `KitchenSinkMyModule.roles`)
- **THEN** el repository generado contiene ambos hooks, cada uno con un único bloque `Array.isArray` para ese m2m único

