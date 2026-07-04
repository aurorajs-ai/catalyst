## Context

`aurora-core-back` es el framework upstream (paquete `@aurorajs.dev/core-back`, consumido por `backend` vía `file:../../aurora-core-back`). Su capa de persistencia está acoplada a Sequelize en tres puntos:

- **Contrato de dominio** (`src/domain/persistence/`): `repository.ts` declara `IRepository<Aggregate>` (paginate/find/findById/get/count/max/min/sum/create/insert/updateById/update/updateAndIncrement/upsert/deleteById/delete, todos tomando `QueryStatement` + `constraint`); `sql-statement/sql-statement.ts` define `QueryStatement`, que es un `FindOptions` de Sequelize copiado como tipo de dominio (`where`/`attributes`/`include`/`order`/`group`/`having`/`lock`/`raw`/`indexHints`/`distinct`/`col`…); `sql-statement/operator.ts` es un enum `Operator` de ~34 valores que refleja `Op` (con fósiles solo-MySQL como `indexHints`); `criteria.ts` declara el puerto `ICriteria` (`implements` + `mergeQueryConstraintStatement`).
- **Implementación Sequelize** (`src/infrastructure/persistence/sequelize/`): `sequelize.criteria.ts` es el **seam de traducción** (cambia claves string `'[operator]'` por símbolos `Op` vía `Obj.deepMapKeysOperators`); dos base repos de ~775 líneas cada uno (`repositories/sequelize.repository.ts` y `repositories/sequelize-catalyst.repository.ts` — el catalyst estampa a mano `createdAt`/`updatedAt` porque los modelos usan `timestamps:false`); `sequelize-auditing-agent.ts` (lee `instance.dataValues`/`_previousDataValues`); `decorators/auditable.decorator.ts` (`@Auditable` cablea 9 hooks de lifecycle de Sequelize); `sequelize-config.module.ts` (`SequelizeModule.forRootAsync`); `functions/` para pseudo-sintaxis `::unaccent`/`::cast` y atributos de agregación.
- **Punto de swap DI** (en el consumidor): `backend/src/@aurora/modules/criteria/criteria-config.module.ts` es un `@Global()` module que enlaza `ICriteria`→`SequelizeCriteria`. Es el patrón a reflejar para el motor Drizzle.

Ese acoplamiento sube semántica de Sequelize hasta el wire (GraphQL, frontend) y abre una superficie de inyección documentada en `core.graphql` (`attributes: { literal: ... }`, `fn`, `col`, `cast`). Además, el modelo `include` de Sequelize mezcla de forma ambigua "cargar hijos" con "filtrar padres por hijos".

Existe un `mock.repository.ts` (impl en memoria de `IRepository`, para tests) — prueba de que el puerto es implementable sin Sequelize. Los repos se testean con **jest + ts-jest** (`testEnvironment: node`, sin Postgres vivo): `sequelize-catalyst.repository.spec.ts` (~1057 líneas) subclasa el base repo y mockea el modelo/driver.

Este change es la **Fase 1 (F1)** de una migración Sequelize→Drizzle en 4 fases. F1 **añade** el motor Drizzle + el Aurora Query DSL **junto a** Sequelize; ningún consumidor cambia en F1. Las decisiones vienen de una exploración previa y se capturan tal cual (no se reabren).

## Goals / Non-Goals

**Goals:**

- Añadir un motor de persistencia Drizzle completo bajo `src/infrastructure/persistence/drizzle/`, implementando el puerto `IRepository` existente (base repo + catalyst repo) **sin tocar** la implementación Sequelize.
- Definir el **Aurora Query DSL**: un contrato de consulta JSON neutral respecto al ORM, isomorfo a RQB v2, que reemplaza `QueryStatement` como contrato de wire, con un vocabulario de operadores propiedad de Aurora.
- Concentrar TODO el conocimiento de RQB v2 en **un único seam de traducción** (sucesor de `SequelizeCriteria`), para absorber ajustes de GA del RC en un solo punto.
- Reimplementar la auditoría como llamadas explícitas en los write paths (Drizzle no tiene hooks), preservando la forma de evento actual.
- Integración NestJS propia: `DrizzleConfigModule` (pg.Pool + instancia Drizzle vía token inyectable), reflejando `SequelizeConfigModule.forRootAsync`.
- Blindar el DSL con un validador whitelist default-deny (frontera de seguridad que cierra la superficie de inyección del contrato actual).

**Non-Goals:**

- Migrar cualquier consumidor (33 modelos/repos, CLI, frontend) — eso es F2–F4.
- Borrar Sequelize de `aurora-core-back` — se elimina al cerrar el programa, tras F3.
- Adoptar **drizzle-kit** para evolución de esquema — el módulo `migrations` del BC `tools` sigue siendo la fuente de verdad; los `schema` Drizzle de F1 existen solo para el motor + tests.
- Soporte multi-dialecto — Postgres-only en la práctica (iLike, unaccent, JSONB). Los fósiles solo-MySQL (`IndexHints`) mueren.
- Escape hatches raw en el wire (RAW/literal/fn) — se eliminan deliberadamente.

## Decisions

### D1 — `drizzle-orm@1.0.0-rc.4` (RQB v2), no la 0.45.x estable

Se adopta el **release candidate** `drizzle-orm@1.0.0-rc.4`: RQB v2 (`defineRelations`, sintaxis-objeto de `where`/`orderBy`/`with`). La 0.45.x estable **no es viable**: RQB v1 no puede filtrar filas padre por campos de una relación anidada (issue #1152, sin resolver desde 2024), que es exactamente la capacidad central de las data-tables dinámicas de Aurora (`where: { role: { name: { iLike: '%admin%' } } }`).

**Riesgo de RC aceptado por el usuario.** Mitigación: concentrar TODO el conocimiento de RQB v2 en **un único seam de traducción** (D3), sucesor de `SequelizeCriteria`, para que cualquier ajuste al llegar la GA se absorba en un solo fichero. Antes del grueso del trabajo, un **SPIKE** (D8) verifica empíricamente las capacidades del RC.

### D2 — Aurora Query DSL (opción A): contrato JSON isomorfo a RQB v2

El wire deja de ser el `QueryStatement` Sequelize-shaped y pasa a ser un DSL JSON propio, neutral respecto al ORM:

- **`where`**: árbol de objetos anidado. `{ field: { iLike: '%x%' } }`; lógicos `and`/`or`/`not` como arrays; una **clave de relación** dentro de `where` = filtro **EXISTS** sobre el padre (`where: { role: { name: { iLike: '%admin%' } } }` filtra los padres que tienen un `role` que casa).
- **`relations`**: nodo de consulta recursivo por relación — `true | { where, order, limit, offset, relations }` — que **da forma a los hijos cargados SIN filtrar los padres**. Esto separa explícitamente las tres cosas que el `include` de Sequelize mezclaba (include + where + required).
- **`order`**: `[{ field: 'name' | 'role.name', dir: 'asc' | 'desc' }]` — se permite dot-path a columnas de relación. Cuando RQB v2 no pueda expresar "ordenar padre por columna de relación", el core-back **enruta esa query al core select builder de Drizzle con un join** (transparente para el llamante).
- **Bloque de agregación** (count/sum/max/min/avg/group): enrutado al core select builder (RQB no soporta agregaciones).
- **Sin escape hatches raw** en el wire (ni RAW, ni literal, ni fn). Esto cierra la superficie de inyección documentada del contrato actual (`attributes: { literal: ... }` en `core.graphql`).
- **Vocabulario de operadores** propiedad de Aurora (nombres cercanos a los de hoy: `iLike`, `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`, `between`, `isNull`, `contains`/`overlap` para arrays PG, etc.). La traducción a operadores RQB es ≈ renombrado identidad.

**Por qué opción A (DSL propio) y no exponer RQB v2 directamente:** un DSL propiedad de Aurora desacopla el wire del ORM (permite que Drizzle sea sustituible en el futuro por el mismo motivo que se sustituye Sequelize ahora), permite el validador whitelist como frontera de seguridad, y da una superficie estable a la CLI/frontend que no rompe cuando Drizzle cambie su API interna.

### D3 — Seam de traducción único DSL→RQB v2 (sucesor de `SequelizeCriteria`)

Toda la traducción DSL→RQB v2 vive en **una sola clase** en `src/infrastructure/persistence/drizzle/`, implementando el puerto `ICriteria` (`implements` + `mergeQueryConstraintStatement`), análoga a `sequelize.criteria.ts`. Es el punto que absorbe el riesgo del RC (D1): si la GA de Drizzle cambia la forma de `where`/`with`/`orderBy`, solo cambia este fichero. El puerto `ICriteria` **no cambia de firma** — sigue siendo la abstracción; la clase Drizzle es un adaptador nuevo detrás de él, junto a `SequelizeCriteria`. Esto honra la filosofía ports/adapters de **HR-PORTS-001** (aunque los globs `byPath` del catálogo apunten a `backend/src/@aurora/**` del repo consumidor, no a `aurora-core-back`; ver proposal).

### D4 — Validador whitelist del DSL como frontera de seguridad (default-deny)

Un validador recorre el árbol del DSL (`where`/`relations`/`order`/agregación) validando **operadores y forma** contra una whitelist. Todo operador o clave desconocida se **rechaza** (default-deny). No hay ruta que permita SQL crudo. Esto es una **frontera de seguridad**, no una validación de conveniencia: cierra la superficie de inyección que hoy abre el contrato Sequelize-shaped (`literal`/`fn`/`cast`). El validador es puro (sin dependencia de DB) y por tanto testeable exhaustivamente en unit tests.

### D5 — Auditoría reimplementada como llamadas explícitas (Drizzle no tiene hooks)

Sequelize audita vía 9 hooks de lifecycle cableados por `@Auditable` → `SequelizeAuditingAgent.registerSideEffect`, que lee `instance.dataValues`/`_previousDataValues` y emite un evento con `AuditingSideEffectEvent` (CREATED/BULK_CREATED/UPDATED/DELETED/UPSERTED…), `auditableId`, `oldValue`/`newValue` (deltas vía `Obj.diff`).

Drizzle **no tiene lifecycle hooks**. La auditoría se reimplementa como **llamadas explícitas** en cada write path del repositorio Drizzle (create/insert/update/delete/upsert), **preservando la misma forma de evento** que emite hoy el agente de Sequelize (mismo `AuditingSideEffectEvent`, misma estructura old/new vía `Obj.diff`, mismo `auditingRunner.create(...)`). Como Drizzle no da `_previousDataValues`, el "previous" se obtiene leyendo la fila antes del write (o usando el `.returning()` del write cuando aplique). Se crea un `DrizzleAuditingAgent` análogo al de Sequelize, invocado desde el base repo — NO un decorador (no hay hooks que decorar).

### D6 — Transacciones: handle callback-scoped a través de `repositoryOptions`

Hoy las transacciones son un objeto `Transaction` de Sequelize que viaja por `repositoryOptions.transaction` a través de los puertos (lo usa el provisioner de o-auth). Drizzle usa transacciones **callback-scoped** (`db.transaction(async tx => …)`, con nesting por savepoints). El diseño define que el **handle `tx`** (la conexión transaccional de Drizzle) viaja por `repositoryOptions` como la conexión sobre la que corren los métodos del repositorio: cada método del base repo resuelve su conexión efectiva como `options?.transaction ?? this.db`. Así el contorno del puerto no cambia; lo que viaja es el `tx` de Drizzle en lugar del `Transaction` de Sequelize. El API público de `IRepository` no cambia.

### D7 — `.returning()` explícito + semántica de conteo para `paginate()`

- **`.returning()`**: Sequelize devolvía instancias implícitamente tras un write; Drizzle lo exige explícito. **Todos** los write paths (create/insert/update/updateById/updateAndIncrement/upsert/delete/deleteById) usan `.returning()` para recuperar la fila afectada (necesaria para la auditoría de D5 y para el contrato de `IRepository` que hoy resuelve con la instancia).
- **Conteo de `paginate()`**: hoy `findAndCountAll` con su quirk `distinct` + `col` produce los totales de paginación. En Drizzle el total se obtiene con `db.$count` o con el core select builder, **preservando la semántica `distinct`** (para no inflar el total cuando hay joins). El diseño fija que `paginate()` devuelve `Pagination<Aggregate>` con `total`/`count` equivalentes a los de hoy.

### D8 — SPIKE temprano de de-riesgo del RC (primero, antes del grueso)

Antes de escribir el motor, un SPIKE verifica **empíricamente sobre rc.4** contra un Postgres desechable (docker):

- (a) La imposibilidad de "ordenar padre por columna de relación" en RQB v2 y que el fallback al core select builder con join funciona.
- (b) El binding de parámetros de containment JSONB (drizzle-orm issue #4935).
- (c) El filtro EXISTS-sobre-el-padre vía objeto `where` anidado (`where: { role: { … } }`).
- (d) `.returning()` en todos los write paths.

El SPIKE es throwaway (no entra en el paquete publicado) y **desbloquea el diseño final** del seam de traducción antes de invertir en el grueso del trabajo. Si (a)–(d) fallan de forma irrecuperable en rc.4, se escala antes de continuar.

### D9 — Mapeo de error de restricción única (`23505`→`ConflictException`)

Hoy los base repos capturan el `UniqueConstraintError` de Sequelize y lo mapean a `ConflictException` con payload de traducción. Drizzle lanza `DrizzleQueryError`; el equivalente se detecta inspeccionando `DrizzleQueryError.cause` con el código `PostgresError` `23505`. El base repo Drizzle mapea `23505`→`ConflictException` **con el mismo payload de traducción** que hoy, preservando el pipeline de error de Aurora (backend lanza `HttpException` con translation+params → ErrorLink Apollo).

### D10 — Ubicación y coexistencia (fase discipline)

El motor Drizzle vive bajo `src/infrastructure/persistence/drizzle/` **junto a** `sequelize/`, ambos exportados por `src/infrastructure/persistence/index.ts`. El nuevo tipo del DSL vive bajo `src/domain/persistence/` sin borrar aún `QueryStatement`/`Operator`. Ambos motores coexisten detrás del mismo puerto abstracto `IRepository`/`ICriteria` hasta que F3 complete. El binding DI (`ICriteria`→`DrizzleCriteria`) que reflejará `criteria-config.module.ts` es el punto de swap para F2+, **no se activa en F1**.

### Test strategy y runner

- **Runner**: en el repo `aurora-core-back`, `pnpm test -- <fichero>` (jest + ts-jest, `testEnvironment: node`), scopeado al fichero bajo test — nunca la suite entera.
- **TDD activo** (tier Complex): red → green → refactor. Unidades puras (validador whitelist D4, seam de traducción DSL→RQB D3) se testean sin DB. Los repos Drizzle se testean subclasando el base repo y **mockeando el objeto `db`/query builder de Drizzle**, igual que hoy `sequelize-catalyst.repository.spec.ts` mockea el modelo (sin Postgres vivo).
- **SPIKE (D8)**: es la ÚNICA parte que usa un Postgres real (docker desechable), porque verifica capacidades empíricas del RC que un mock no puede probar. No lleva TDD (es exploratorio y throwaway).
- **Gate de verificación**: `judgment-day` (revisión dual, tier Complex) en contexto fresco antes de merge; `/security-review` por el validador whitelist (frontera de seguridad / cierre de inyección). Cada test nuevo debe FALLAR si se rompe la lógica que cubre (no tautológico).

### Desviación deliberada de D5 — auditoría bulk

El incumbente Sequelize (`decorators/auditable.decorator.ts` + `sequelize-auditing-agent.ts`) cablea `AfterBulkUpdate`/`AfterBulkDestroy` con `hasInstance: false`: el hook recibe las **opciones** de la operación bulk, no las instancias afectadas. `SequelizeAuditingAgent.registerSideEffect` no tiene rama en su `switch` para `BULK_UPDATED`/`BULK_DELETED` (solo para `CREATED`/`BULK_CREATED`/`UPDATED`/`DELETED`), así que emite **UN único evento** `BULK_UPDATED`/`BULK_DELETED` con `oldValue: {}`, `newValue: {}` y `auditableId: undefined` — un registro sin contenido, uno por operación bulk sin importar cuántas filas afecte.

El motor Drizzle **NO reproduce este comportamiento**: `DrizzleCatalystRepository.update()`/`updateAndIncrement()` leen las filas previas (`executeFindMany`) y, vía `registerBulkUpdateAudit`, emiten **UN evento `UPDATED` por fila afectada** con el delta real (`Obj.diff` de `DrizzleAuditingAgent`, misma fórmula que el evento `UPDATED` singular). `delete()` hace lo análogo emitiendo un `DELETED` por fila con su `oldValue` real. Verificado leyendo ambos agentes de auditoría: confirmado, no es un malentendido de spec.

**Es una mejora deliberada, no un bug**: un rastro de auditoría más rico (quién cambió qué valor, no solo "algo bulk pasó"). **Impacto para F3**: cualquier consumidor de auditoría que filtre o cuente por `AuditingSideEffectEvent.BULK_UPDATED`/`BULK_DELETED` debe adaptarse al migrar — esos eventos ya no existirán para operaciones bulk vía el motor Drizzle; contarán como N eventos `UPDATED`/`DELETED` individuales.

### Desviación deliberada — guard `allRows` en escrituras bulk

El guard de `update`/`updateAndIncrement`/`delete` bulk (`DrizzleRepository`/`DrizzleCatalystRepository`) implementa el **intento documentado** del comentario/mensaje: `allRows: true` es el escape hatch que permite omitir el `where` — `if ((!queryStatement || isEmpty(queryStatement.where)) && !updateOptions?.allRows) throw ...`. Con `allRows: true`, el segundo término de la conjunción (`!updateOptions?.allRows`) es `false`, así que la condición completa es `false` y NO se lanza, tal como documenta el mensaje de error ("...else use allRows: true...").

El incumbente Sequelize (`sequelize.repository.ts`/`sequelize-catalyst.repository.ts`) declara la misma intención en el mismo mensaje, pero su condición está **invertida**: `if (!queryStatement || !queryStatement.where || updateOptions?.allRows) throw ...` — aquí `allRows` está en una **disyunción** que dispara el throw, no en la conjunción que lo evita. El resultado es que `allRows: true` en el incumbente **siempre lanza** `BadRequestException`, contradiciendo su propio mensaje — un bug latente, no verificado por ningún test existente del incumbente (ninguna suite Sequelize prueba `allRows: true` en bulk-write).

El comportamiento del motor Drizzle **diverge deliberadamente** de la semántica literal del incumbente: implementa la intención documentada (el escape hatch funciona), no la implementación rota que copia. No es un caso a "alinear" con Sequelize en F2/F3 — alinear significaría reintroducir el bug.

## Limitaciones conocidas (F1)

- **(a) Ordenar por columna de una relación TO-MANY en el core-fallback puede duplicar padres o desalinear `limit`/`offset`.** El core builder fallback (`buildCoreFallbackSelect`) resuelve `order-by-relation` con un `leftJoin` simple; el caso soportado es **to-one** (una fila join por padre). Con una relación **to-many**, el join produce N filas por padre (un producto cartesiano parcial), lo que duplica el padre en el resultado y desalinea cualquier `limit`/`offset` aplicado sobre esas filas expandidas. `DISTINCT`/`GROUP BY` para colapsar de vuelta a una fila por padre queda **diferido** (no implementado en F1).
- **(b) `attachRelations` asume una PK llamada `id`.** El merge de relaciones sobre las filas planas del core-fallback (`attachRelations` en `drizzle-base.repository.ts`) construye el mapa de re-adjunción por `row.id`/`relatedRow.id`. Tablas con **PK compuesta o con nombre distinto de `id`** no lanzan error: simplemente **no adjuntan la relación** (silently skip) en el camino core-fallback. F2 debe resolver la PK desde los metadatos de la tabla (`getTableColumns`/config de la relación) en vez de asumir `id`.
- **(c) Las filas del bloque de agregación llegan como strings del driver pg para `sum`/`avg`.** La coerción numérica (`coerceAggregateNumber`) solo existe en los métodos de puerto `max`/`min`/`sum` de `DrizzleCatalystRepository`/`DrizzleRepositoryBase`. Un consumidor que lea directamente filas de un bloque de agregación con `groupBy` (fuera de esos tres métodos) recibe strings del driver pg para `sum`/`avg` (y para `max`/`min` sobre columnas numéricas) sin coerción — el consumidor de F3 debe coercer explícitamente, o F3 añade la coerción al camino de agregación agrupada.
- **(d) `create` solo mapea `23505`→`ConflictException`.** Es una mejora deliberada sobre el catch genérico del incumbente Sequelize (que capturaba cualquier `UniqueConstraintError` de forma más amplia) — documentado aquí explícitamente para que no se lea como un bug al comparar ambos motores.
- **(e) `keysetPaginate`/`getRaw` no están implementados en el motor Drizzle.** Son extras del contrato Sequelize que ningún test/tarea de F1 cubre. Es un **gap de paridad** a cerrar antes de que cualquier consumidor que use esos métodos migre (F2/F3) — no un olvido de F1 (fuera de su alcance declarado).
- **(f) `DrizzleCriteria.implements()` no propaga la normalización de timezone de `cQMetadata` para filtros de fecha.** El incumbente Sequelize (`setSequelizeFunctions`) convierte los valores de filtro que son timestamps desde `cQMetadata.timezone` hacia la timezone del datasource antes de compilar el `where` (`sequelize.criteria.ts` → `setSequelizeFunctions(queryStatement, cQMetadata!)`). `DrizzleCriteria.implements()` recibe `cQMetadata` en su firma pero lo ignora (`_cQMetadata`, prefijo de no-uso) — ningún filtro de fecha del DSL se normaliza por timezone en el motor Drizzle. Es **latente en F1** porque el binding DI (`ICriteria`→`DrizzleCriteria`) todavía no está activo (D10); se vuelve observable en cuanto F2 lo active. **F2 DEBE** o bien enhebrar `cQMetadata.timezone` a través del manejo de fechas del DSL (mismo resultado que el incumbente), o bien aceptar y documentar explícitamente que los filtros de fecha viajan sin normalizar en el motor Drizzle.

## Risks / Trade-offs

- **[Apuesta por un release candidate (rc.4)]** — la API de RQB v2 puede cambiar antes de GA. Mitigación: seam de traducción único (D3) que concentra el knowledge; SPIKE (D8) que valida empíricamente antes del grueso; el DSL propio (D2) aísla a los consumidores de la API interna de Drizzle.
- **[order-by-relation-column no expresable en RQB v2]** — obliga a un fallback al core select builder con join. Mitigación: verificado en el SPIKE (D8a); el enrutamiento es transparente al llamante (el DSL no cambia).
- **[JSONB containment param binding (issue #4935)]** — puede requerir un workaround de binding. Mitigación: verificado en el SPIKE (D8b) antes de depender de ello.
- **[Auditoría sin `_previousDataValues`]** — Drizzle no da el estado previo gratis; hay que leer la fila antes del write o apoyarse en `.returning()`, con coste de una lectura extra en updates. Mitigación: aceptado; se preserva la forma de evento (D5) que es lo que consume el resto del sistema.
- **[Semántica de conteo `distinct` en `paginate()`]** — un total mal calculado con joins infla la paginación. Mitigación: preservar explícitamente el `distinct` de `findAndCountAll` (D7) y cubrirlo con test.
- **[Coexistencia de dos motores]** — duplicación temporal (dos base repos, dos criteria). Mitigación: es deliberada y acotada a la ventana F1–F3; el borrado de Sequelize cierra el programa. No se intenta un "motor unificado" que acoplaría ambos.
- **[Sin escape hatch raw]** — algún consumidor futuro podría necesitar SQL que el DSL no exprese. Mitigación: el bloque de agregación cubre count/sum/max/min/avg/group vía core builder; si aparece un caso no cubierto, se amplía el DSL (y su whitelist) deliberadamente, nunca reabriendo un hatch raw en el wire.
