# @aurorajs.dev/core-back 3.0.0

Release F5 — el acto de cierre del programa Sequelize→Drizzle. Esta major
elimina el motor Sequelize del paquete para siempre y retipa los puertos de
persistencia al Aurora Query DSL.

## BREAKING CHANGES

- **Motor Sequelize eliminado por completo.** `src/infrastructure/persistence/sequelize/`
  ya no existe: `SequelizeRepository`, `SequelizeCatalystRepository`,
  `SequelizeCriteria`, `SequelizeAuditingAgent`, el decorador `@Auditable`,
  `SequelizeConfigModule` y las funciones auxiliares (`setSequelizeFunctions`,
  `setSequelizeAttributesFunctions`, `setSequelizeIncrementFunction`) han sido
  borrados. El único motor es Drizzle (RQB v2).
- **Tipos de dominio legados eliminados.** El `QueryStatement` legado (el
  `FindOptions` de Sequelize copiado como tipo de dominio), el enum `Operator`
  (~34 valores bracketed: `'[iLike]'`, `'[or]'`, …) e `IndexHints` (fósil
  solo-MySQL) han sido borrados junto con sus exports de barrel. El nombre
  `QueryStatement` lo ocupa ahora el statement del Aurora Query DSL (ver
  siguiente punto).
- **El vocabulario DSL pierde el prefijo `Aurora`** (decisión de 2026-07-04,
  previa a publicar la major — ya estamos en Aurora, el prefijo era
  redundante): `AuroraQueryStatement` → `QueryStatement`,
  `AuroraWhereClause` → `WhereClause`, `AuroraWhereLeaf` → `WhereLeaf`,
  `AuroraOrderClause` → `OrderClause`, `AuroraRelationNode` → `RelationNode`,
  `AuroraRelationsBlock` → `RelationsBlock`, `AuroraAggregateField` →
  `AggregateField`, `AuroraAggregationBlock` → `AggregationBlock`,
  `AuroraScalar` → `ScalarValue`, `AuroraQueryDslValidator` →
  `QueryDslValidator` (+ `QueryDslValidatorOptions`), `AuroraQueryDslError` →
  `QueryDslError`, y las constantes `AURORA_WHERE_OPERATOR` /
  `AURORA_LOGICAL_OPERATOR` / `AURORA_AGGREGATE_FUNCTION` /
  `AURORA_ORDER_DIRECTION` → `WHERE_OPERATOR` / `LOGICAL_OPERATOR` /
  `AGGREGATE_FUNCTION` / `ORDER_DIRECTION` (con sus tipos derivados
  `WhereOperator`, `LogicalOperator`, `AggregateFunction`, `OrderDirection`).
  Los ficheros se mueven de `src/domain/persistence/aurora-query-dsl/` a
  `src/domain/persistence/query-dsl/`. Como 3.0.0 no se ha publicado, este
  renombrado no rompe a ningún consumidor externo. En el wire GraphQL, el
  input pasa de `AuroraQueryStatementInput` a `QueryStatementInput`.
- **Puertos retipados al DSL.** `IRepository` e `ICriteria` tipan ahora todos
  sus parámetros `queryStatement`/`constraint`/`finderQueryStatement` sobre
  `QueryStatement` — el puerto es por fin ORM-neutral. Además,
  `ICriteria` es ahora **genérico**:
  `ICriteria<TStatement = QueryStatement, TTranslation = TStatement>`,
  de modo que cada adapter declara el tipo REAL que devuelve su
  `implements()` (Drizzle: `DrizzleQueryTranslation`) sin casts. Las
  referencias existentes a `ICriteria` sin argumentos de tipo siguen
  compilando (parámetros con default); `provide: ICriteria` como token de DI
  no cambia.
- **`CoreAddI18nConstraintService` portado al DSL.** Su constraint ya no usa
  el shape Sequelize `include: [{ association, required, where }]` sino el
  bloque `relations` del DSL. Nota semántica: el antiguo `required: true`
  (INNER JOIN — excluía filas padre sin traducción) no tiene equivalente en el
  shaping de relaciones de RQB v2 (siempre LEFT JOIN LATERAL); un consumidor
  que necesite "solo filas CON traducción" debe expresarlo como filtro
  EXISTS-on-parent en `where`.
- **Helper muerto eliminado.** `Obj.deepMapKeysOperators` (solo servía a la
  traducción de claves-enum de `SequelizeCriteria`) ha sido borrado.
- **Dependencias Sequelize retiradas.** `sequelize`, `sequelize-typescript`,
  `@nestjs/sequelize` y `pg-hstore` salen de `peerDependencies` y
  `devDependencies`. Permanecen `pg` y `drizzle-orm` (pineado en
  `1.0.0-rc.4`; no existe GA `1.0.0` estable — re-chequeado en release, el
  `latest` de npm sigue siendo `0.45.2`, RQB v1, no viable).
- **Alias `readonly` de `FieldSchemaScalar` eliminado.** `readOnly` es ahora
  la única grafía que el runtime lee: `sanitizeRecord` ya no resuelve el
  alias ni advierte sobre su uso. Un consumidor que arrastre la clave antigua
  en un `*.field-schema.ts` generado o vendorizado debe regenerarlo — el
  loader YAML del CLI sigue aceptando y normalizando `readonly:` a
  `readOnly` al emitir el fichero, así que una regeneración basta.

## Fixes / hardening (motor Drizzle)

- **Guard de relaciones desconocidas** (raíz del crash `Cannot read
  properties of undefined (reading 'targetTable')` del smoke F4): un bloque
  `relations` que nombre una relación NO registrada en el schema se rechaza
  ahora con un error descriptivo que nombra la relación, en vez de reventar
  dentro de `buildRelationalQuery` de drizzle-orm. Validación recursiva a
  todos los niveles de anidamiento. (N relaciones registradas cargando a la
  vez SIEMPRE funcionó — el defecto era el nombre desconocido.)
- **Simetría de guards en el core-builder fallback**: `assertSingleColumnJoin`
  (rechazo de FK compuesta) se gatea ahora al MISMO conjunto de relaciones que
  `collectNeededRelations` usa para `assertJoinableRelations` — una relación
  con FK compuesta que la query no referencia ya no puede hacer fallar esa
  query.
- **Coerción numérica en agregación agrupada** (limitación (c) de F1 cerrada):
  los bloques `aggregation` con `groupBy` devuelven ahora números JS para
  `sum`/`avg`/`max`/`min` (node-postgres los devuelve como strings), con
  `null` preservado (nunca coercionado a `0`). Las columnas de `groupBy` no
  se tocan.
- **Suite dedicada de `DrizzleRepositoryBase`** (`drizzle-base.repository.spec.ts`):
  cubre el guard de relaciones, la simetría, la coerción,
  `resolvePrimaryKeyFields` (simple + compuesta) y la semántica distinct de
  `$count` — es también la canary de los deep-imports (`db._.relations`) que
  protegen el pin de rc.4.

## Limitaciones permanentes (re-documentadas, no bugs abiertos)

- Order-by-relation **to-MANY**: rechazado con error descriptivo (duplicaría
  filas padre); el colapso DISTINCT/GROUP BY no se implementa.
- `keysetPaginate`/`getRaw`: sin consumidores; no implementados.
- Auditoría UPSERTED con old/new vacíos: nota de paridad permanente.

## Migración

El consumidor que ya construye statements con el shape del DSL (todo el
ecosistema Aurora desde F2–F4) migra con dos renombrados mecánicos:

- Tipo importado: el `AuroraQueryStatement` de F1–F4 (y el `QueryStatement`
  legado de Sequelize en código anterior) pasan a `QueryStatement` en
  posiciones de TIPO.
- Usos como VALOR runtime (p. ej. `@ApiQuery({ type: QueryStatement })`):
  sustituir por `type: Object` — `QueryStatement` es una interface, no una
  clase.
