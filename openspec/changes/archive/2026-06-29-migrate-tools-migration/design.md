## Context

El agregado `migration` (BC `tools`) gobierna en Aurora legacy las migraciones de base de datos: scripts imperativos de un solo uso que evolucionan el esquema o los datos (DDL/DML). Es una **capa de gobernanza** —no es lógica de negocio— con tres operaciones: instalar (up), desinstalar (down) y desplegar el batch pendiente (run-scripts).

El esquema destino ya existe en `cliter/tools/migration.aurora.yaml`. Difiere del legacy en `timestamp`→`dateTime` (igual que pasó con key-value y procedure, ya migrados) y en la **eliminación del campo `version`** que introduce este change (D2). El módulo **no está generado**: el BC `tools` ya existe en aurora-catalyst (lo creó key-value, y procedure ya añadió su agregado), pero `migration` no tiene código.

El legacy es la referencia funcional, NO el patrón a copiar. Tiene los MISMOS defectos que procedure ya corrigió, más uno propio (el gate de versión):

1. **DDL sin transacción**: ejecuta cada script en un bucle suelto; un fallo a mitad de batch deja la BD a medias y, en el siguiente run, re-ejecuta lo ya aplicado (doble ejecución).
2. **Modo de ejecución incorrecto**: ejecuta DDL con `QueryTypes.SELECT` hardcodeado (modo para queries que devuelven filas, no para DDL).
3. **Gate de versión frágil**: `run-scripts` desplegaba solo `version <= versión del package.json de la app`, con un bug de `SUBSTRING(version FROM 2)` que asume que toda `version` empieza por un carácter de prefijo descartable. Acopla el deploy de BD al versionado de la app.
4. **`WHERE` con objeto crudo**: filtra por `{id:[...]}` directamente, no por el enum `Operator` canónico de Aurora.
5. **Errores silenciados**: los fallos de ejecución solo se loguean; la UI nunca se entera.
6. **Fuente de verdad equivocada**: los scripts viven en un array TS (`src/assets/tools/migrations`) y el seeder hace upsert por un UUID hardcodeado, no por clave natural.

**Conceptual: migración ≠ procedure.** Un `procedure` es un objeto VIVO del catálogo de Postgres (una función/trigger que existe en `pg_proc`/`pg_trigger`); tiene revisiones sucesivas del MISMO objeto y puede sufrir *drift* (alguien lo altera fuera de banda), de ahí su hash de definición viva y su `check-script`. Una `migration` es un **script imperativo de un solo uso**: se aplica una vez, evoluciona el esquema/datos, y no deja un objeto introspeccionable cuya definición se pueda comparar después. Por eso este change **no migra el drift**: ni `check-script`, ni `hash`, ni `isUpdated`, ni `checkedAt`, ni `pg_get_*def`, ni un campo `type`. El estado de una migración es binario (`isExecuted`) con su sello temporal (`executedAt`).

Las decisiones vienen de una sesión de diseño previa y se capturan tal cual (no se reabren). Tier: **Complex** (volumen de código custom + flujos fuera de la forma estándar list+detail).

## Goals / Non-Goals

**Goals:**

- Migrar `ToolsMigration` a aurora-catalyst como módulo generado por CLI (CRUD) + 3 endpoints de ciclo de vida custom (up/down/run).
- Mover la fuente de verdad de los scripts a **ficheros `.sql` PLANOS versionados en git**, abandonando el array TS y el upsert por UUID.
- Corregir en el destino los defectos del legacy: transaccionalidad, modo de ejecución `QueryTypes.RAW`, eliminación del gate de versión, `Operator` canónico, propagación de errores, clave de conflicto natural.
- Reutilizar el patrón de `procedure` (mismo BC `tools`) adaptado: SIN drift, SIN `type`, layout plano, orden por `executionOrder`.
- UI list+detail read-only con las 3 acciones y badges de estado, i18n.

**Non-Goals:**

- **Detección de drift** (no aplica a migraciones; no hay objeto vivo que introspeccionar). Ningún `check-script`, `hash`, `isUpdated`, `checkedAt`.
- **Gate de versión de app** (eliminado; el orden es puramente correlativo por `executionOrder`).
- Editar scripts desde la UI (los scripts vienen de fichero; la UI es read-only para ellos).
- Migración de datos (módulo nuevo; sin filas legacy que traer).
- Cambios al BC `tools` más allá de añadir `migration` (key-value y procedure no se tocan).
- Re-aplicar una migración ya ejecutada (`isExecuted=true` la excluye del batch; revertir es responsabilidad explícita del down-script).

## Decisions

### D1 — `migration` ≠ `procedure`: SIN drift, estado binario

Una migración es un script imperativo de un solo uso, NO un objeto vivo del catálogo de Postgres. Consecuencias, todas deliberadas:

- **NO se migra `check-script`.** Quedan solo 3 `additionalApis`: `up-script`, `down-script`, `run-scripts` (ya declarados en el YAML).
- **NO existen los campos `hash`, `isUpdated`, `checkedAt`** ni un campo `type`. El esquema destino ya está libre de ellos (a diferencia de procedure).
- **NO hay introspección de catálogo** (`pg_get_functiondef`, `pg_get_triggerdef`, `pg_proc`, `pg_trigger`). El servicio de ejecución solo ejecuta el DDL y actualiza flags; no captura ni recomputa ninguna definición viva.
- **El estado es binario**: `isExecuted` (¿aplicada?) + `executedAt` (¿cuándo?).

**Por qué SIN drift:** el drift de procedure detecta que la definición VIVA de un objeto del catálogo divergió de lo desplegado. Una migración no deja un objeto cuya definición se pueda comparar (puede haber creado tablas, insertado datos, alterado columnas…); preguntar "¿ha cambiado la definición de la migración?" no tiene sentido —la migración ya ocurrió—. Modelar drift aquí sería maquinaria muerta. El contraste con procedure es la pieza conceptual clave de este change: misma carcasa (BC `tools`, ciclo up/down/run, ficheros `.sql`, seeder de arranque), naturaleza distinta (one-shot imperativo vs objeto vivo versionado).

**Trade-off:** si un operador altera a mano lo que una migración aplicó, la plataforma no lo detecta. Es correcto: esa detección, si se quiere, es responsabilidad de un `procedure` (objeto vivo), no de una migración (evento histórico).

### D2 — Eliminar el campo `version` + orden puramente correlativo (sin gate de app)

Se **elimina** la propiedad `version` (`varchar(16)` semver) y su índice de `cliter/tools/migration.aurora.yaml`. Modelo final: `id`, `rowId`, `name`, `executionOrder`, `isActive`, `isExecuted`, `upScript`, `downScript`, `executedAt`, `createdAt`, `updatedAt`, `deletedAt`.

Consecuencia directa sobre el gating de `run-scripts`:

- **Legacy**: desplegaba las migraciones con `version <= versión del package.json de la app`, ordenando por `string_to_array(SUBSTRING(version FROM 2), '.')`. Dos defectos: acopla el deploy de BD al versionado de la app, y el `SUBSTRING(version FROM 2)` asume que toda `version` empieza por un carácter de prefijo (p. ej. `v`) que se descarta —un bug latente si alguna `version` no lo lleva—.
- **Nuevo modelo**: `run-scripts` aplica `WHERE isActive=true AND isExecuted=false ORDER BY executionOrder ASC`, en una sola transacción. El orden de aplicación lo determina **solo** `executionOrder` (derivado del prefijo `<NNN>` del fichero). No hay ningún gate contra la versión de la app.

**Por qué `executionOrder` y no `version`:** una migración no tiene "versiones" del mismo artefacto —cada migración es un evento único e irrepetible—. Lo único que importa es el ORDEN total de aplicación entre migraciones distintas. `executionOrder` (entero, ya en el esquema) lo expresa directamente; `version` era una semántica importada de procedure que aquí no encaja y traía el gate frágil.

**Por qué entero global y no por-nombre (contraste con procedure D2):** en procedure el correlativo era por-objeto (revisiones del mismo procedure). Aquí `executionOrder` es **global**: ordena todas las migraciones entre sí, como una secuencia de eventos. No hay scope por `name`.

**Trade-off:** el operador es responsable de asignar `<NNN>` sin colisiones (el prefijo del fichero es la fuente). Una colisión de `executionOrder` deja el orden relativo de esas dos migraciones indefinido; convención: `<NNN>` estrictamente creciente y único (igual que las herramientas de migración clásicas).

### D3 — Fuente de verdad: ficheros `.sql` PLANOS versionados en git + seeder de arranque

Los scripts viven en `backend/src/database/migrations/<NNN>_<slug>.sql`, layout **PLANO** (sin subcarpetas por nombre):

- `<NNN>` es el prefijo numérico que deriva `executionOrder` (p. ej. `0001`, `0002`).
- `<slug>` deriva `name` (p. ej. `0001_create_users_table.sql` → `name = "create_users_table"`, `executionOrder = 1`).
- Cada fichero contiene AMBAS secciones, up y down, separadas por el delimitador convencional:

```sql
-- @up
ALTER TABLE "User" ADD COLUMN "phone" varchar(32);

-- @down
ALTER TABLE "User" DROP COLUMN "phone";
```

Un **servicio seeder de arranque** (`ToolsLoadMigrationsService`, `OnApplicationBootstrap`, análogo del `ToolsLoadProceduresService`) parsea el árbol plano de ficheros, separa up/down por el delimitador, deriva `executionOrder` del prefijo y `name` del slug, y hace **upsert** de las filas `ToolsMigration`.

**Por qué PLANO y no subcarpetas por nombre (contraste con procedure D1):** en procedure cada objeto tenía MÚLTIPLES revisiones (`<name>/1.sql`, `<name>/2.sql`…), de ahí la subcarpeta por nombre. Una migración es un **evento único**: un fichero = una migración, sin revisiones. El layout plano lo refleja —no hay un "segundo `.sql`" de la misma migración—. Es el layout que usan las herramientas de migración clásicas (Flyway, node-pg-migrate): una carpeta, un fichero por migración, ordenados por prefijo numérico.

**Por qué ficheros git y no array TS ni UI:** cada migración pasa por git → historial, blame, PR review con diff SQL limpio. El array TS del legacy (`src/assets/tools/migrations`) mezclaba migraciones no relacionadas en un fichero gigante y guardaba el SQL como string TS (sin highlight, sin lint).

**Trade-off:** el seeder corre en cada arranque y debe ser idempotente y fail-fast (D5). El parseo del delimitador es una micro-gramática propia (decisión consciente: simple y explícita > dependencia externa) — se reutiliza la función pura `toolsParseMigrationSql` (análoga de `toolsParseProcedureSql`, pero SIN derivar `type`, porque no existe).

### D4 — Deploy transaccional + `QueryTypes.RAW` (el fix de consistencia/seguridad)

PostgreSQL tiene **DDL transaccional**. Se explota:

- **Cada deploy individual** (up-script / down-script) envuelve en UNA transacción la ejecución del DDL + la actualización de flags (`isExecuted`, `executedAt`). Si el DDL falla, la transacción hace rollback y los flags NO quedan inconsistentes con la BD real.
- **`run-scripts`** corre el **batch completo en UNA sola transacción** (todo-o-nada). Si la migración 7 de 10 falla, las 6 anteriores hacen rollback; no queda BD a medio aplicar (corrige el `no-transaction` y la `doble-ejecución` del legacy de un golpe).

El DDL se ejecuta con el **modo correcto**: `QueryTypes.RAW` (no el `QueryTypes.SELECT` hardcodeado del legacy).

**Por qué un servicio de ejecución raw-SQL propio** (`@app/tools/migration/shared/services/`, `ToolsExecuteMigrationService`): se necesita abrir la transacción, ejecutar el DDL con `QueryTypes.RAW` y actualizar flags dentro del mismo `t`. Es el análogo del `ToolsExecuteProcedureService`, pero **mucho más simple**: NO captura hash de definición viva, NO introspecciona el catálogo, NO ramifica por `type`. Solo: abrir tx (o unirse a una externa que pasa `run-scripts`) → ejecutar DDL `QueryTypes.RAW` → actualizar flags → en fallo, dejar que Sequelize haga rollback y lanzar `HttpException` normalizada (D5).

**Por qué `Operator` canónico en el `WHERE`:** el legacy filtraba `{id:[...]}` crudo. El nuevo `run-scripts` usa la forma canónica de Aurora (`QueryStatement` con `Operator.and`/igualdad por `{ campo: valor }`), igual que el `run-scripts` de procedure. Es consistente con el resto del backend y evita el smell de filtros ad-hoc.

**Trade-off:** un batch en una sola transacción es todo-o-nada; un fallo aborta el batch entero. Deliberado: la consistencia vale más que el progreso parcial. El operador ve el error (D5) y corrige la migración que falla.

### D5 — 3 endpoints vía `additionalApis`, gobernanza pura, build-it-right

Los 3 endpoints ya están declarados en el YAML (`up-script`, `down-script`, `run-scripts`, mutations POST). El CLI hace scaffold de los stubs handler/controller/resolver; se rellena la lógica por `catalyst-handler-composer` (refinar payload → auth → return → services → lógica). Es **gobernanza/ciclo de vida**, NO ejecución de negocio.

Semántica de flags por endpoint (alineada con procedure, adaptada a SIN drift):

- **`up-script`**: ejecuta `upScript` en transacción; pone `isExecuted=true`, `executedAt=now()`. **NO toca `isActive`** (controlado por el usuario — D6).
- **`down-script`**: ejecuta `downScript` en transacción; pone `isExecuted=false`, `executedAt=null`. **NO toca `isActive`**.
- **`run-scripts`**: selecciona `WHERE isActive=true AND isExecuted=false ORDER BY executionOrder ASC`, despliega todas en UNA transacción; por cada una pone `isExecuted=true`, `executedAt=now()`.

Fixes build-it-right en los handlers:

- **Modo y transacción correctos** (D4): `QueryTypes.RAW`, todo dentro de la transacción.
- **`Operator` canónico** en el `WHERE` de `run-scripts` (D4), nunca `{id:[...]}` crudo.
- **Propagación de errores**: los fallos del DDL se **normalizan y propagan a la UI** vía el pipeline de error de Aurora (`HttpException` con `translation` + `params` → ErrorLink → toast). El mensaje crudo de Postgres se loguea server-side, nunca se filtra al cliente (corrige el silenciado del legacy sin filtrar internals). Claves i18n nuevas en backend.

**Sin inyección de nombre en SQL:** a diferencia de procedure (que resolvía el `oid` por nombre y debía parametrizar el lookup al catálogo), migration **no consulta el catálogo por nombre**: ejecuta DDL textual que viene del fichero `.sql` versionado, no de input de usuario. El fix (d) "filtros con `Operator` canónico, nunca `{id:[...]}` crudo" cubre la superficie de query de este agregado; no hay lookups a `information_schema`/`pg_catalog` que parametrizar porque no se hacen.

**Por qué `additionalApis` y no flujos hand-written:** son verbos custom SOBRE el agregado `ToolsMigration` (operan sobre sus filas, en su BC), encajan en el scaffold del CLI. No son flujos protocolarios multi-transport (no hay dispatch por discriminador). **HR-FLOWS-001 COMPLY**: si alguno creciera a flujo a mano, su forma se gobernaría por esa regla (subdirs + composite handler, dispatch no duplicado).

**Trade-off:** el scaffold del CLI emite stubs que hay que rellenar a mano (código custom dentro de ficheros `@aurora-catalyst-generated`, editables, reconciliados por `.origin` — **HR-CODEGEN-001 COMPLY**, **HR-MODULES-001 COMPLY** por barrel-and-spread). Se acepta el ciclo `.origin`.

### D6 — `isActive` controlado por el usuario; Frontend list + detail read-only

- **`isActive` controlado por el usuario** (igual que procedure): el seeder registra `isActive:false`. `up-script` y `down-script` NO tocan `isActive`. `isActive` es la opción de inclusión del operador en el batch de `run-scripts` (que filtra `isActive=true`). Activarla/desactivarla es una edición normal del agregado (update), no un efecto de instalar/desinstalar.
- **`detailMode: view`** (no dialog): el detalle muestra los scripts up/down en un **visor de código read-only**. Los scripts vienen de fichero (D3), no se editan en UI.
- **Las 3 acciones** como botones: install (up-script) y uninstall (down-script) con **diálogos de confirmación**; run-scripts global con confirmación.
- **Badges de estado**: `isExecuted` y `isActive` como badges en list y detail. (NO hay badge de drift — no existe `isUpdated`.)
- **Feedback de errores**: los fallos de ejecución (propagados por D5) se muestran al usuario (toast vía `GRAPHQL_ERROR_HANDLER`).
- Todo **i18n** (Transloco; scope del BC `tools`).
- Ubicación: `frontend/src/app/domains/admin/bounded-contexts/tools/migration` (data-access + features). El BC `tools` ya existe; se registra nav/rutas/i18n del nuevo módulo.

**Por qué read-only para los scripts:** la fuente de verdad es git (D3). Permitir editar en UI crearía dos fuentes de verdad. La UI consume y opera, no edita el SQL.

### Test strategy y runner

TDD ACTIVO para todo el código hand-written (Complex). Red → green → refactor: test que falla primero, luego implementación.

- **Backend runner**: `pnpm --filter aurora-back test -- <fichero bajo test>` (scope, no la suite entera).
- **Frontend runner**: `pnpm --filter aurora-front test -- <fichero bajo test>`.
- **Qué se testea por TDD**: la función pura de parseo (`toolsParseMigrationSql`: delimitadores presentes/ausentes, secciones vacías, nombra el fichero en el error), el seeder de arranque (`ToolsLoadMigrationsService`: upsert por `name`, `executionOrder` del prefijo, idempotencia, fail-fast en fichero malformado), el servicio de ejecución (`ToolsExecuteMigrationService`: `QueryTypes.RAW`, rollback en fallo, flags dentro de la tx), y los 3 handlers (up/down/run: orden correlativo, `Operator` canónico, propagación de error).
- **Exentos de TDD**: ficheros `@aurora-catalyst-generated` (los reescribe el siguiente `catalyst generate`). Si la lógica perteneciera al generador, se cambia a framework mode y se testea el template `.eta`.
- **Limitación conocida** (referencia, memoria del proyecto): unit-testear clases `@Auth`-decoradas peta en ts-jest por ESM no transformado; se testea el handler directo y el resolver/controller por code-review + smoke.

## Risks / Trade-offs

- **[El seeder corre en cada arranque]** → debe ser idempotente (upsert por clave natural `name`) y fallar claro ante fichero malformado. Mitigación: TDD del seeder con ficheros válidos, malformados y vacíos; fail-fast en boot con mensaje que nombre el fichero.
- **[Alta superficie de seguridad: ejecuta SQL/DDL arbitrario desde fichero]** → `/security-review` OBLIGATORIO en contexto fresco. Mitigación: el DDL viene de ficheros versionados en git (no de input de usuario), `QueryTypes.RAW` dentro de transacción, `Operator` canónico en los filtros, errores normalizados sin volcar SQL sensible al cliente.
- **[Batch transaccional todo-o-nada]** → un fallo aborta el batch entero (sin deploy parcial). Mitigación: deliberado (consistencia > progreso parcial); el operador ve el error y corrige la migración que falla.
- **[Atado a PostgreSQL]** (DDL transaccional) → no portable a otro motor sin transacción de DDL. Mitigación: aceptado; el BC `tools` es por definición específico de PG.
- **[`executionOrder` global, asignado por el operador]** → riesgo de colisión de prefijos. Mitigación: documentar la convención `<NNN>` estrictamente creciente y único; el seeder deriva el orden del prefijo del fichero.
- **[Código custom dentro de ficheros `@aurora-catalyst-generated`]** → reconciliación `.origin` en cada regen. Mitigación: **HR-CODEGEN-001 COMPLY**; editar el generado, no crear shadow module; revisar `.origin` tras regenerar.
- **[Tentación de "harmonizar" con procedure]** → copiar el drift de procedure por inercia. Mitigación: D1 es explícito — SIN `check-script`, `hash`, `isUpdated`, `checkedAt`, `type`, introspección. El review debe verificar que NO se cuela maquinaria de drift.
