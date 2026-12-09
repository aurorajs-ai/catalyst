## Context

`aurora-catalyst-cli` (paquete `@aurorajs.dev/catalyst-cli`, binario `catalyst`) es el generador de código de Aurora: a partir de los `*.aurora.yaml` emite el backend (NestJS) y el frontend (Angular) del consumidor. Su codegen backend está acoplado a Sequelize en varios puntos verificados sobre el código (rutas absolutas en `aurora-catalyst-cli`):

- **Type map**: `src/generator/domain/config.ts` líneas 263-297 — `SequelizeTypeBuilder = (param: unknown) => string` y `SEQUELIZE_TYPES: Record<string, SequelizeTypeBuilder>` con 23 claves (`id→DataTypes.UUID`, `varchar→DataTypes.STRING(len)`, `timestamp→DataTypes.BIGINT`, `dateTime→DataTypes.DATE`, `encrypted→DataTypes.TEXT`, `password→DataTypes.STRING(len)`, `array→DataTypes.ARRAY(<recursivo>)`, `enum→DataTypes.ENUM(...)`, `json`/`jsonb`, `blob`/`blob.long`/`blob.medium`/`blob.tiny`, `char→DataTypes.CHAR(len)`, `decimal→DataTypes.DECIMAL(...)`, etc.). Expuesto vía `src/generator/domain/property-mappers.ts`: `getSequelizeType(property)` (línea 115) y el wrapper `getPropertySequelizeType(property, _config?)` (línea 459, ignora el config).
- **Plantilla de modelo**: `src/templates/codegen/backend/@app/__module_name__/infrastructure/sequelize/__bounded_context_name__-sequelize-__module_name__.model.ts.eta` — `import { DataTypes } from 'sequelize'`, `@Table({ timestamps: false, indexes: [...] })`, `@Column`, `@ForeignKey`, `@HasOne`/`@BelongsTo`/`@HasMany`/`@BelongsToMany`, columnas denormalizadas `<field>Ids` (`DataTypes.ARRAY(DataTypes.UUID)` cuando `relationship.isDenormalized`), modelos pivote m2m (`through: () => <Pivot>Model`), PK compuestas (`primaryKey: <prop.primaryKey>` por columna), y una rama `@HasOne(() => <Aggregate>I18nModel)` gateada por `hasI18nProperties`.
- **Plantilla de repositorio**: mismo directorio `sequelize/__…__.repository.ts.eta` — `class <Bc>Sequelize<Mod>Repository extends SequelizeCatalystRepository`, `@InjectModel(<Aggregate>Model)`, y `model.$add(...)` / `model.$set(...)` en `createdAggregateHook`/`updatedByIdAggregateHook` para persistir pivotes m2m.
- **Índices**: `src/generator/utils/code-gen.ts` línea 168 — `indexesManager({ indexProperties, isI18n })` emite el array `indexes:` del `@Table` (`{ fields, unique, name, using }`).
- **Predicados de relación**: `src/generator/domain/property-predicates.ts` líneas 55-81 (`hasColumnDecorator`/`hasHasOneDecorator`/`hasBelongsToDecorator`/`hasHasManyDecorator`/`hasBelongsToManyDecorator` + alias) y `src/generator/domain/property-filters.ts` líneas 131-146 (variantes plurales); `hasI18nProperties` está en `property-filters.ts` línea 97.
- **Anclaje AST (dependencia dura)**: `src/generator/engine/code-writer/code-writer.ts` — `getModelArrayArgument()` (línea 1010) hace `.find(el => el.getText().startsWith('SequelizeModule.forFeature'))` (línea 1019) y **`throw new Error('SequelizeModule.forFeature is not defined in the module.')`** (líneas 1023-1027) si no lo encuentra; se llama desde `declareBackApplicationItemsInModule()` (línea 219) al registrar los modelos del BC. `generateBackAppBoundedContextReferences()` (líneas 392-468) hardcodea `` `${bcPascal}Sequelize${modPascal}Repository` `` (líneas 417, 442) y la variante I18n (líneas 449, 462).
- **@api module + barrel + servicios**: `@api/__bounded_context_name__.module.ts.eta` emite `SequelizeModule.forFeature([])` (los modelos se inyectan luego por el code-writer); `@app/__module_name__/index.ts.eta` exporta `<Bc>Sequelize<Mod>Repository`; **17 plantillas de servicio** de `@app/__module_name__/application/**` importan e inyectan esa clase concreta.
- **Seeder**: `@api/__bounded_context_name__.seeder.ts.eta` emite `updateOnDuplicate: [...]` + `conflictAttributes: [...]` (upsert de `bulkCreate` de Sequelize).
- **Wire GraphQL/REST**: `@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta` declara los args como `query: QueryStatement` / `constraint: QueryStatement`; el input SDL `QueryStatement` se **define** en el scaffold one-shot `src/templates/backend/application/src/@aurora/modules/graphql/core.graphql` (líneas 52 y 421) — NO en codegen.
- **Código muerto**: `src/generator/engine/code-writer/export-references.ts` (funciones `declareBackAppItemsExports`/`declareBackApiItemsExports`, sin ningún caller); `back.handler.ts::generateAppI18nFiles` (línea 390) que retorna temprano porque `backend/i18n-@app` no existe; las ramas `hasI18nProperties` de modelo/barrel/create-service que referencian clases sin plantilla emisora (`<Aggregate>I18nModel`, `<Bc>Sequelize<Mod>I18nRepository`, `coreAddI18nConstraintService` — este último inyectado como `this.ln` en las plantillas `*.handler.ts`).

**Boundary scaffold-vs-codegen** (verificado): sólo `.eta` bajo `src/templates/codegen/**` regenera (el fix se auto-propaga); los `.ts`/`.graphql` planos bajo `src/templates/backend/**` (paquetes IAM/O-Auth/Hub, ~150 ficheros) y `src/templates/frontend/**` son scaffolds one-shot — **fuera de alcance de F2** (son F3). El frontend codegen **no se toca** en F2.

**Runner de tests de la CLI** (verificado en `package.json`): `mocha --forbid-only "test/**/*.test.ts"` (Mocha + Chai), `posttest: pnpm lint`. **No hay infra de golden/snapshot**: los tests de plantilla renderizan a string vía `render()`+`getTemplatesDir()` (`src/generator/engine/template-engine`) y asiertan con `expect(rendered).to.include(...)` / `.to.not.match(...)` sobre fixtures `*.aurora.yaml` bajo `test/codegen/backend/__fixtures__/blueprint/<bc>/`. Ejemplos: `test/codegen/backend/seeder-dedup-by-natural-key.test.ts`, `aggregation-api-layer.test.ts`, `snake-case-naming.test.ts`.

F2 es la **Fase 2** del programa Sequelize→Drizzle. F1 (archivada 2026-07-03) entregó en `aurora-core-back` (commit 08d0ee2): el Aurora Query DSL + validador whitelist (`src/domain/persistence/aurora-query-dsl/`) y el motor Drizzle (`src/infrastructure/persistence/drizzle/`: seam `DrizzleCriteria`, `DrizzleConfigModule` + token `DRIZZLE_CONNECTION`, `DrizzleRepository` + `DrizzleCatalystRepository`, `DrizzleAuditingAgent` invocado explícitamente desde los write paths — **NO existe ni hace falta un decorador `@Auditable`**, y `set-drizzle-increment`). Las decisiones de F2 vienen de una exploración previa y se capturan tal cual (no se reabren).

## Goals / Non-Goals

**Goals:**

- Re-apuntar el codegen backend de la CLI para emitir código Drizzle que consuma el motor F1, cubriendo las 22 plantillas acopladas + el `code-writer` + el type map + predicados/filtros.
- Borrar el código muerto que la exploración destapó (`export-references.ts`, ruta no-op i18n, ramas `hasI18nProperties`), de forma **visible como scope**.
- Cerrar las dos obligaciones de `aurora-core-back` que F1 difirió a F2: (f) timezone de `cQMetadata` en filtros de fecha de `DrizzleCriteria`; (b) PK desde metadatos en `attachRelations`.
- Verificar por **regen en sandbox de UN módulo representativo** que el código emitido compila (`tsc`) y pasa sus tests contra el motor F1.

**Non-Goals:**

- **Regenerar el consumidor** (33 módulos) — es el cutover de F3, coordinado con F4. Regenerar recablea módulos NestJS y cambia motor+contrato de los agregados; hacerlo antes de F3/F4 rompe la app en marcha.
- **Emitir Sequelize** desde ninguna plantilla (sin flag dual `--orm`) — decisión bloqueada.
- **Tocar el frontend codegen** ni los scaffolds one-shot `src/templates/backend/**` (paquetes IAM/O-Auth/Hub) — son F3.
- **Cambiar el motor F1** más allá de las dos obligaciones (b)/(f); ni el DSL, ni el validador whitelist, ni la auditoría.
- **Cerrar el resto de limitaciones F1** (a: order-by-relation to-many; c: coerción de agregación agrupada; d: alcance de `23505`; e: `keysetPaginate`/`getRaw`) — siguen siendo gap de paridad de F3, fuera de F2.
- **Adoptar drizzle-kit**: el esquema `pgTable` emitido es para el motor + tipos; la evolución de esquema sigue en el módulo `migrations` del BC `tools`.

## Decisions

### D1 — Esquema emitido: `pgTable` por módulo + `defineRelations` ensamblado por BC

La plantilla de modelo Sequelize (`infrastructure/sequelize/…model.ts.eta`) se sustituye por una plantilla de esquema bajo **`infrastructure/drizzle/`** que emite un `pgTable` por módulo (columnas + PK + defaults + índices en la misma unidad). Las **relaciones** de RQB v2 (`defineRelations`) exigen un ensamblado único: no se pueden declarar relación-a-relación de forma dispersa. Decisión:

- Cada módulo emite su `pgTable` (sin relaciones) en su fichero de esquema.
- Las relaciones se ensamblan en un **fichero de relaciones por BC** en la capa `@api` del BC (junto al módulo del BC), que importa todos los `pgTable` del BC y construye un único `defineRelations`. Es el análogo estructural del punto donde hoy el code-writer registra los modelos en `SequelizeModule.forFeature`.
- **Generación incremental**: cuando se regenera un módulo, el code-writer (ts-morph) **actualiza** (upsert idempotente) la entrada de ese módulo dentro del `defineRelations` del BC, sin reescribir las de los demás módulos — misma disciplina idempotente que hoy tiene `generateFrontIconsProviders`/`registerBcAggregatorInNavMain`. El anclaje concreto lo fija D3.
- **Nomenclatura**: tabla `<bc>_<module>` (snake_case, preservando `tableName`/`freezeTableName` actuales); símbolo del esquema `<bcCamel><ModPascal>Table` (o el que fije la implementación, coherente con el import del repo); repositorio `<Bc>Drizzle<Mod>Repository`.
- **Columnas denormalizadas** `<field>Ids` (`relationship.isDenormalized`): array PG (`.array()` sobre la columna de id). **Pivots m2m**: `pgTable` pivote propio (sucesor del `<Pivot>Model` Sequelize). **PK compuestas**: `primaryKey({ columns: [...] })` de Drizzle.

**Por qué per-módulo + relaciones por BC y no un mega-schema:** preserva la unidad de regeneración por módulo (el contrato de la CLI: un `catalyst generate back module` toca un módulo), y aísla el único punto que RQB v2 obliga a centralizar (las relaciones) en un fichero del BC que el code-writer sabe mutar incrementalmente.

### D2 — Persistencia m2m: escrituras explícitas a la tabla pivote en el repositorio emitido

Sequelize persiste pivotes m2m con `model.$add(...)`/`model.$set(...)` (API de instancia) en `createdAggregateHook`/`updatedByIdAggregateHook` del repositorio. Drizzle no tiene esa API. El repositorio Drizzle emitido reescribe esos hooks como **escrituras explícitas a la tabla pivote** (`insert`/`delete` sobre el `pgTable` pivote, dentro de la misma transacción del write padre vía `repositoryOptions.transaction` que F1 ya thread-ea). La lógica de diffing "qué links añadir / quitar" en `$set` se emite explícita en el repositorio.

**Helper vs inline**: se emite inline en el repositorio generado (no se introduce un helper en core-back) **salvo** que la implementación descubra que el patrón es idéntico y voluminoso en los ~3 write paths — en ese caso se **flag-ea como tarea pequeña de core-back** (un método protegido en `DrizzleCatalystRepository`), decisión que toma el implementador con el código delante. Default: inline en la plantilla (mantiene el conocimiento en el codegen, coherente con framework mode).

### D3 — Nuevo anclaje AST del code-writer (reemplazo de `SequelizeModule.forFeature`)

`getModelArrayArgument()` (busca `SequelizeModule.forFeature` y lanza) se reescribe a una nueva estrategia de anclaje sobre el **fichero de relaciones/esquema del BC** de D1. El anclaje es un **array de esquema exportado con nombre estable** (p. ej. `export const <bc>Schema = { …tablas… }` o el objeto de entrada de `defineRelations`), que el code-writer localiza por nombre de variable exportada (no por un call-expression frágil). Al registrar un módulo:

- `declareBackApplicationItemsInModule()` deja de resolver `getModelArrayArgument` y pasa a hacer upsert idempotente de la tabla/relación del módulo en ese array/objeto exportado.
- `generateBackAppBoundedContextReferences()` cambia `${bc}Sequelize${mod}Repository` por `${bc}Drizzle${mod}Repository` (y elimina la variante I18n, ver D7).
- El matcher deja de **lanzar**: si el ancla no existe todavía (primer módulo del BC), el code-writer la **crea** (el módulo `@api` del BC ya la trae emitida por plantilla; el throw actual es un fósil de que el ancla era un import de librería).

**Por qué una variable exportada y no el decorador del módulo:** el providers del módulo NestJS mezcla providers heterogéneos; un array de esquema con nombre estable es un ancla inequívoca, robusta ante reordenaciones, y coherente con cómo el resto del code-writer localiza aggregadores (`<bcCamel>Icons`).

### D4 — Type map Drizzle: columna por cada `PropertyType`, timestamp `mode: 'string'`

`SEQUELIZE_TYPES` se sustituye por un builder de columnas `pgTable` de Drizzle que cubre **todos** los `PropertyType`. Mapeo (columna PG de Drizzle):

| PropertyType | Columna Drizzle |
| --- | --- |
| `id` | `uuid(...)` |
| `varchar` | `varchar(..., { length })` |
| `char` | `char(..., { length })` |
| `text` | `text(...)` |
| `int` | `integer(...)` |
| `bigint` | `bigint(..., { mode: 'number' })` |
| `smallint` | `smallint(...)` |
| `decimal` | `numeric(..., { precision, scale })` |
| `float` | `real(...)` (o `doublePrecision` según el par de decimales actual) |
| `boolean` | `boolean(...)` |
| `date` / `dateTime` | `timestamp(..., { mode: 'string', withTimezone })` |
| `timestamp` | `bigint(..., { mode: 'number' })` (paridad con el `DataTypes.BIGINT` actual: el "timestamp" de Aurora es epoch numérico) |
| `enum` | `varchar` con check/`pgEnum` según la implementación (preserva las options del esquema) |
| `array` | `<inner>.array()` (recursivo sobre el tipo interno) |
| `json` | `json(...)` |
| `jsonb` | `jsonb(...)` |
| `blob*` | `bytea(...)` |
| `encrypted` | `text(...)` — **mismo runtime handler que hoy**; el cifrado vive en el type de Aurora, la columna es texto |
| `password` | `varchar(..., { length })` — **mismo runtime handler**; el hash bcrypt vive en el type de Aurora |

**Timestamp `mode: 'string'`** para las columnas `timestamp`/`date`/`dateTime` de tipo fecha: el catalyst repo de F1 estampa `createdAt`/`updatedAt` como **strings ISO**, así que las columnas de Drizzle deben usar `mode: 'string'` para no romper el ida-y-vuelta. `getSequelizeType`/`getPropertySequelizeType` se sustituyen por `getDrizzleColumn`/`getPropertyDrizzleColumn` (mismo lugar, `property-mappers.ts`). **`getTableColumns` está deprecado en las typings de rc.4**: donde plantillas/engine necesiten introspección de columnas, se usa el accessor no-deprecado (se fija en implementación al tocar el punto concreto).

### D5 — Las dos obligaciones de core-back (cierran (b) y (f) de F1)

Viven en `aurora-core-back`, dentro de los adaptadores Drizzle, **detrás de puertos sin cambios** (HR-PORTS-001 COMPLY):

- **(f) Timezone en filtros de fecha (`DrizzleCriteria`)**: `implements()` recibe `cQMetadata` (hoy `_cQMetadata`, ignorado). Se enhebra `cQMetadata.timezone` por el manejo de los valores de filtro que son timestamps, normalizándolos a la timezone del datasource **antes** de compilar el `where` — mismo resultado observable que el incumbente Sequelize (`setSequelizeFunctions(queryStatement, cQMetadata!)`). Todo el conocimiento sigue confinado en el seam (D3 de F1).
- **(b) PK desde metadatos (`attachRelations`)**: el merge de relaciones sobre las filas planas del core-fallback deja de asumir `row.id`; resuelve la PK desde los **metadatos de la tabla** (config de la relación / accessor de columnas no-deprecado). Tablas con PK compuesta o de nombre distinto dejan de omitir silenciosamente la relación en el camino core-fallback.

Ambas se test-drivean en `aurora-core-back` (jest + ts-jest, mockeando `db`; el runner de core-back es `pnpm test -- <fichero>`), NO en la CLI.

### D6 — Contrato de wire GraphQL/REST: apuntar al input del Aurora Query DSL

Las plantillas `*.graphql.eta` (y los `@Body('query')`/`@ApiQuery` REST) **preservan los nombres de arg** `query`/`constraint`, pero su **tipo** pasa del `QueryStatement` Sequelize-shaped al **nuevo input del Aurora Query DSL**. Nombre fijado: **`AuroraQueryStatementInput`** para el input GraphQL (SDL), con los mismos nombres de arg `query`/`constraint`. La **definición** de ese input a nivel de módulo vive en el scaffold `core.graphql` (one-shot), cuyo swap es el **cutover de F3**, coordinado con F4 (que publica el reemplazo de `Operator` en `@aurorajs.dev/core-front`). En F2 las plantillas referencian el nombre nuevo; el sandbox (D8) provee una definición mínima del input para que la verificación end-to-end compile sin tocar el `core.graphql` real del consumidor.

**Por qué mantener `query`/`constraint`:** minimiza el diff del cutover de F3 (sólo cambia el tipo, no la firma), y desacopla el momento de F2 (plantillas listas) del de F3 (definición del input activada).

### D7 — Borrado de código muerto (scope visible)

- `src/generator/engine/code-writer/export-references.ts` — **eliminado** (funciones `declareBackAppItemsExports`/`declareBackApiItemsExports` sin caller; fósil pre-CQRS).
- `back.handler.ts::generateAppI18nFiles` — **eliminada la ruta no-op** y su llamada.
- Ramas `hasI18nProperties` de las plantillas re-apuntadas (esquema/barrel/create-service) que referencian `<Aggregate>I18nModel`, `<Bc>Sequelize<Mod>I18nRepository`, `coreAddI18nConstraintService` — **eliminadas** (decisión bloqueada: NO se portan a Drizzle). `hasI18nProperties` (`property-filters.ts:97`) puede quedar como predicado huérfano si otros consumidores lo usan; si tras el borrado no lo usa nadie, se elimina también. Objetivo verificable: un esquema con `isI18n: true` deja de producir código que no compila (deja de producir referencias a clases sin emisor).

### D8 — Estrategia de verificación en sandbox

- **Módulo representativo**: uno que ejercite a la vez **relaciones (one-to-many / many-to-one), m2m (con pivote), índices, y columnas enum/array/jsonb**. Candidato natural: un módulo del BC `iam` o un fixture dedicado que combine esas features (la elección final la hace el implementador según los fixtures existentes en `test/codegen/backend/__fixtures__/blueprint/`). Si ningún fixture cubre todo, se crea un fixture sandbox mínimo que sí.
- **Dónde vive el sandbox**: un directorio de trabajo desechable **fuera** del consumidor real (p. ej. bajo `test/` de la CLI o un scratch dir), con el `@aurorajs.dev/core-back` de F1 linkeado y una definición mínima del input DSL (D6). **No se toca `aurora-catalyst` (el consumidor)**.
- **"Verde"**: (1) `tsc` del módulo emitido compila sin errores contra el motor F1; (2) los tests del módulo (los que el codegen emite con `--tests`, o un smoke de repositorio) pasan contra el motor F1 mockeando `db` (paridad con cómo F1 testea sus repos). El sandbox es throwaway (no entra en el paquete publicado), análogo al SPIKE de F1.
- **Tests de plantilla (no-sandbox, TDD)**: cada plantilla re-apuntada gana tests de render (Mocha+Chai, substring/regex sobre el string) que asierten la emisión Drizzle esperada y la **ausencia** de tokens Sequelize (`@Table`, `DataTypes.`, `SequelizeModule.forFeature`, `.$add(`, `updateOnDuplicate`). Los tests del generador (`config.ts`, `property-mappers.ts`, `code-writer.ts`) son unit puros.

### D9 — Nada sigue emitiendo Sequelize; el consumidor no se regenera

Decisiones bloqueadas: (1) **ninguna** plantilla emite Sequelize tras F2 (sin flag `--orm` dual — un flag dual duplicaría el mantenimiento de 22 plantillas por una compatibilidad que el programa borra en F5); (2) el consumidor `aurora-catalyst` **no se regenera** en F2 (su regen es el cutover de F3, con la app parada y coordinado con el giro de contrato de F4). F2 deja las plantillas y el generador listos y verificados en sandbox; F3 aprieta el gatillo.

## Risks / Trade-offs

- **[Plantillas re-apuntadas sin regen del consumidor]** — el código emitido no se ejerce contra la app real hasta F3. Mitigación: la verificación en sandbox (D8) sobre un módulo que ejercita relaciones+m2m+índices+enum/array/jsonb, más tests de render por plantilla, dan cobertura sin regenerar; el riesgo residual (integración cross-módulo real) se acepta y se cierra en el cutover de F3.
- **[Anclaje AST nuevo, ts-morph]** — reescribir `getModelArrayArgument`/`declareBackApplicationItemsInModule` es delicado (el actual **lanza**). Mitigación: anclar por variable exportada con nombre estable (D3), no por call-expression; tests unit del code-writer sobre un source-file sintético; idempotencia (regen dos veces = mismo resultado).
- **[`defineRelations` centralizado por BC vs regen por módulo]** — la actualización incremental del fichero de relaciones del BC es el punto más frágil (varios módulos escriben el mismo fichero). Mitigación: upsert idempotente por módulo (misma disciplina que los aggregadores de iconos del frontend), cubierto por test.
- **[rc.4: `getTableColumns` deprecado, API en movimiento]** — introspección de columnas puede cambiar en la GA. Mitigación: usar el accessor no-deprecado y confinar la introspección; el DSL propio de F1 ya aísla a los consumidores de la API interna de Drizzle.
- **[Semántica de upsert del seeder]** — `conflictTarget` del motor F1 debe cubrir los casos que hoy expresa `updateOnDuplicate`/`conflictAttributes`. Mitigación: verificar la firma del puerto `IIamBoundedContextSeeder` en core-back; si necesita ensanche, tarea pequeña de core-back (flag-eada), cubierta por el test del seeder existente (`seeder-dedup-by-natural-key.test.ts`).
- **[Borrado de i18n definitivo]** — si algún consumidor futuro necesitara i18n de agregado, habría que rediseñarlo desde cero. Mitigación: decisión bloqueada y consciente — hoy la rama produce código que **no compila**, así que borrarla es estrictamente mejor; un i18n real sería una capability nueva y deliberada, no la resurrección de un fósil.

## Limitaciones conocidas (F2)

Restricciones aceptadas del codegen re-apuntado. Ninguna bloquea F2 (el sandbox D8 compila y pasa); las tres primeras acotan qué formas de YAML soporta la emisión m2m, y la cuarta documenta footguns heredados a propósito.

1. **Nombres de columna FK del pivote derivados por convención.** Los hooks m2m del repositorio emitido y la plantilla de schema del pivote derivan las columnas FK como `<moduleCamel>Id` (p. ej. `roleId`/`accountId`). Un pivote cuyo YAML declare nombres de propiedad distintos a esa convención emitirá hooks que **no compilan** contra el schema del pivote (typecheck en rojo, no fallo silencioso). F3 debe derivar los nombres desde las `aggregateProperties` del pivote, o mantener la convención y validarla en el loader del schema.
2. **PK del agregado padre asumida como `id`.** Los hooks m2m escriben el enlace pivote con `model.id` como valor de la FK propia. Un agregado padre con PK distinta de `id` (renombrada o compuesta) no está soportado por la emisión m2m de F2.
3. **Pivotes cross-BC no soportados.** El pivote registra su tabla en el fichero de relaciones de **su propio** BC, mientras que el padre lo referencia desde el mapa del BC del padre; si BC(pivote) ≠ BC(padre), el ensamblado `defineRelations` por BC no los une. Solo pivotes del mismo BC que el agregado padre.
4. **Footguns de paridad heredados (ambos motores, fuera de scope de F2)** — fieles a los incumbentes Sequelize borrados; corregirlos sería un cambio de comportamiento, no un retarget:
   - La regex `DateTime.isTimestamp` no está anclada (`^...$`): un valor de texto que **contenga** una subcadena con forma de timestamp puede sufrir un shift de timezone al pasar por el formateo de fechas.
   - El `try/catch` de los hooks m2m se traga los errores de escritura del pivote (log por consola y continúa): el agregado queda persistido aunque sus enlaces fallen — **atomicidad falsa**, idéntica al `$add`/`$set` del incumbente.

### Test strategy y gates

- **Runner (CLI)**: `pnpm test` = `mocha --forbid-only "test/**/*.test.ts"` (Mocha + Chai), scopeado al fichero bajo test (`pnpm exec mocha "test/codegen/backend/<x>.test.ts"`). Sin golden/snapshot: render-a-string + `expect(...).to.include/not.match`.
- **Runner (core-back, obligaciones D5)**: `pnpm test -- <fichero>` (jest + ts-jest, `testEnvironment: node`, mock de `db`).
- **TDD activo** (tier Complex): red → green → refactor. Unidades puras (type map, predicados, indexesManager, code-writer sobre source sintético) y tests de render de plantilla se escriben **antes** de re-apuntar. La regen en sandbox (D8) es la verificación de integración final.
- **`/security-review` — se OMITE, justificado**: F2 no toca ninguna frontera de seguridad. El validador whitelist del DSL (la frontera de F1) vive en `aurora-core-back` y **no se modifica**; las plantillas re-apuntadas no emiten validadores, ni auth, ni queries raw (el DSL cierra la superficie de inyección aguas arriba). Las dos obligaciones D5 son threading de timezone y resolución de PK, no superficie de seguridad. Si durante la implementación aparece cualquier toque a auth/guards/secretos/queries raw, el gate se re-activa.
- **`judgment-day` (tier Complex)**: revisión dual ciega en contexto fresco antes de merge; debe juzgar **calidad de tests** (cada test nuevo debe FALLAR si se rompe la lógica que cubre — un test que pase con Sequelize aún emitido es tautológico).
