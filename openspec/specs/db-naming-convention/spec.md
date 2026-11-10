# db-naming-convention Specification

## Purpose

Defines the cross-cutting naming contract between the logical layer (TypeScript code + YAML schemas, always in camelCase / PascalCase) and the physical database layer (Postgres identifiers, always in snake_case). Postgres applies *case-folding* to unquoted identifiers, so mixed-case names force every consumer of the ecosystem (psql, pg_dump, views, triggers, logical replication, EXPLAIN, FDWs, dashboards) to double-quote identifiers — an irreversible source of friction. This spec freezes how the codegen owns the translation: YAML schemas are the camelCase source of truth, the `.eta` templates and codegen helpers apply `toSnakeCase()` exclusively when emitting physical strings (`tableName`, `@Column({ field: ... })`, `foreignKey:`, `references.key:`, `@Table.indexes` `fields:` / `name:`, denormalized pivot `<singular>_ids`), and the scaffold ships with a global `define: { underscored: true, freezeTableName: true }` safety net via `@aurorajs.dev/core-back`.
## Requirements
### Requirement: Logical names stay camelCase, physical DB names emit snake_case

El codegen SHALL preservar los identifiers TypeScript en camelCase (propiedades de modelo) o PascalCase (nombres de clase, tipos, value objects) — el "lado lógico" del código generado. Simultáneamente, SHALL emitir todos los identifiers físicos de base de datos (nombres de tabla, columnas, claves foráneas físicas, columnas de índices, campos pivot denormalizados) en `snake_case`, vía el helper `toSnakeCase()` de `src/generator/utils/string-utils.ts`.

Los schemas `*.module.yaml` SHALL permanecer en camelCase como única fuente de verdad — declaran propiedades, claves de relación (`key`, `field`, `singularName`), y nombres lógicos sin ningún snake_case. La traducción a snake_case SHALL ocurrir exclusivamente en el `.eta` (helpers `it.fmt.toSnakeCase(...)`) o en helpers de codegen (`indexesManager`), NUNCA en el YAML ni en el dominio. Las constantes lógicas (p. ej. `TIMESTAMP_FIELDS` en `src/generator/domain/config.ts`) SHALL permanecer en camelCase por la misma razón.

#### Scenario: YAML schema stays in camelCase across all declarations

- **WHEN** se inspecciona cualquier `*.module.yaml` después del cambio
- **THEN** todos los `properties[].name`, `relationship.key`, `relationship.field`, `relationship.singularName` siguen declarándose en camelCase (p. ej. `key: 'businessPartnerId'`, `singularName: 'application'`) — ningún YAML se reescribe a snake_case

#### Scenario: Aggregate model emits camelCase TS identifiers and snake_case DB fields

- **WHEN** se regenera un aggregate con propiedades `rowId`, `createdAt`, `tenantId`
- **THEN** el modelo Sequelize declara identifiers TS `rowId`, `createdAt`, `tenantId` (lado izquierdo del `:`) y cada `@Column` emite `field: 'row_id'`, `field: 'created_at'`, `field: 'tenant_id'` (lado derecho, string físico)

#### Scenario: YAML camelCase key emits snake_case foreignKey through template

- **WHEN** un YAML declara `relationship.key: 'businessPartnerId'` (camelCase, sin modificación)
- **THEN** el template envuelve el valor con `toSnakeCase()` al emitir y produce `foreignKey: 'business_partner_id'` en el modelo Sequelize — el YAML no se altera, la traducción es exclusivamente template-side

#### Scenario: TIMESTAMP_FIELDS constant stays camelCase

- **WHEN** se inspecciona `src/generator/domain/config.ts:19`
- **THEN** `TIMESTAMP_FIELDS` exporta exactamente `['createdAt', 'updatedAt', 'deletedAt']` — los nombres son lógicos (propiedad TS), y la conversión a `created_at` / `updated_at` / `deleted_at` ocurre en el template del modelo al emitir el string del `field:`

### Requirement: Sequelize @Table decorator emits both modelName (PascalCase) and tableName (snake_case)

El template del modelo principal SHALL emitir, en el decorador `@Table`, ambos atributos:

- `modelName: '<PascalCase>'` — concatenación de `boundedContextName` + `moduleName` en PascalCase. Se preserva para legibilidad en logs y stack traces de Sequelize.
- `tableName: '<snake_case>'` — concatenación de `boundedContextName` + `moduleName` separados por `_`, ambos en snake_case. Es el nombre físico de la tabla en Postgres.

#### Scenario: IamTag aggregate emits modelName + tableName

- **WHEN** se regenera el aggregate `IamTag` (bounded context `iam`, module `tag`)
- **THEN** el decorador `@Table` declara `modelName: 'IamTag'` Y `tableName: 'iam_tag'`, en ese orden, dentro del mismo objeto de configuración

#### Scenario: Compound module name converts to snake_case

- **WHEN** se regenera un aggregate con `moduleName: 'apiKey'` (bounded context `iam`)
- **THEN** `tableName: 'iam_api_key'` (el snake_case respeta los límites de palabra del camelCase original)

### Requirement: @Column field string always emits snake_case

Cada `@Column({ field: '...' })` emitido por el template del modelo principal SHALL aplicar `toSnakeCase()` al nombre de la propiedad antes de inyectarlo en el string. El identifier TypeScript del lado izquierdo del `:` (línea de declaración de la propiedad) permanece en camelCase.

#### Scenario: Property rowId emits snake_case field

- **WHEN** se regenera un aggregate con propiedad `rowId`
- **THEN** el modelo emite `@Column({ field: 'row_id', ... }) rowId: string;` — el identifier TS sigue siendo `rowId`, solo cambia el string del `field:`

#### Scenario: Property with single-word name remains identical

- **WHEN** se regenera un aggregate con propiedad `name`
- **THEN** el modelo emite `@Column({ field: 'name', ... }) name: string;` — `toSnakeCase('name') === 'name'`

### Requirement: Many-to-one foreign keys and references emit snake_case physical names

Para cada propiedad con `relationship.type === 'many-to-one'`, el template SHALL emitir el bloque `references` con `key:` envuelto en `toSnakeCase()` — corresponde a la columna física de la tabla referenciada. Para las relaciones `@BelongsTo`, el atributo `foreignKey:` SHALL envolverse en `toSnakeCase()` — corresponde a la columna FK física en la tabla actual. El identifier TypeScript del lado `belongsTo` (`prop.relationship.field`, línea 149 del template) PERMANECE en camelCase — es un nombre lógico, NO físico.

#### Scenario: BelongsTo emits snake_case foreignKey, preserves TS field identifier

- **WHEN** se regenera un aggregate `IamAccount` con FK `tenantId` (many-to-one a `IamTenant`, propiedad de relación `tenant`)
- **THEN** el modelo emite `@BelongsTo(() => IamTenantModel, { foreignKey: 'tenant_id' }) tenant: IamTenantModel;` — `foreignKey` físico en snake_case, identifier `tenant` TS en camelCase

#### Scenario: References.key emits snake_case

- **WHEN** la propiedad declara `relationship.key: 'rowId'` (referencia a `rowId` de la entidad target)
- **THEN** el bloque emitido es `references: { key: 'row_id' }, onUpdate: 'CASCADE', onDelete: 'NO ACTION'`

### Requirement: @HasMany foreign key emits snake_case when relationship.key is set

Para cada propiedad con `relationship.type === 'one-to-many'` que declare `relationship.key`, el atributo `foreignKey:` SHALL envolverse en `toSnakeCase()` — corresponde a la columna FK física en la tabla hija. Si `relationship.key` es `undefined`, el atributo `foreignKey:` NO se emite (comportamiento actual).

#### Scenario: HasMany with explicit key emits snake_case

- **WHEN** la propiedad `applications` declara `relationship.type: 'one-to-many'` y `relationship.key: 'accountId'`
- **THEN** el modelo emite `@HasMany(() => IamApplicationModel, { foreignKey: 'account_id' }) applications: IamApplicationModel[];`

#### Scenario: HasMany without key omits foreignKey

- **WHEN** la propiedad `applications` declara `relationship.type: 'one-to-many'` sin `relationship.key`
- **THEN** el modelo emite `@HasMany(() => IamApplicationModel) applications: IamApplicationModel[];` — sin atributos en la opción

### Requirement: Denormalized pivot field emits snake_case <singular>_ids

Para cada propiedad con `relationship.type === 'many-to-many'` y `relationship.isDenormalized === true`, el template SHALL emitir un `@Column` con `field: '<snake(singularName)>_ids'`. El identifier TypeScript del lado izquierdo del `:` permanece en camelCase (`<singularName>Ids`).

#### Scenario: M2M denormalized field for "applications"

- **WHEN** la propiedad `applications` declara `relationship.type: 'many-to-many'`, `relationship.isDenormalized: true`, `relationship.singularName: 'application'`
- **THEN** el modelo emite `@Column({ field: 'application_ids', allowNull: ..., type: DataTypes.ARRAY(DataTypes.UUID), ... }) applicationIds: string[];`

#### Scenario: Camel-cased singular converts correctly

- **WHEN** `relationship.singularName: 'apiKey'`
- **THEN** el `field:` emitido es `'api_key_ids'` (singular en snake_case + sufijo `_ids` literal)

### Requirement: Index fields and names emit snake_case

El helper `indexesManager` (`src/generator/utils/code-gen.ts`) SHALL aplicar `toSnakeCase()` a cada string que inyecte en el array `fields:` del decorador `@Table.indexes`, así como al nombre del índice (cuando se emita vía `indexProperty.name` o `indexProperty.indexName`). Aplica a TODOS los consumidores del helper — modelo principal y modelo i18n.

#### Scenario: Single-field index emits snake_case field

- **WHEN** el aggregate declara un índice sobre la propiedad `tenantId`
- **THEN** `@Table.indexes` incluye `{ fields: ['tenant_id'], unique: false, ... }`

#### Scenario: Compound index emits all fields in snake_case

- **WHEN** el aggregate declara un índice compuesto sobre `[tenantId, accountId]`
- **THEN** `@Table.indexes` incluye `{ fields: ['tenant_id', 'account_id'], unique: false, ... }`

#### Scenario: Named index emits snake_case name

- **WHEN** el aggregate declara un índice con `indexName: 'tenantAccountIdx'`
- **THEN** el helper emite `name: 'tenant_account_idx'`

#### Scenario: I18n model indexes apply the same rule

- **WHEN** se regenera un modelo i18n con índice sobre la propiedad `langId`
- **THEN** el mismo helper emite `{ fields: ['lang_id'], ... }` — sin divergencia con el modelo principal

### Requirement: Scaffold configures Sequelize with underscored: true safety net

El scaffold de aplicación SHALL configurar `define: { underscored: true, freezeTableName: true }` a nivel global de Sequelize. Esto garantiza que cualquier columna emitida sin `field:` explícito (en futuras revisiones del template o en modelos hand-authored) sea traducida automáticamente a snake_case por Sequelize, en lugar de filtrar PascalCase / camelCase al SQL.

#### Scenario: Hand-authored model without field: gets snake_case automatically

- **WHEN** un dev escribe `@Column({ allowNull: false }) tenantName: string;` en un modelo hand-authored sin declarar `field:`
- **THEN** Sequelize, gracias al `define: { underscored: true }` global, mapea la columna a `tenant_name` en SQL — sin necesidad de comillas

#### Scenario: Generated models with explicit field: take precedence

- **WHEN** un modelo generado declara `@Column({ field: 'row_id', ... }) rowId: string;` y el global tiene `underscored: true`
- **THEN** el `field:` explícito gana — la columna física es `row_id` (idéntica a lo que `underscored` habría emitido)

### Requirement: uniqueKey of belongsToMany pivot remains PascalCase

El atributo `uniqueKey:` del decorador `@BelongsToMany` SHALL permanecer en formato PascalCase (`'Uq01<PascalCase(pivot.aggregateName)>'`). Es un **label interno de sequelize-typescript** que agrupa columnas dentro del mismo UNIQUE constraint compuesto (vs. dos constraints separados) — NO se traduce a un identifier físico en Postgres. Verificación empírica en `pg_constraint` y `pg_indexes` confirma que Postgres nombra el constraint físico siguiendo su convención estándar `<table>_<col1>_<col2>_key` (p. ej. `iam_role_account_role_id_account_id_key`) independientemente del valor de `uniqueKey:`. Por tanto, la preocupación de Postgres case-folding no aplica y NO existe inconsistencia visible en el SQL emitido.

#### Scenario: Pivot uniqueKey preserves Uq01<PascalCase> form

- **WHEN** se regenera un aggregate con pivot cuyo aggregate es `IamAccountRole`
- **THEN** el modelo emite `@BelongsToMany(() => ..., { through: () => IamAccountRoleModel, uniqueKey: 'Uq01IamAccountRole', ... })`

#### Scenario: Postgres UNIQUE constraint uses its own naming convention

- **WHEN** Sequelize sincroniza el modelo con `uniqueKey: 'Uq01IamRoleAccount'` contra una BD Postgres limpia
- **THEN** el constraint físico se crea con nombre `iam_role_account_role_id_account_id_key` (convención estándar Postgres `<table>_<col1>_<col2>_key`) — el string `Uq01IamRoleAccount` NO aparece en ningún identifier de la BD

### Requirement: i18n embedded columns emit deliberate physical names

Las columnas i18n embedded SHALL nombrarse componiendo el helper canónico `toSnakeCase()` sobre el nombre BASE del campo más el sufijo literal `_i18n` / `_i18n_search_text` — es decir `` `${toSnakeCase(base)}_i18n` `` y `` `${toSnakeCase(base)}_i18n_search_text` `` — donde `base` es el nombre del campo sin el sufijo `I18n` si lo trae. El generador SHALL NOT derivar estos nombres pasando el nombre completo del campo (p. ej. `labelI18n`) por `toSnakeCase()` directamente, porque `lodash.snakeCase('labelI18n')` produce `label_i_18_n` (trata la frontera dígito↔letra como palabra). Esta es una composición sobre el helper canónico, no una regla de naming paralela: el lado lógico permanece camelCase y el físico snake_case, consistente con el resto de la convención.

#### Scenario: labelI18n no produce label_i_18_n

- **WHEN** un campo se llama `labelI18n` (o `label`) y es `isI18n: true` en un aggregate `embedded`
- **THEN** las columnas físicas emitidas son `label_i18n` y `label_i18n_search_text`, nunca `label_i_18_n` ni `label_i_18_n_search_text`

#### Scenario: nombre base multi-palabra conserva snake_case

- **WHEN** un campo se llama `shortDescriptionI18n` y es `isI18n: true`
- **THEN** las columnas físicas son `short_description_i18n` y `short_description_i18n_search_text`

