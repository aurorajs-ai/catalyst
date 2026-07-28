# @aurorajs.dev/core-front 2.0.0

Release F5 — upstream del vocabulario del Aurora Query DSL a su hogar
canónico compartido, y retirada del enum legado.

## BREAKING CHANGES

- **Enum `Operator` eliminado.** El enum bracketed legado
  (`'[iLike]'`, `'[or]'`, `'[col]'`, …, ~34 valores, espejo del shape
  Sequelize) ha sido borrado (`src/domain/persistence/sql-statement/`).
- **`ContactOperator` eliminado.** Derivaba de `Operator.and | Operator.or` y
  no tenía ningún consumidor (verificado por survey en el frontend consumidor,
  que dejó de importar ambos en F4; re-verificado en el corte de F5 — el
  barrel-shim `frontend/src/@aurora/query-dsl/index.ts` solo re-exporta el
  vocabulario DSL de `@aurorajs.dev/core-front`, ningún `Operator`/
  `ContactOperator`). El directorio `src/domain/types/` sale con él (no
  contenía nada más).

## Nuevo

- **Vocabulario del Aurora Query DSL** en
  `src/domain/persistence/query-dsl/`, exportado por el barrel raíz:
  - Constantes: `WHERE_OPERATOR`, `LOGICAL_OPERATOR`,
    `AGGREGATE_FUNCTION`, `ORDER_DIRECTION`.
  - Tipos: `QueryStatement`, `WhereClause`/`WhereLeaf`/
    `LogicalWhere`/`FieldWhere`, `OrderClause`,
    `RelationNode`/`RelationsBlock`,
    `AggregateField`/`AggregationBlock`, `ScalarValue`, y los
    tipos de operador derivados.

  Es el espejo 1:1 del vocabulario que el frontend consumidor definió
  localmente en F4 (`frontend/src/@aurora/query-dsl/`) con el mandato
  explícito de subirlo aquí; el shim del frontend re-exporta ahora desde este
  paquete.

  Nota de nombres: el vocabulario se publica SIN el prefijo `Aurora` que
  llevaban los nombres de F4 (`AuroraQueryStatement`, `AURORA_WHERE_OPERATOR`,
  …) — decisión de 2026-07-04, previa a publicar la major: ya estamos en
  Aurora, el prefijo era redundante. Como 2.0.0 no se ha publicado, el
  renombrado no rompe a ningún consumidor externo. `AuroraScalar` se renombra
  a `ScalarValue` (evita la colisión con el decorador `Scalar` de
  `@nestjs/graphql` en el ecosistema backend). En el wire GraphQL, el input
  pasa de `AuroraQueryStatementInput` a `QueryStatementInput`.

## Migración

- Quien importara `Operator` de este paquete debe migrar a las constantes DSL
  (`WHERE_OPERATOR`/`LOGICAL_OPERATOR`) — claves bare
  (`iLike`, `and`) en lugar de bracketed (`'[iLike]'`, `'[and]'`).
- `ContactOperator` → `LogicalOperator` (o el subconjunto `'and' | 'or'`
  si se necesita exactamente ese par).
