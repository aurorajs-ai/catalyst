## Context

`aurora-catalyst/backend` (paquete `aurora-back`, NestJS + DDD) corre hoy 100% sobre Sequelize. Tras F1 (motor Drizzle + Aurora Query DSL en `aurora-core-back`) y F2 (la CLI emite Drizzle-only), todo lo aguas-arriba está listo pero **inerte**: el consumidor no ha cambiado. Estado verificado sobre el código:

- **Generado (33 módulos, 9 BCs)**: cada módulo tiene un `infrastructure/sequelize/` con un `*.model.ts` (`@Table`/`@Column`) y un `*.repository.ts` (extiende `SequelizeCatalystRepository`). Los BCs con módulos: `dashboard` (2), `hub` (2), `iam` (11), `northwind` (2), `o-auth` (8), `partner` (1), `reporting` (4), `sap-integration` (3), `tools` (3). `queue-manager` no tiene módulos de agregado (solo se verifica).
- **Hand-written (~44 ficheros)**: cuatro familias — (1) ~10 handlers/services/bridge-adapters que construyen `constraint.include: [{ association }]`; (2) 6 ficheros que enhebran `Transaction` de Sequelize por `repositoryOptions.transaction`; (3) usuarios de SQL crudo (`@InjectConnection` + `QueryTypes` en `tools` procedure/migration, `token-retention.service`, `northwind-stock.scheduler`, y el `report-engine`: `report-db-pool.provider` con su **propio pool Sequelize** + `report-query.builder`/`report-preflight.service` con `sequelize.query`); (4) idioms `dataValues`.
- **Wire/DI**: `@aurora/core.module.ts` importa `SequelizeConfigModule` (línea 26) y `CriteriaConfigModule` (línea 23); `criteria-config.module.ts` es `@Global` y bindea `ICriteria`→`SequelizeCriteria`; `core.graphql` define el input SDL `QueryStatement` (líneas 52 y 421) con un doc-comment de ~380 líneas sobre las opciones Sequelize.
- **Dormido de F1 en `aurora-core-back`**: `DrizzleConfigModule` + token `DRIZZLE_CONNECTION`, `DrizzleCriteria`, `DrizzleCatalystRepository`, `DrizzleAuditingAgent` — todo publicado, ningún consumidor lo referencia todavía (`rg` cero en `backend/src`).

Esta es la **Fase 3 (F3) — el cutover** del programa Sequelize→Drizzle. Las decisiones vienen de exploraciones previas (F1, F2 y la de F3) y se capturan tal cual; no se reabren. El punto delicado que gobierna toda la fase: **el contrato de wire cambia** (`QueryStatement`→`AuroraQueryStatementInput`), así que el frontend actual deja de casar con el backend hasta F4. Todo F3 vive en una feature branch y se mergea/despliega **solo coordinado con F4**.

## Goals / Non-Goals

**Goals:**

- Regenerar los 33 módulos generados a Drizzle con la CLI de F2, **por BCs enteros** (nunca módulos sueltos), reconciliando los `.origin` que la regen deje.
- Portar los ~44 ficheros hand-written de las semánticas Sequelize (`include`/`Transaction`/SQL crudo/`dataValues`) a las del motor Drizzle de F1 (DSL `relations`/`where`, `tx` callback-scoped, cliente `pg`).
- Girar el binding DI (`SequelizeConfigModule`→`DrizzleConfigModule`, `ICriteria`→`DrizzleCriteria`) y el contrato de wire (`core.graphql` → `AuroraQueryStatementInput`, tipos `@api/graphql` regenerados).
- Portar los ~150 scaffolds init-only de la CLI (`src/templates/backend/packages/*`) a Drizzle, como espejo mecánico del port del consumidor.
- **Eliminar** las dependencias Sequelize de `backend/package.json` con verificación de cierre (`rg` cero + suite + boot smoke).

**Non-Goals:**

- **Tocar el frontend** (builder lib, `usePaginatedDataTable`, los 7 usos a mano) ni publicar el reemplazo de `Operator` en `@aurorajs.dev/core-front` — es F4. F3 deja el sistema roto para el frontend a propósito.
- **Cambiar el motor de `aurora-core-back`** — su contrato está completo tras F1/F2. F3 no implementa los gaps de paridad diferidos (ver D8): no tienen consumidor a cutover-ear.
- **Borrar el motor Sequelize de `aurora-core-back`** — es F5 (release major).
- **Migrar datos ni cambiar el esquema físico Postgres** — Drizzle mapea las mismas tablas/columnas; el módulo `migrations` del BC `tools` sigue siendo la fuente de verdad del esquema.
- **Rediseñar dominio** — F3 es migración de mecánica de persistencia; ninguna regla de negocio se deroga ni extiende (todas `mantiene`).

## Decisions

### D1 — Regenerar por BCs enteros, en orden de dependencia; nunca módulos sueltos

El sandbox de F2 destapó una **restricción dura**: el fichero de relaciones por BC (`defineRelations`) solo compila cuando **todos** los módulos referenciados por una relación están registrados en él (un `r.many.<target>()` peta en runtime si el target no está declarado). Por tanto la unidad de regen de F3 es el **BC completo**, no el módulo. Se regenera cada BC con `catalyst generate back module --name=<bc>/<module>` para cada uno de sus módulos en la misma pasada, se compila el BC, y solo se avanza al siguiente BC cuando el actual está verde.

**Orden por dependencia** (para minimizar rojos cruzados y localizar fallos): primero los BCs sin dependientes cross-BC y con SQL crudo/infra propia (`tools`), luego el núcleo de identidad (`iam`, `o-auth`), luego los que dependen de ellos vía `@bridges` (`hub`, `dashboard`), y por último los de dominio funcional (`reporting`, `northwind`, `sap-integration`, `partner`). `queue-manager` se verifica al final (no tiene módulos de agregado que regenerar).

**Alternativa descartada** — regen módulo-a-módulo con el BC "a medias": inviable, el `defineRelations` no compila hasta tener el BC completo; produciría rojos que no son fallos reales sino orden incompleto.

### D2 — Reconciliación `.origin` por módulo (adoptar codegen, re-aplicar customización)

Los módulos generados que fueron customizados a mano (columnas extra, hooks, lógica en el repositorio) producen `.origin` al regenerar (hash mismatch, HR-CODEGEN-001). F3 **no** hace `catalyst origin accept` a ciegas sobre subárboles. Por cada `.origin`: `catalyst origin diff <path>`, y decisión por hunk siguiendo el skill `catalyst-cli` — adoptar el codegen Drizzle (es el objetivo del cutover) y **re-aplicar encima** la customización legítima que el diff revele (secuencia stash → accept → re-apply). El código hand-written que vivía dentro de un módulo generado se trata como parte del port de D3.

### D3 — Port hand-written: cuatro familias, TDD por familia

El código Sequelize escrito a mano se porta en cuatro familias, cada una con su patrón de destino:

- **(a) `include` → nodos del Aurora Query DSL.** `constraint: { include: [{ association: 'role' }] }` se reescribe a la forma DSL: cargar hijos = bloque `relations` (`relations: { role: true }`); filtrar padres por hijo = clave de relación dentro de `where` (`where: { role: { name: { iLike: '%x%' } } }`, EXISTS). Se respeta la separación explícita que F1 introdujo (dar-forma-a-hijos ≠ filtrar-padres). Ficheros: `reporting-get-reporting-catalog`, `o-auth-resolve-application-client` + `o-auth-authenticate-application`, `o-auth-create-token-refresh`, `dashboard-my-layout`, `iam-find-user-by-username-password`, `iam-account` create/update handlers, `hub-get-apps` + `hub-create-app`, y los adapters `@bridges/o-auth/client/o-auth-client-reader` + `@bridges/iam/account/iam-account-loader`, más el seeder `@api/iam/iam-bootstrap.seeder`.
- **(b) `Transaction` → `tx` callback-scoped.** Sequelize pasa un objeto `Transaction` por `repositoryOptions.transaction`; Drizzle usa transacciones callback-scoped (`db.transaction(async tx => …)`) y F1 ya thread-ea el handle `tx` por `repositoryOptions.transaction`. El port cambia el sitio que **abre** la transacción (el provisioner de o-auth y análogos) para envolver el trabajo en el callback de Drizzle y pasar el `tx` resultante por `repositoryOptions`. Ficheros: `@bridges/o-auth/application/o-auth-application-provisioner.adapter` y los 5 análogos. **Load-bearing**: las reglas de atomicidad (`BR-HUB-APP-014`/`BR-HUB-APP-015`, `BR-OAUTH-AUTHCODE-001`) deben mantenerse idénticas — la provisión/deprovisión de siete escrituras sigue siendo atómica bajo el `tx` de Drizzle.
- **(c) SQL crudo → cliente `pg` / `pg.Pool`.** El `report-db-pool.provider` construye hoy su **propio** `Sequelize` como pool read-only del report-engine → pasa a `pg.Pool` (misma lectura de env, mismo fail-closed en prod de D4 del report-engine). `report-query.builder`/`report-preflight.service` (`sequelize.query`) → cliente `pg`. Los servicios/handlers de `tools` (`@InjectConnection` + `QueryTypes.RAW` + introspección `pg_proc`) y los advisory-locks (`token-retention.service`, `northwind-stock.scheduler`) → cliente `pg` sobre el pool de la conexión Drizzle (o el token de conexión que exponga `DrizzleConfigModule`). **Load-bearing**: el port del `report-engine` preserva el scope-por-tenant (`BR-REPORT-001`) y la whitelist (`BR-REPORT-002`); el port del scheduler de northwind preserva la exclusión mutua del advisory-lock.
- **(d) Limpieza `dataValues`.** Los idioms que leen `instance.dataValues`/`_previousDataValues` (internos de Sequelize) se sustituyen por el acceso plano a la fila que devuelve `.returning()` del motor Drizzle.

**Test strategy y runner.** Runner del backend: **`pnpm --filter aurora-back test`** (jest), scopeado al fichero/patrón bajo test — nunca la suite entera durante el desarrollo. **TDD activo** (tier Complex) para todo el código hand-written portado de las familias (a)–(d): red → green → refactor, el test que falla primero, luego el port. Los tests de handler siguen las convenciones del skill `catalyst-backend-testing` (mock de `HandlerMeta` con `timezone` + `repositoryOptions`, `EventEmitter2` mockeado para `@EmitEvent`, seed `dPermissions.all` para endpoints `@Auth`). e2e de aceptación en `backend/test/acceptance/<bc>/` (jest `test:e2e`) para los BCs con suite existente (`authentication`, `health`, `hub`, `o-auth`, `reporting`). El código **generado** por la CLI de F2 **no lleva TDD** (es artefacto que la próxima regen pisa — HR-CODEGEN-001); su verificación es compilación + suite del módulo + boot smoke.

### D4 — Giro del binding DI y del contrato de wire (un solo commit de flip, tras la regen+port)

El flip se hace **después** de que todos los BCs estén regenerados y portados, en una unidad coherente para que el backend no quede en un estado medio-Sequelize medio-Drizzle en ninguna commit intermedia salvo por diseño:

1. `@aurora/core.module.ts`: `SequelizeConfigModule` → `DrizzleConfigModule.forRoot(...)` con los esquemas + `defineRelations` por BC ensamblados (los que la regen de D1 emitió).
2. `criteria-config.module.ts`: binding `ICriteria` de `SequelizeCriteria` → `DrizzleCriteria` (activa el `DrizzleCriteriaConfigModule` dormido de F1).
3. `core.graphql`: input SDL `QueryStatement` → `AuroraQueryStatementInput` (D6 de F2) y reescritura del doc-comment de ~380 líneas para documentar el Aurora Query DSL (`where`/`relations`/`order`/agregación) en vez de las opciones Sequelize.
4. Regenerar los tipos `@api/graphql` del backend (`pnpm --filter aurora-back graphql:types`) para que el nuevo input SDL produzca sus tipos TS.

**Por qué el flip al final y no incremental por BC:** `ICriteria` es un binding `@Global` único; no se puede bindear a dos motores a la vez por BC. El motor efectivo es global, así que la regen+port debe estar completa antes de girar el binding. La ventana de rotura del wire (frontend) es inherente y se cubre con la coordinación F4 (D9), no con un flip incremental que no es posible.

### D5 — Paquetes scaffold de la CLI: portar en F3 (no diferir)

Los ~150 ficheros `.ts`/`.graphql` planos bajo `aurora-catalyst-cli/src/templates/backend/packages/{iam,o-auth,hub,authorization-code,queue-manager}` son **scaffolds init-only** (los emite `catalyst new`, no regeneran vía `.eta`): reflejan el código hand-written+generado del consumidor. **Decisión: se portan en F3**, como espejo mecánico del port del consumidor, mientras el conocimiento está fresco.

**Por qué ahora y no en un change propio:** el port del scaffold es idéntico al del consumidor (mismas cuatro familias de D3 sobre las mismas formas de código); hacerlo aquí evita drift entre lo que la CLI scaffolda y lo que el consumidor ya corre. **Alternativa considerada** — diferir a un change propio: deja la CLI entregando scaffolds con persistencia Sequelize rota (no compilan contra el `core-back` de F1) a cualquier proyecto nuevo durante la ventana F3→ese-change; se rechaza. El scaffold es código plano (scaffold, no codegen): se edita directamente, no hay `.eta` que regenere.

### D6 — Eliminación de dependencias Sequelize la ÚLTIMA, con orden obligado

`sequelize`, `sequelize-typescript`, `@nestjs/sequelize`, `pg-hstore` salen de `backend/package.json`; `pg` y `drizzle-orm` se quedan. **Orden obligado** (gotcha verificado): `pg-hstore` **no** puede salir antes que `sequelize` — Sequelize hace un `require('pg-hstore')` incondicional con dialecto postgres, así que quitar `pg-hstore` con Sequelize aún presente rompe el arranque. Salen **juntas**, y solo **después** de que `rg` reporte **cero** imports de Sequelize en `backend/src` (todos los módulos regenerados + hand-written portados + wire/DI girado). Es la última tarea de la fase, con su propia verificación: `rg` cero + `pnpm --filter aurora-back test` verde + boot smoke contra un Postgres real (docker) + e2e de aceptación.

### D7 — Gaps de paridad diferidos por F1/F2: ninguno bloquea F3 (verificado por grep)

F1/F2 documentaron limitaciones diferidas. F3 las resuelve por **enumeración de consumidores reales**, no por implementación especulativa:

- **(e) `keysetPaginate`/`getRaw` no implementados en el motor Drizzle** → `rg` reporta **cero** consumidores en `backend/src`. F3 **no** los implementa en core-back ni porta call sites (no los hay). Siguen siendo gap documentado, diferido a quien los necesite.
- **Auditoría BULK_* → por-fila (desviación deliberada de F1)** → `rg` reporta **cero** consumidores que filtren/cuenten `BULK_UPDATED`/`BULK_DELETED`. La desviación aterriza en nadie; no hay adaptación que hacer. Documentado.
- **(c) coerción de agregación agrupada (strings del driver pg)** → el consumidor de agregación es el `report-engine`, que en F3 pasa a **SQL crudo vía cliente `pg`** (D3c), no consume el bloque de agregación del repositorio Drizzle. La limitación (c) no se dispara; se documenta que si un consumidor futuro leyera bloques de agregación agrupada del repositorio, debe coercer.
- **(f) timezone en filtros de fecha** → **cerrada por F2** (`DrizzleCriteria` ya normaliza por `cQMetadata.timezone`). El flip DI de D4 la vuelve observable ya funcionando.
- **(a) order-by-relation-column to-many puede duplicar padres** y **(b, F2) convención de nombres FK del pivote / PK del padre = `id` / pivotes mismo-BC** → riesgos **aceptados y arrastrados**: se vuelven observables al regenerar+arrancar. La cobertura es el boot smoke + e2e de aceptación + los listados reales; si un listado ordena por columna de relación to-many o un pivote viola la convención, se detecta ahí y se acota (ver Risks).

## Limitaciones conocidas (F3)

Estas limitaciones son **conocidas y deliberadas** (o diferidas con causa explícita), no bugs pendientes de triage. Se documentan aquí para que un futuro lector no las redescubra como regresión.

- **(a) ~309 resolvers/controllers generados siguen tipando `constraint`/`queryStatement` como `QueryStatement` (legado) en vez de `AuroraQueryStatement` (DSL de F3)** — verificado con `rg -o ": QueryStatement\b" backend/src --type ts | wc -l` (1392 apariciones del patrón `: QueryStatement` como tipo de parámetro en todo `src`) filtrado a rutas `/resolvers/|/controllers/` → **309** ficheros. Ejemplo verificado: `iam/tag`'s resolvers (`@Args('constraint') constraint?: QueryStatement`, aún sin regenerar) frente a `reporting/report-category`'s resolvers (ya regenerados, `@Args('constraint') constraint?: AuroraQueryStatement`). En runtime esto **no rompe nada**: `QueryStatement`'s campos son todos opcionales/`any`, así que un valor `AuroraQueryStatement`-shaped es estructuralmente asignable al tipo legado sin cast (es literalmente el mecanismo con el que `DrizzleCriteria.implements()` tiende el puente entre el port viejo y el DSL nuevo — ver comentario en `drizzle.criteria.ts`). Lo que queda desalineado es solo la ANOTACIÓN de tipo TypeScript, no el contrato en ejecución. Retipar los ~309 call sites (y, más adelante, migrarlos a `ICriteria`/`core-front`) aterriza con el trabajo de **F5**, no de F3 — F3 solo necesitaba que el VALOR en runtime fuera correcto; regenerar masivamente esos ficheros ahora sería trabajo desechado en cuanto F5 toque los mismos ficheros por otro motivo.

- **(b) Los schemas Drizzle de consumidor (`backend/src/@app/**/infrastructure/drizzle/*.schema.ts`) son mapeos DE SOLO CONSULTA sobre una base de datos física SIN CAMBIOS — nunca son la FUENTE de una migración `drizzle-kit`.** La base de datos física la sigue gobernando Sequelize (sus modelos + el histórico de migraciones existente); Drizzle únicamente LEE esa forma ya materializada (D3c). Por diseño, esto abre brechas de fidelidad entre el `pgTable(...)` que el CLI emite y lo que `drizzle-kit generate` produciría inspeccionando el DDL real — **deliberadas, no bugs**:
  - **Fidelidad de enums**: los `ENUM` de Postgres no se declaran vía `pgEnum(...)` en los schemas de consumidor — se tipan como columna de texto plano y el valor se valida en la capa de aplicación (`FieldSchema` con `type: 'enum'`), igual que hacía Sequelize. `drizzle-kit generate` sí emitiría `pgEnum`.
  - **Fidelidad de FK**: las columnas que representan una FK (`avoidConstraint: true` es la convención dominante en `blueprint/**/*.aurora.yaml`, ver `hub/app.aurora.yaml` y `reporting/report.aurora.yaml`) se declaran como `uuid(...)` plano, sin `.references(() => otraTabla.columna)` — no hay constraint física que `drizzle-kit` pudiera introspectar como tal.
  - **Fidelidad de identidad/secuencia**: los `id` UUID se declaran `uuid('id').primaryKey()` sin `.default(sql\`gen_random_uuid()\`)` (el valor lo genera la capa de aplicación, no la base de datos) y los campos `bigint` autoincrementales (`rowId`) no declaran `.generatedAlwaysAsIdentity()` — la secuencia real la crea y gestiona Sequelize.

  Ninguna de estas tres brechas bloquea F3: son la consecuencia directa de D3c (Drizzle en modo lectura/consulta; Sequelize sigue siendo dueño del DDL). Si una fase futura migra el DDL a `drizzle-kit` como fuente de verdad del esquema, estas tres fidelidades habría que cerrarlas explícitamente en ese momento — no antes.

- **(c) `reportingReportFavorite.account` (relación cross-BC del pivote de favoritos de `reporting` hacia `IamAccount`) — resuelto, no diferido.** Se investigó si la relación se había perdido en la regen: el `favorites` many-to-many de `blueprint/reporting/report.aurora.yaml` sí declara el pivote `ReportingReportFavorite.accountId → IamAccount` (con `avoidConstraint: true`, sin FK física — convención estándar para relaciones cross-BC), y el GraphQL generado (`reporting-report-favorite.graphql`) expone `account: IamAccount` como campo seleccionable. Sin la entrada en `crossBcRelations`, cualquier selección GraphQL de ese campo habría reventado en `PgDialect.buildRelationalQuery` ("Cannot read properties of undefined (reading 'targetTable')") — el mismo modo de fallo que `hubApp.application` ya documentaba. Se añadió `reportingReportFavorite.account` a `crossBcRelations` en `aurora-drizzle-schema.ts`, mirroring exactamente la entrada de `hubApp.application` (ver `aurora-drizzle-schema.spec.ts` para el test que lo pin-ea).

  **Hallazgo relacionado, NO resuelto en este barrido**: `hubAppAccount.account → IamAccount` (el pivote de favoritos/posiciones del launchpad de `hub`) tiene el **mismo shape exacto** — mismo `avoidConstraint: true`, mismo GraphQL expone `account: IamAccount` en `hub-app-account.graphql` — y **tampoco** está en `crossBcRelations`. Es la misma clase de bug latente, sin disparar todavía porque no se verificó aquí si algún consumidor real selecciona ese campo por GraphQL hoy. Queda fuera del alcance de este barrido (acotado a `report.accounts`); se recomienda un fix idéntico (mirroring el de `reportingReportFavorite.account`) como fast-follow antes de que F3 se integre con F4.

- **(d) Scaffold de la CLI (`aurora-catalyst-cli`): punto de ensamblaje de schemas Drizzle SIN mecanismo de auto-registro todavía.** El template raíz de aplicación ahora incluye un fichero semilla VACÍO de ensamblaje de schemas (`src/templates/backend/application/src/@aurora/persistence/aurora-drizzle-schema.ts`, exportando `auroraDrizzleSchema = {}` / `auroraDrizzleRelations = {}`) para que un `catalyst new` desnudo compile y `DrizzleConfigModule.forRoot(...)` resuelva `DRIZZLE_CONNECTION` (verificado con smoke DI). SIN EMBARGO, deliberadamente NO existe aún un mecanismo de installer que auto-registre los schemas/relations por-BC de un paquete en ese fichero semilla al ejecutar `catalyst add back <paquete>` (tampoco existe en la CLI un template del `<bc>.relations.ts` consolidado — ese fichero es output de codegen `.eta` de `catalyst generate`). Consecuencia: en un proyecto recién scaffoldeado, los schemas/relations de un BC añadido no quedan registrados en la conexión Drizzle hasta que aterrice el trabajo pendiente del generador de la CLI (el equivalente CLI del flip DI/wire del grupo 12 del consumidor): un nuevo template `.eta` de `.relations.ts` + un paso ts-morph de append análogo a `wireBridgesModule`. Este aplazamiento fue una decisión explícita de este barrido de fixes, no un descuido.

### D8 — Feature branch + merge/deploy coordinado con F4 (ventana de rotura del wire)

Todo F3 vive en una **feature branch**. El contrato de wire cambia (D4), así que el frontend actual deja de casar con el backend en cuanto el flip aterriza. **No se mergea ni despliega F3 en solitario**: se integra con F4 (que gira el frontend al nuevo contrato) en una ventana coordinada. Rollback = no mergear (la rama queda aislada); el `main` sigue 100% Sequelize y funcional hasta que F3+F4 entran juntas.

### D9 — Gates: `/security-review` REQUERIDO + `judgment-day`

- **`/security-review` (contexto fresco) — REQUERIDO** (a diferencia de F2, que lo omitió justificado): el diff de F3 **toca superficie de seguridad** — handlers de `iam`/`o-auth` (autenticación: `iam-find-user-by-username-password`, `o-auth-authenticate-application`, flujo de emisión de token), los data paths que alimentan a los guards (el DSL que ahora resuelve `dPermissions`), y el **swap del contrato de `core.graphql`** (la frontera de wire). Se corre antes del gate de verificación y se arreglan los hallazgos confirmados. Foco: que el port a DSL no reintroduzca la superficie de inyección que el validador whitelist de F1 cerró, y que la atomicidad transaccional portada no abra ventanas de estado inconsistente en auth.
- **`judgment-day` (tier Complex, contexto fresco)**: revisión dual ciega → fix → re-judge, antes de merge. Debe juzgar **calidad de tests**: cada test del código portado debe FALLAR si se rompe la lógica que cubre (un test que pasa igual con la semántica Sequelize vieja es tautológico).

## Risks / Trade-offs

- **[Ventana de rotura del wire para el frontend]** → Mitigación: feature branch (D8); merge/deploy solo coordinado con F4; `main` permanece funcional.
- **[Regen masiva de 33 módulos con `.origin` que oculta customización legítima]** → Mitigación: reconciliación por hunk (D2), nunca `accept` a ciegas; `git status`/`diff` antes de adoptar; el port de la customización se trata como código hand-written (D3, con TDD).
- **[Atomicidad transaccional al pasar de `Transaction` a `tx` callback-scoped]** → Mitigación: TDD de las reglas de atomicidad (`BR-HUB-APP-014`/`-015`, `BR-OAUTH-AUTHCODE-001`); e2e de aceptación de `hub`/`o-auth`; `/security-review` sobre los paths transaccionales de auth.
- **[order-by-relation-column to-many duplica padres (limitación (a) de F1, no implementada)]** → Mitigación: se vuelve observable en boot smoke + listados reales; si un listado real la dispara, se acota puntualmente (no se implementa el DISTINCT/GROUP BY genérico en F3 salvo que un consumidor lo exija).
- **[Convención FK del pivote / PK del padre = `id` / pivotes mismo-BC (limitaciones de F2)]** → Mitigación: al regenerar cada BC se verifica compilación del `defineRelations` y de los hooks m2m; un pivote que viole la convención rompe el typecheck (rojo, no fallo silencioso) y se corrige en el YAML o en el port.
- **[report-engine: pool propio Sequelize→`pg.Pool` + SQL crudo]** → Mitigación: preservar el fail-closed en prod (D4 del report-engine) y el scope-por-tenant/whitelist (`BR-REPORT-001`/`-002`); tests de `report-query.builder`/`report-preflight` y e2e de `reporting`.
- **[Scaffolds de la CLI portados sin ejercicio real (init-only)]** → Mitigación: espejo mecánico del port del consumidor ya verificado; un `catalyst new` smoke opcional valida que el scaffold compila contra el `core-back` de F1.
- **[Coexistencia temporal medio-Sequelize durante la regen por BC]** → Mitigación: el binding DI global (`ICriteria`) no se gira hasta que la regen+port está completa (D4); durante la regen por BC el backend no arranca en verde end-to-end, y es esperado (la fase se verifica por compilación + suite por BC, boot smoke solo tras el flip).

## Migration Plan

1. Crear la feature branch de F3 (aislada de `main`).
2. Regenerar por BCs en orden de dependencia (D1): `tools` → `iam` → `o-auth` → `hub` → `dashboard` → `reporting` → `northwind` → `sap-integration` → `partner`; `queue-manager` verificado. Por cada BC: regen de todos sus módulos, reconciliación `.origin` (D2), compilación del BC.
3. Portar el código hand-written por familias (D3), con TDD, entrelazado con el BC al que pertenece cada fichero.
4. Portar los scaffolds de la CLI (D5).
5. Girar el binding DI + contrato de wire (D4) en una unidad coherente; regenerar `@api/graphql`.
6. Boot smoke contra Postgres real (docker) + suite completa (`pnpm --filter aurora-back test`) + e2e de aceptación.
7. `/security-review` (fresco) → fix. `judgment-day` (fresco) → fix → re-judge.
8. **La última**: eliminar las deps Sequelize (D6, orden obligado) con `rg`-cero + suite + boot smoke.
9. **No mergear en solitario**: integrar con F4 en ventana coordinada. Rollback = no mergear (rama aislada).

## Open Questions

- **Token de conexión para el SQL crudo de `tools`/advisory-locks**: ¿el SQL crudo portado consume el `pg.Pool` interno de `DrizzleConfigModule` (vía un accessor del token `DRIZZLE_CONNECTION`) o un `pg.Pool` propio análogo al del report-engine? Se resuelve en implementación al tocar el punto concreto; el default recomendado es reutilizar el pool de la conexión Drizzle para no multiplicar pools.
- **Un solo commit de flip vs. flip + regen de `@api/graphql` en dos pasos**: mecánico; lo fija el implementador según el diff (D4 no depende del número de commits, sí de que la regen+port esté completa antes del flip).
