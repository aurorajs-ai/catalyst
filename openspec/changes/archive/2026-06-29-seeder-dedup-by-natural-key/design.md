## Context

`aurora-catalyst-cli` genera, por cada bounded context, dos artefactos relacionados con el seeding del modelo IAM:

- `__bounded_context_name__.seed.ts.eta` (en `src/templates/codegen/backend/@app/`) — emite los arrays `boundedContexts` y `permissions` con sus `id` literales horneados en tiempo de generación.
- `__bounded_context_name__.seeder.ts.eta` (en `src/templates/codegen/backend/@api/`) — emite la clase `<Bc>Seeder` que en `onApplicationBootstrap` llama `seedAll(...)` con `conflictAttributes` y `updateOnDuplicate`.

El helper `it.uuid(...args)` del motor de plantillas (`src/generator/engine/template-engine.ts`) tiene dos comportamientos: sin argumentos devuelve un v4 **aleatorio** (`uuidv4()`); con argumentos los une con `-` y devuelve un v5 **determinista** sobre un namespace fijo. La plantilla actual del seed usa `it.uuid()` (sin args) para el `id` del bounded context y para el `id` del permiso `<bc>.access` → ambos rotan en cada regeneración.

Los permisos de módulo (`<bc>.<mod>.<action>`) NO los emite la plantilla: los inyecta `code-writer.addSeedPermissions()` (en `src/generator/engine/code-writer/code-writer.ts`, invocado al final de `back.handler.ts`) usando `uuid(permName)` v5 determinista. Por eso son estables y no participan del bug.

El seeder generado deduplica con `conflictAttributes: ['id']`. Como el `id` aleatorio cambia entre regeneraciones pero la fila previa en base de datos conserva su `id` viejo, el `ON CONFLICT (id)` no la encuentra e inserta un duplicado con la misma clave natural (`name` / `root`). El daño es directo sobre la integridad del modelo de autorización: permisos duplicados como `tools.access` ensucian la asignación permiso↔rol y pueden romper la evaluación de acceso.

`bounded-context.root` (varchar 64, `nullable: false`) y `permission.name` (varchar 128, `nullable: false`) son las claves naturales del dominio. Hoy ninguna de las dos tiene índice UNIQUE: solo `rowId` lo tiene en ambos schemas.

El catálogo de business rules de `iam` no cubre estas invariantes (son técnicas), así que la propuesta no contradice ni extiende reglas existentes.

## Goals / Non-Goals

**Goals:**

- Eliminar la fuente de duplicados de raíz: deduplicar los seeders generados por la clave natural del dominio (`name` para permisos, `root` para bounded contexts) en lugar del `id` técnico volátil.
- Respaldar la dedup con índices UNIQUE reales en base de datos (requisito de `ON CONFLICT (col)` en Postgres).
- Estabilizar los `id` horneados del bounded context y del permiso `.access` con v5 determinista, eliminando la causa raíz del churn de `id` entre regeneraciones.
- Mantener el cambio del generador testeado (test de salida de plantilla en el CLI).

**Non-Goals:**

- Cambiar la estrategia de ids de los permisos de módulo (`addSeedPermissions`): ya son v5 deterministas y estables; tocarlos sería churn innecesario.
- Migrar a una clave primaria natural (sustituir `id` por `name`/`root` como PK). Es un cambio de modelo mayor, innecesario para resolver el bug.
- Entregar ni ejecutar un SQL de dedup destructivo. No hay datos en producción; los entornos no productivos con datos sucios se reconstruyen limpios (ver Decisión 4).
- Limpiar duplicados en bounded contexts/permisos fuera del modelo IAM estándar (no hay otros seeders con este patrón).

## Decisions

### Decisión 1: Deduplicar por clave natural en los seeders generados

**Elección**: Cambiar `__bounded_context_name__.seeder.ts.eta`:

- permisos: `conflictAttributes: ['name']`, `updateOnDuplicate: ['boundedContextId']` (se retira `name` del `updateOnDuplicate` porque ahora es la columna de conflicto; actualizar la columna de conflicto en `ON CONFLICT ... DO UPDATE` es redundante y, en algunos drivers, conflictivo).
- bounded contexts: `conflictAttributes: ['root']`, `updateOnDuplicate: ['name', 'sort', 'isActive']` (se retira `root` del `updateOnDuplicate` por la misma razón).

**Alternativas consideradas**:

- *Mantener `conflictAttributes: ['id']` y solo arreglar los ids con v5 (Decisión 3)*. Resolvería el caso del seed regenerado, pero deja sin red de seguridad: cualquier otra fuente de `id` divergente (datos importados, fixtures, otra herramienta) volvería a duplicar por `name`/`root`. La clave natural es la garantía real de "una fila por dominio".
- *Deduplicar por `(name, boundedContextId)` compuesto para permisos*. `name` ya es global y único por convención (formato `[BC].[Action][Resource]`); un índice compuesto sería más laxo (permitiría el mismo `name` en dos BC) y contradice la convención. Se descarta.

**Rationale**: La columna que el dominio considera única debe ser la columna de conflicto. Es la única forma de que el upsert sea idempotente frente a `id` volátiles, vengan de donde vengan.

**Tradeoff**: Requiere índices UNIQUE de respaldo (Decisión 2). Como no hay datos en producción, no se paga el coste de una migración de datos: los entornos no productivos con duplicados se reconstruyen limpios (Decisión 4).

### Decisión 2: Índices UNIQUE de respaldo vía schema YAML

**Elección**: Añadir `index: unique` a `name` en `blueprint/iam/permission.aurora.yaml` y a `root` en `blueprint/iam/bounded-context.aurora.yaml`, y regenerar los dos modelos Sequelize para que emitan `{ fields: ['name'], unique: true }` y `{ fields: ['root'], unique: true }`.

**Alternativas consideradas**:

- *Crear los índices a mano vía migración Sequelize sin tocar el schema YAML*. Generaría drift: el schema (fuente de verdad del codegen) no reflejaría la realidad de la base de datos, y la siguiente regeneración del modelo no llevaría el índice. Se descarta por la regla "el YAML es la fuente de verdad".
- *Índice UNIQUE parcial con `WHERE deleted_at IS NULL` (soft-delete-aware)*. Más correcto teóricamente (permitiría reutilizar un `name` tras soft-delete), pero el generador de modelos no expone hoy índices parciales y añadir esa capacidad excede el alcance. Se anota como follow-up; para el seeding actual no aplica porque los seeds no hacen soft-delete.

**Rationale**: `ON CONFLICT (col)` en Postgres exige una constraint/índice UNIQUE sobre esa columna; sin él, el upsert lanza error en runtime. El YAML es la vía gobernada para que el índice viaje con el modelo en cada regeneración.

**Tradeoff**: El índice UNIQUE no puede crearse mientras existan duplicados; en una base de datos nueva (el único escenario, al no haber datos en producción) no hay duplicados, así que el índice se crea sin problema al sincronizar el modelo. El índice UNIQUE plano (no parcial) impide reutilizar un `name`/`root` de una fila soft-deleted; aceptable porque los valores de seed son estables y no se reutilizan.

### Decisión 3: Ids deterministas v5 en el seed (higiene / defensa en profundidad)

**Elección**: En `__bounded_context_name__.seed.ts.eta`, el `id` del bounded context pasa de `it.uuid()` a `it.uuid('<bc>')` y el `id` del permiso `<bc>.access` de `it.uuid()` a `it.uuid('<bc>.access')`. El helper une los args con `-` y aplica v5 sobre el namespace fijo, por lo que el mismo argumento produce siempre el mismo UUID.

**Alternativas consideradas**:

- *No tocar los ids y confiar solo en la dedup por clave natural*. La dedup por clave natural ya cubre el síntoma, pero dejar `it.uuid()` aleatorio mantiene la causa raíz: cada regeneración produce un `id` distinto, ensucia el diff del seed y reintroduce el churn que generaba los duplicados. Estabilizar el id ataca esa raíz y da una segunda capa de protección incluso antes de que el índice UNIQUE exista en un entorno dado.

**Rationale**: Coste casi nulo (cambiar la llamada del helper) y beneficio doble: diffs limpios + idempotencia incluso sin índice. Alinea los ids horneados del seed con la convención ya usada por `addSeedPermissions` para los permisos de módulo. Es la corrección de raíz: sin churn de `id`, el seeder nunca vuelve a insertar un duplicado.

**Tradeoff**: Cambia los `id` actuales de los bounded contexts y de los permisos `.access` respecto a los valores aleatorios que pudieran existir en un entorno sucio. Como no hay datos en producción y esos entornos se reconstruyen limpios (Decisión 4), no hay ids persistidos que reconciliar: la base de datos nueva nace ya con los ids v5 deterministas.

### Decisión 4: DESCARTAR la migración destructiva — reconstruir limpio (no hay datos en producción)

**Elección**: NO se entrega ni ejecuta un script SQL de dedup destructivo, y NO se impone una secuencia de despliegue dedup → índice → seeder. Decisión del usuario: no existen datos en producción. Cualquier entorno no productivo que ya tenga duplicados por el comportamiento viejo (`conflictAttributes: ['id']`) se **reconstruye limpio** desde una base de datos nueva. Una base de datos nueva:

1. Crea los índices UNIQUE al sincronizar el modelo (sin duplicados que lo bloqueen).
2. Corre los seeders v5 deterministas, que nunca rotan el `id` y por tanto nunca insertan un duplicado.

**Alternativas consideradas (y por qué se descartan ahora)**:

- *Entregar el script SQL FK-safe de una sola vez (la versión anterior de este change)*. Tenía riesgos reales — el ROLLBACK del permiso compartido entre roles (A1), una fila superviviente soft-deleted, la reescritura de PK/FK en `iam_permission_role`. Todos esos riesgos son **moot** cuando se reconstruye limpio: no hay filas que colapsar ni FK que repuntar. Sin datos en producción, el coste y el riesgo de un DELETE/UPDATE masivo no se justifican.
- *Mantener una secuencia de despliegue obligatoria (dedup → índice → seeder)*. Innecesaria: la secuencia existía para no correr el seeder con `ON CONFLICT (name/root)` antes de que existiera el índice sobre datos sucios. En una base de datos nueva el índice se crea junto al modelo, antes de que el seeder corra, por construcción.

**Rationale**: La causa raíz del duplicado era el churn del `id` (Decisión 3), no el estado heredado de una base de datos concreta. Arreglada la raíz y respaldada con el índice UNIQUE (Decisión 2), una base de datos nueva nace correcta. La dedup destructiva solo tenía sentido para datos preexistentes que valiera la pena preservar — y aquí no los hay.

**Tradeoff**: Quien tenga un entorno de desarrollo con duplicados debe recrear su base de datos en lugar de migrarla en sitio. Aceptable: es trabajo local de un dev, no una operación productiva, y elimina por completo el riesgo de un script destructivo.

### Decisión 5: Harness de test del CLI — Mocha + Chai (corrección al briefing)

**Elección**: La prueba de salida de plantilla se escribe con **Mocha + Chai**, el harness real de `aurora-catalyst-cli` (`pnpm test` = Mocha + Chai, tests bajo `test/`), NO con `node --test`/tsx.

**Contexto del desvío**: El briefing asumía `node --test` vía tsx. Esa convención pertenece al tooling de `aurora-catalyst` (`scripts/`, `.claude/hooks/`), no al CLI. Verificado contra `aurora-catalyst-cli/CLAUDE.md` ("Test: pnpm test — Mocha + Chai"). Además, el directorio `test/` del CLI no contiene hoy ninguna prueba de salida de plantilla, así que la tarea debe **bootstrapear** el patrón de test (renderizar la plantilla `.eta` con un schema mínimo y afirmar sobre el string emitido), no extender uno existente.

**Rationale**: Usar el harness real del repo evita introducir un segundo runner. La prueba debe afirmar dos cosas sobre el seeder generado (`conflictAttributes: ['name']` para permisos, `['root']` para bounded contexts) y dos sobre el seed (`it.uuid('<bc>')` y `it.uuid('<bc>.access')` → v5 deterministas; comprobables porque el v5 sobre el namespace fijo es reproducible).

**Tradeoff**: Bootstrapear el primer test de salida de plantilla añade algo de andamiaje (helper de render del motor Eta). Es inversión reutilizable para futuros tests de plantilla.

## Risks / Trade-offs

- **Regeneración global de 9 seeders**: drift potencial si algún seeder fue editado a mano. Mitigación: son `@aurora-catalyst-generated`; el flujo `.origin` reconcilia cualquier edición manual al regenerar.
- **Índice UNIQUE no parcial vs. soft-delete**: impide reutilizar `name`/`root` de filas soft-deleted. Aceptado; los valores de seed son estables. Índice parcial queda como follow-up.
- **Entorno de dev con datos sucios**: si un dev tiene duplicados de una sesión vieja, el índice UNIQUE no se podrá crear sobre esa base de datos. Mitigación: reconstruir la base de datos limpia (Decisión 4); no hay datos productivos que preservar.

## Migration Plan

No hay migración de datos. No existen datos en producción, así que no se ejecuta SQL destructivo. El despliegue es directo:

1. Aplicar los modelos regenerados con los índices UNIQUE (`name`, `root`). Sobre una base de datos nueva (sin duplicados) los índices se crean al sincronizar el modelo, sin error.
2. Arrancar la app con los seeders regenerados (`conflictAttributes: ['name'/'root']`, ids v5 deterministas). Boot limpio, sin errores `ON CONFLICT`.

Entorno no productivo con duplicados preexistentes: reconstruir la base de datos limpia antes del paso 1 (la causa raíz —el churn de `id`— ya está corregida, así que la base reconstruida no vuelve a duplicar).

## Open Questions

- ¿Conviene un índice UNIQUE parcial (`WHERE deleted_at IS NULL`) como follow-up para soportar reutilización de claves tras soft-delete? Fuera de alcance de este change.
