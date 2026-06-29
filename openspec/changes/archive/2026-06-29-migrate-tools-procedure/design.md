## Context

El agregado `procedure` (BC `tools`) gobierna en Aurora legacy los objetos procedurales de PostgreSQL: stored procedures, functions y triggers. Es una **capa de gobernanza** —no invoca los procedures, los versiona y los despliega— con cuatro operaciones: instalar (up), desinstalar (down), comprobar drift (check) y desplegar el batch pendiente (run-scripts).

El esquema destino ya existe en `cliter/tools/procedure.aurora.yaml` y es casi final: solo difiere del legacy en `timestamp`→`dateTime` (igual que pasó con key-value, ya migrado) y en el cambio de semántica de `version` que introduce este change (D2). El módulo **no está generado**: el BC `tools` ya existe en aurora-catalyst (lo creó key-value), pero `procedure` no tiene código.

El legacy es la referencia funcional, NO el patrón a copiar. Tiene defectos concretos que este change corrige (build-it-right):

1. **Fuente de verdad equivocada**: los scripts viven en un array TS monolítico `src/assets/tools/procedures.ts`. Sin diffs limpios, sin blame por procedure, sin PR review granular.
2. **DDL sin transacción**: ejecuta cada script suelto; un fallo a mitad de batch deja la BD a medias y, en el siguiente run, re-ejecuta lo ya aplicado (doble ejecución).
3. **Modo de ejecución incorrecto**: usa `SequelizeRepository.rawSQL` con `QueryTypes.SELECT` hardcodeado para ejecutar DDL.
4. **Drift por existencia**: el `check-script` solo mira si el objeto existe, no si su definición cambió fuera de banda.
5. **SQL injection smell**: interpola `procedure.name` directamente en consultas a `information_schema`/`pg_catalog`.
6. **Permiso mal puesto**: `check-script` escribe flags (`isExecuted`/`checkedAt`) pero pide un permiso de lectura.
7. **Errores silenciados**: los fallos de ejecución solo se loguean; la UI nunca se entera.

Las decisiones de este change vienen de una sesión de diseño previa y se capturan tal cual (no se reabren). Tier: **Complex** (volumen de código custom + flujos fuera de la forma estándar list+detail).

## Goals / Non-Goals

**Goals:**

- Migrar `ToolsProcedure` a aurora-catalyst como módulo generado por CLI (CRUD) + 4 endpoints de ciclo de vida custom.
- Mover la fuente de verdad de los scripts a **ficheros `.sql` versionados en git**, abandonando el array TS monolítico.
- Corregir en el destino los 7 defectos del legacy (transaccionalidad, modo de ejecución, drift real, parametrización, permisos, propagación de errores, fuente de verdad).
- UI list+detail read-only con las 4 acciones y badges de estado, i18n.

**Non-Goals:**

- **Invocar** los procedures desde la app (no hay puerto de invocación; esto es gobernanza/ciclo de vida, no runtime de negocio).
- Editar scripts desde la UI (los scripts vienen de fichero; la UI es read-only para ellos).
- Selección dinámica de objetos a desplegar por criterios de runtime (el estado deseado es siempre la versión más alta de cada procedure).
- Migración de datos (módulo nuevo; sin filas legacy que traer).
- Cambios al BC `tools` más allá de añadir `procedure` (key-value no se toca).
- Archivar el change por secciones (el usuario NO archiva por sección todavía; archive queda como tarea final opcional).

## Decisions

### D1 — Fuente de verdad: ficheros `.sql` versionados en git + seeder de arranque

Los scripts viven en `backend/src/database/procedures/<name>/<N>.sql`, donde:

- `<name>` es el nombre del procedure (coincide con `ToolsProcedure.name` y con el objeto real de BD).
- `<N>` es un **entero correlativo por procedure** (`1.sql`, `2.sql`, `3.sql`…), NO semver (ver D2).
- Cada fichero contiene AMBAS secciones, up y down, separadas por un delimitador convencional:

```sql
-- @up
CREATE OR REPLACE FUNCTION calculate_order_total(...) RETURNS numeric AS $$ ... $$ LANGUAGE plpgsql;

-- @down
DROP FUNCTION IF EXISTS calculate_order_total(...);
```

Un **servicio seeder de arranque** (`ToolsLoadProceduresService`, análogo del `onApplicationBootstrap` legacy) parsea el árbol de ficheros, separa up/down por el delimitador, y hace **upsert** de las filas `ToolsProcedure` (una fila por par procedure+versión). El seeder es la fuente de verdad de las filas; la BD las cachea para la UI y el ciclo de vida.

**Por qué ficheros git y no array TS ni UI:** cada cambio de procedure pasa por git → historial completo, blame por línea, PR review con diff SQL limpio (no un diff de un array TS gigante), y un solo procedure por fichero (cambio localizado). El array TS monolítico del legacy (`procedures.ts`) era un smell: cada cambio tocaba un fichero enorme, el diff mezclaba procedures no relacionados, y el SQL vivía como string TS (sin highlight, sin lint SQL).

**Trade-off:** el seeder corre en cada arranque y debe ser idempotente (upsert por clave procedure+versión); un fichero malformado (sin delimitador, SQL vacío) debe fallar claro en boot, no silenciosamente. El parseo del delimitador es una micro-gramática propia (decisión consciente: simple y explícita > dependencia de un parser de migraciones externo).

**Por qué `backend/database/...` (fuera de `src/`):** los ficheros SQL son artefactos de base de datos, no código fuente TypeScript. Vivir fuera de `src/` clarifica su rol y evita que acaben en el bundle de TypeScript. Se copian a `dist/src/database/` con un `postbuild` en `package.json` (`cp -r database dist/src/database`) para que el seeder los encuentre en producción. En dev (`nest start` con `ts-node`), `__dirname` resuelve a la ruta fuente y el path relativo llega directamente a `backend/database/procedures/`.

### D2 — `version` = entero correlativo por procedure (cambio de semántica + gating)

El campo `version` pasa de `varchar(16)` semver (`"1.0.0"`) a un **entero correlativo por procedure** (1, 2, 3…). Es un cambio al esquema `cliter/tools/procedure.aurora.yaml`: tipo del campo (`varchar`→entero) y su descripción.

Consecuencia directa sobre el gating de `run-scripts`:

- **Legacy**: desplegaba los scripts cuya `version <= versión del package.json de la app` (acoplaba el deploy de BD al versionado de la app). Ese gating **ya NO aplica**.
- **Nuevo modelo**: para cada procedure, el **estado deseado es el fichero de versión MÁS ALTA**. `run-scripts` despliega la última versión de cada procedure; los ficheros de versión anterior son **historial git** (no se re-despliegan). El correlativo solo ordena las versiones de UN procedure entre sí.

**Por qué entero correlativo y no semver:** semver implica una semántica (major/minor/patch) que aquí no aporta —un procedure no tiene "breaking changes" en el sentido de API pública; tiene una secuencia de revisiones. El correlativo es trivial de generar (siguiente fichero = N+1), trivial de ordenar (max numérico), y elimina el gating frágil contra el package.json de la app.

**Trade-off:** el correlativo es por-procedure, no global; dos procedures distintos pueden tener ambos un `2.sql` sin relación. El seeder y el `run-scripts` razonan siempre dentro del scope de un `<name>`. Hay que documentarlo para que nadie asuma orden global.

### D3 — Deploy transaccional (el fix de seguridad clave)

PostgreSQL tiene **DDL transaccional** (a diferencia de MySQL/Oracle). Se explota:

- **Cada deploy individual** (un up-script / down-script) envuelve en UNA transacción: la ejecución del DDL + las actualizaciones de flags (`isExecuted`, `isActive`, `executedAt`, `hash`). Si el DDL falla, la transacción hace rollback y los flags NO quedan inconsistentes con la BD real.
- **`run-scripts`** corre el **batch completo en UNA sola transacción** (todo-o-nada). Si el procedure 7 de 10 falla, los 6 anteriores hacen rollback; no queda BD a medio aplicar.

El DDL se ejecuta con el **modo correcto**: `QueryTypes.RAW` (no el `QueryTypes.SELECT` hardcodeado del legacy, que es para queries que devuelven filas, no para DDL).

Esto corrige dos bugs del legacy de un golpe: el **no-transaction** (BD a medias en fallo parcial) y la **doble-ejecución** (en el siguiente run re-aplicaba lo ya aplicado porque los flags habían quedado a medias).

**Por qué un servicio de ejecución raw-SQL propio** (`@app/tools/procedure/shared/services/`): el `SequelizeRepository.rawSQL` del core arrastra el `QueryTypes.SELECT` hardcodeado y no expone control transaccional para esto. Se necesita un servicio que abra la transacción, ejecute el DDL con `QueryTypes.RAW`, capture la definición viva (D4) y actualice flags, todo dentro del mismo `t`. Es código custom legítimo (no lo cubre el CLI).

**Trade-off:** un batch en una sola transacción es todo-o-nada; un fallo aborta el batch entero (no hay deploy parcial "best effort"). Es deliberado: la consistencia vale más que el progreso parcial. El operador ve el error (D7) y corrige el procedure que falla.

### D4 — Drift = hash SHA-256 de la definición VIVA normalizada por Postgres

El drift detecta cambios **fuera de banda** en la BD (alguien tocó el objeto a mano). El modelo:

- **En cada deploy**, tras ejecutar el DDL (dentro de la misma transacción), se captura la **definición desplegada tal como Postgres la almacena y reformatea**, y se guarda su hash SHA-256 en `ToolsProcedure.hash`:
  - FUNCTION / PROCEDURE → `pg_get_functiondef(oid)`.
  - TRIGGER → `pg_get_triggerdef(oid)` / `information_schema.triggers`.
- **`check-script`** recomputa el hash desde el objeto VIVO en BD (mismo `pg_get_*def`) y lo compara con el `hash` almacenado. Si difieren → drift (`isUpdated`); actualiza `checkedAt`.

**Trampa documentada (crítica):** Postgres **reformatea** las definiciones al almacenarlas (normaliza espacios, mayúsculas de keywords, cualifica nombres). Por eso **NUNCA** se compara el SQL del fichero contra la definición viva por string —siempre darían distinto—. Se comparan **hashes de la definición viva normalizada**: el de deploy (capturado justo tras aplicar) vs el de ahora (recomputado en check). Ambos vienen del mismo `pg_get_*def`, así que la normalización de Postgres es idéntica en ambos lados; la única diferencia posible es un cambio real fuera de banda.

El branch por `type` es obligatorio: FUNCTION/PROCEDURE y TRIGGER usan funciones de introspección distintas.

**Por qué definición viva y no hash del fichero (legacy ni siquiera eso — usaba existencia):** el hash del fichero solo detecta que el FICHERO cambió, no que la BD divergió del fichero. La existencia (legacy) no detecta nada de contenido. El hash de la definición viva es la única señal que captura "la BD ya no es lo que desplegamos".

**Trade-off:** depende del catálogo de Postgres (`pg_get_*def` es específico de PG; no portable a otro motor). Aceptable: el BC `tools/procedure` es por definición específico de PostgreSQL (DDL transaccional, introspección). La normalización de PG nos da el hash estable gratis, a cambio de atarnos a PG.

### D5 — 4 endpoints vía `additionalApis`, gobernanza pura, build-it-right

Los 4 endpoints ya están declarados en el YAML (`up-script`, `down-script`, `check-script`, `run-scripts`, todos mutations POST). El CLI hace scaffold de los stubs handler/controller/resolver; se rellena la lógica por `catalyst-handler-composer` (refinar payload → auth → return → services → lógica).

Es **gobernanza/ciclo de vida**, NO invocación: ningún endpoint ejecuta el procedure como lógica de negocio; instalan/desinstalan/comprueban/despliegan la DEFINICIÓN del objeto. **Sin puerto de invocación.**

Fixes build-it-right en los handlers:

- **Lookups parametrizados**: las consultas a `information_schema`/`pg_catalog` (para resolver el `oid`, comprobar existencia, etc.) usan **bind parameters**, nunca interpolan `procedure.name` en el string SQL (corrige el SQL injection smell del legacy).
- **Permiso correcto en `check-script`**: el endpoint **escribe** (`isExecuted`/`checkedAt`/`isUpdated`), así que pide un permiso de **escritura** (`@Auth('tools.procedure.update')` o el que aplique), no uno de lectura (corrige el mismatch del legacy).
- **Propagación de errores**: los fallos de ejecución del DDL se **normalizan y propagan a la UI** vía el pipeline de error de Aurora (HttpException con translation+params → ErrorLink → toast), no solo logueados (corrige el silenciado del legacy).
- **Deploy dentro de la transacción** (D3) y **captura de hash de definición viva** (D4) en up-script y run-scripts; recomputación de hash en check-script.

**Por qué `additionalApis` y no flujos hand-written:** son verbos custom SOBRE el agregado `ToolsProcedure` (operan sobre filas del agregado, en su BC), encajan en el scaffold del CLI. No son flujos protocolarios multi-transport (no hay dispatch por discriminador). HR-FLOWS-001 solo entraría si alguno creciera a flujo a mano —no es el caso.

**Trade-off:** el scaffold del CLI emite stubs que hay que rellenar a mano (código custom dentro de ficheros `@aurora-catalyst-generated`, editables, reconciliados por `.origin`). La alternativa (handlers 100% hand-written fuera del CLI) rompería la regeneración del agregado. Se acepta el ciclo `.origin`.

### D6 — Frontend: list + detail read-only, acciones y badges

- `detailMode: view` (no dialog): el detalle muestra los scripts up/down en un **visor de código read-only** (Monaco o un code viewer). Los scripts vienen de fichero (D1), no se editan en UI.
- Las **4 acciones** como botones: install (up-script) y uninstall (down-script) con **diálogos de confirmación**; check (check-script) por fila; run-scripts global con confirmación.
- **Badges de estado**: `isUpdated` (drift), `isExecuted`, `isActive` se muestran como badges en list y detail.
- **Feedback de errores**: los fallos de ejecución (propagados por D5) se muestran al usuario (toast vía el pipeline de error).
- Todo **i18n** (Transloco; scope del BC `tools`).
- Ubicación: `frontend/src/app/domains/admin/bounded-contexts/tools/procedure` (data-access + features). El BC `tools` ya existe (key-value lo generó); se registra nav/rutas/i18n del nuevo módulo.

**Por qué read-only para los scripts:** la fuente de verdad es git (D1). Permitir editar en UI crearía dos fuentes de verdad y drift entre fichero y BD. La UI consume y opera, no edita el SQL.

**Trade-off:** un operador que quiera cambiar un procedure tiene que tocar git (no la UI). Es deliberado: el cambio de un objeto de BD merece pasar por PR/review, no por un textarea.

## Risks / Trade-offs

- **[El seeder corre en cada arranque]** → debe ser idempotente (upsert por procedure+versión) y fallar claro ante fichero malformado. Mitigación: TDD del seeder con ficheros válidos, malformados y vacíos; fail-fast en boot con mensaje que nombre el fichero.
- **[Alta superficie de seguridad: ejecuta SQL/DDL arbitrario desde fichero]** → `/security-review` OBLIGATORIO en contexto fresco. Mitigación: lookups parametrizados (bind params), el DDL viene de ficheros versionados en git (no de input de usuario), permisos correctos por endpoint, errores normalizados sin volcar SQL sensible.
- **[Drift por string en vez de hash de definición viva]** → trampa clásica: Postgres reformatea, comparar fichero vs vivo siempre da drift falso. Mitigación: comparar SIEMPRE hashes de `pg_get_*def` (deploy vs ahora), nunca el fichero. Documentado en D4 y en los tests.
- **[Batch transaccional todo-o-nada]** → un fallo aborta el batch entero (sin deploy parcial). Mitigación: deliberado (consistencia > progreso parcial); el operador ve el error y corrige el procedure que falla.
- **[Atado a PostgreSQL]** (`pg_get_*def`, DDL transaccional) → no portable a otro motor. Mitigación: aceptado; el BC es por definición específico de PG.
- **[`version` correlativo es por-procedure, no global]** → riesgo de asumir orden global. Mitigación: documentar; seeder y run-scripts razonan dentro del scope de un `<name>`.
- **[Código custom dentro de ficheros `@aurora-catalyst-generated`]** → reconciliación `.origin` en cada regen. Mitigación: HR-CODEGEN-001 COMPLY; editar el generado, no crear shadow module; revisar `.origin` tras regenerar.

## Migration Plan

Cambio **aditivo** al BC `tools` existente; sin migración de datos (módulo nuevo).

Orden de despliegue:

1. Pulir esquema (`version`→entero, `detailMode: view`).
2. CLI genera backend del agregado + scaffold de los 4 `additionalApis`.
3. Definir layout `.sql` + delimitador + seeder de arranque (TDD).
4. Código custom backend (TDD): servicio raw-SQL transaccional, los 4 handlers (transacciones, parametrización, drift SHA-256, permisos), propagación de errores.
5. CLI genera frontend.
6. Custom frontend (TDD): visor read-only, 4 botones, badges, i18n, feedback de error.
7. CLI generate final; reconciliar `.origin`.
8. `/security-review` (fresh) → fix findings.
9. `judgment-day` (fresh, Complex) → fix findings.
10. Validar + tests.

**Rollback:** módulo nuevo y aislado; quitar el registro del módulo `procedure` del barrel de `tools.module.ts` lo desactiva sin afectar a key-value. No hay datos que revertir. Los ficheros `.sql` quedan inertes sin el seeder.

## Open Questions

- **Elección concreta del visor de código read-only** (Monaco vs un code viewer más ligero del catálogo de componentes): a resolver en la fase de frontend según `catalyst-component-catalog`; no bloquea el diseño (es una decisión de implementación dentro de "read-only viewer").
- **Permiso exacto de `check-script`**: se confirma que debe ser de **escritura**; el nombre concreto (`tools.procedure.update` u otro permiso dedicado) se fija al refinar el handler según el catálogo de permisos del BC `tools`.
- **Gramática exacta del delimitador**: `-- @up` / `-- @down` es la convención propuesta; el detalle (¿se permite `-- @down` ausente para procedures sin rollback?) se cierra al implementar el seeder (decisión mecánica, no arquitectónica).
