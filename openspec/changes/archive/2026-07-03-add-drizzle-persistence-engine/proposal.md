## Why

El framework `aurora-core-back` (consumido por el backend vía `file:../../aurora-core-back`) tiene su capa de persistencia **acoplada a Sequelize**: el contrato de dominio `QueryStatement` es un `FindOptions` de Sequelize copiado como tipo de dominio, el enum `Operator` refleja `Op`, y el seam de traducción `SequelizeCriteria` es la única implementación de `ICriteria`. Ese acoplamiento arrastra tres problemas: (1) el contrato de wire (`QueryStatement`) filtra semántica de Sequelize hacia arriba (fronts, GraphQL) y abre una superficie de inyección documentada (`attributes: { literal: ... }` en `core.graphql`); (2) Sequelize está en mantenimiento y su modelo de `include` mezcla de forma ambigua "cargar hijos" con "filtrar padres por hijos"; (3) no hay forma limpia de sustituir el ORM sin reescribir a la vez el contrato que consumen 33 modelos, la CLI y el frontend.

Esta es la **Fase 1 (F1) de una migración Sequelize→Drizzle en cuatro fases**. F1 **añade** un motor de persistencia completo basado en Drizzle a `aurora-core-back`, más un **Aurora Query DSL** neutral respecto al ORM que reemplaza el contrato `QueryStatement`. Es una migración real por fases, **no un adaptador de compatibilidad**: la implementación Sequelize existente permanece temporalmente (los consumidores la siguen usando) y se elimina en una fase posterior, una vez que F2–F3 migran a todos los consumidores. Estado final del programa: cero Sequelize en ninguna parte.

## What Changes

- **NUEVO motor Drizzle** en `aurora-core-back` bajo `src/infrastructure/persistence/drizzle/`, **coexistiendo** con `sequelize/` detrás de los mismos puertos abstractos (`IRepository`, `ICriteria`). Ningún consumidor cambia en F1.
- **Dependencia nueva**: `drizzle-orm@1.0.0-rc.4` (RQB v2 con `defineRelations`, sintaxis-objeto de `where`/`orderBy`/`with`) + driver `pg`. La 0.45.x estable NO es viable (RQB v1 no filtra filas padre por campos de relación anidada — issue #1152, sin resolver desde 2024 — que es justo la capacidad central de las data-tables dinámicas de Aurora). Riesgo de RC aceptado por el usuario y mitigado concentrando TODO el conocimiento de RQB en un único seam de traducción.
- **NUEVO Aurora Query DSL** (opción A): contrato JSON isomorfo a RQB v2 que reemplaza `QueryStatement` como contrato de wire. Árbol `where` anidado con operadores propios de Aurora (`iLike`, `eq`, `in`, `between`, `isNull`, `contains`/`overlap` para arrays PG, `and`/`or`/`not`…); bloque `relations` recursivo que da forma a los hijos SIN filtrar padres; una clave de relación dentro de `where` = filtro EXISTS sobre el padre; `order` con dot-path a columnas de relación; bloque de agregación (count/sum/max/min/avg/group) enrutado al core select builder de Drizzle.
- **NUEVO validador whitelist** del DSL como **frontera de seguridad** (default-deny): recorre el árbol validando operadores y forma; rechaza claves/operadores desconocidos. **Sin escape hatches raw** en el wire (ni RAW, ni literal, ni fn) — esto cierra la superficie de inyección del contrato actual. Los fósiles solo-MySQL (IndexHints) desaparecen.
- **NUEVA integración NestJS propia** (sin wrapper de comunidad): `DrizzleConfigModule` con `useFactory` que construye el `pg.Pool` + la instancia de Drizzle, expuesta vía token inyectable — reflejando el patrón `SequelizeConfigModule.forRootAsync` existente.
- **NUEVA auditoría explícita** en los write paths del repositorio Drizzle (create/insert/update/delete/upsert): Drizzle NO tiene lifecycle hooks, así que la auditoría se reimplementa como llamadas explícitas que **preservan la misma forma de evento de auditoría** que emite hoy `SequelizeAuditingAgent`.
- **`.returning()` explícito** en todos los write paths (Sequelize devolvía instancias implícitamente; Drizzle lo exige) y preservación de la semántica `findAndCountAll` (distinct + col) para los totales de `paginate()`.
- **NO se adopta drizzle-kit** en F1: el módulo `migrations` del BC `tools` en el consumidor sigue siendo la fuente de verdad de la evolución de esquema; los `schema` de tablas Drizzle de F1 existen solo para el motor + tests (la CLI los emite en F2).

Fuera de alcance de F1 (fases posteriores, se listan para acotar): **F2** = re-target de las plantillas de codegen en `aurora-catalyst-cli` + regen de consumidores (33 modelos/33 repos). **F3** = código backend escrito a mano (~44 ficheros: includes, transacciones, pool de raw SQL del BC `tools`, provider de pool del report-engine) + paquetes scaffold de la CLI (IAM/O-Auth/Hub, ~150 ficheros). **F4** = lib builder del frontend (5 ficheros + `usePaginatedDataTable` + 7 usos a mano) + publicación del reemplazo de `Operator` en el npm externo `@aurorajs.dev/core-front`. La **eliminación de Sequelize** de `aurora-core-back` cierra el programa.

## Capabilities

### New Capabilities

- `aurora-query-dsl`: el contrato de consulta JSON neutral respecto al ORM que reemplaza `QueryStatement` — forma de `where`/`relations`/`order`/agregación, el vocabulario de operadores propiedad de Aurora, la separación explícita entre "dar forma a hijos" y "filtrar padres" (EXISTS), y el validador whitelist default-deny como frontera de seguridad.
- `drizzle-persistence-engine`: los adaptadores de repositorio basados en Drizzle (base repo + catalyst repo) que implementan `IRepository` detrás del puerto existente — el seam de traducción DSL→RQB v2 (sucesor de `SequelizeCriteria`), el `.returning()` explícito en todos los write paths, la semántica de conteo para `paginate()`, el fallback al core select builder (order-by-relation-column y agregaciones), y el mapeo de error `23505`→`ConflictException`.
- `drizzle-nestjs-integration`: la integración NestJS propia — `DrizzleConfigModule` con `useFactory` (pg.Pool + instancia Drizzle) expuesta por token inyectable, el binding DI de `ICriteria`/DSL al motor Drizzle, y el threading del handle de transacción (callback-scoped de Drizzle) a través de `repositoryOptions`.
- `drizzle-auditing`: la reimplementación de la auditoría como llamadas explícitas en los write paths del repositorio Drizzle (Drizzle no tiene hooks), preservando la forma de evento (`AuditingSideEffectEvent`, oldValue/newValue vía `Obj.diff`) que emite hoy el agente de auditoría de Sequelize.

### Modified Capabilities

<!-- No existe spec previo de persistencia/QueryStatement en openspec/specs/. El motor Drizzle y el DSL se capturan como capabilities NUEVAS; la implementación Sequelize no tiene spec archivado que cambie a nivel de requisitos en F1 (permanece intacta hasta su borrado en una fase posterior). -->

None

## Business rules affected

None

## Harness rules applicable

- **HR-PORTS-001 — COMPLY**: el cambio vive aguas arriba en `aurora-core-back` y **preserva la estructura de puertos/adaptadores**. `IRepository` e `ICriteria` siguen siendo las abstracciones (los puertos); las clases Drizzle son adaptadores NUEVOS detrás de ellas, junto a los de Sequelize. No hay inversión de dependencia ni acoplamiento a un ORM concreto en la capa de dominio. Nota: los globs `byPath` del catálogo apuntan a `backend/src/@aurora/**` (repo `aurora-catalyst`), no al repo `aurora-core-back`, por lo que ninguna glob activa coincide literalmente con los ficheros tocados; se declara COMPLY porque la filosofía ports/adapters de la regla es la que gobierna el diseño del motor.
- **HR-BRIDGES-001 — no aplica**: F1 no introduce trabajo cross-BC ni nada bajo `backend/src/@bridges/**`. El motor y el DSL son infraestructura del framework, no puentes entre bounded contexts.

## Impact

- **Repo afectado**: `aurora-core-back` (framework upstream, consumido por `backend` vía `file:`). El repo `aurora-catalyst` NO cambia código de aplicación en F1.
- **Código nuevo (aditivo, coexiste con Sequelize)**:
  - `src/domain/persistence/` — el nuevo tipo/contrato del Aurora Query DSL (sucesor neutral de `QueryStatement`/`Operator`), sin borrar aún los tipos Sequelize-shaped.
  - `src/infrastructure/persistence/drizzle/` — seam de traducción DSL→RQB (sucesor de `sequelize.criteria.ts`), base repo + catalyst repo (equivalentes a los dos repos ~750 líneas de Sequelize), agente/llamadas de auditoría explícitas, `drizzle-config.module.ts`, y los `schema` de tablas Drizzle para tests.
  - Validador whitelist del DSL (frontera de seguridad).
- **Dependencias nuevas**: `drizzle-orm@1.0.0-rc.4`, `pg` (+ `@types/pg`). Sin cambios en Sequelize (permanece).
- **Contrato de wire**: BREAKING a futuro para los consumidores (F2+), pero **no en F1** — nadie consume el DSL todavía; el `QueryStatement` viejo sigue vivo.
- **Sin migración de datos**. Postgres-only en la práctica (iLike, unaccent, JSONB); el soporte multi-dialecto NO es objetivo.
- **Tier**: Complex (motor de persistencia nuevo + contrato de consulta nuevo, fuera de la forma de módulo estándar). Gates: TDD activo, SPIKE temprano para de-riesgo del RC, `judgment-day` (revisión dual) antes de merge. `/security-review` requerido por el validador whitelist (frontera de seguridad / cierre de superficie de inyección).
