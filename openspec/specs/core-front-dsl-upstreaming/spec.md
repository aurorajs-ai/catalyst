# core-front-dsl-upstreaming Specification

## Purpose

F4 ported the frontend to the Aurora Query DSL by defining its vocabulary and `QueryStatement`-shaped types locally, inside `frontend/src/@aurora/query-dsl/` — a deliberate choice so the frontend's merge window would not be coupled to an external package's publish cycle. That local file's own comment already carried the mandate forward: "upstream this vocabulary to `@aurorajs.dev/core-front` as a shared type." This capability executes that mandate as part of the program's closing phase: it mirrors the DSL vocabulary and `QueryStatement` into `@aurorajs.dev/core-front` — the canonical package every DSL consumer (frontend today, any future TypeScript consumer tomorrow) should import from — and, in the same major, retires the legacy `Operator` enum that `core-front` had carried since before the DSL existed. Once the package rebuilds and republishes, the frontend's local `@aurora/query-dsl` barrel stops defining the vocabulary itself and becomes a thin shim re-exporting it from the package, so every builder, composable, and hand-written call site keeps importing from the same `@aurora/query-dsl` alias it always has — zero import churn, only the shim's source changes.

## Requirements

### Requirement: Upstream del vocabulario del Aurora Query DSL a `@aurorajs.dev/core-front`

El paquete `@aurorajs.dev/core-front` SHALL incorporar el vocabulario de operadores DSL + los tipos `QueryStatement` (espejo 1:1 de `frontend/src/@aurora/query-dsl/`: `operator.ts`, `query-statement.ts` y su barrel), ubicados de forma coherente con la estructura del paquete (candidato `src/domain/persistence/query-dsl/`) y exportados por la cadena de barrels `persistence/index.ts → domain/index.ts → src/index.ts`. El vocabulario MUST usar claves de operador desnudas (`iLike`, `eq`, `in`, `and`, `or`, …), no el enum bracketed legado.

#### Scenario: El vocabulario DSL es consumible desde el paquete publicado

- **WHEN** un consumidor importa desde `@aurorajs.dev/core-front`
- **THEN** el vocabulario de operadores DSL y `QueryStatement` están disponibles por el barrel público del paquete

#### Scenario: El upstream es un espejo del contrato local del frontend

- **WHEN** se comparan los tipos upstream con `frontend/src/@aurora/query-dsl/`
- **THEN** son estructuralmente equivalentes (mismo vocabulario de operadores, misma forma de `QueryStatement`)

### Requirement: Borrado del enum `Operator` legado de `core-front`

El paquete SHALL eliminar el enum `Operator` legado (`src/domain/persistence/sql-statement/operator.ts` y su export de barrel) y resolver su único uso interno `ContactOperator` en `src/domain/types/aurora.types.ts` (retipándolo a los operadores DSL `and`/`or` del nuevo vocabulario, o eliminándolo si el survey no halla consumidor). Es un cambio **BREAKING** del paquete.

#### Scenario: El enum bracketed desaparece del paquete

- **WHEN** se completa el borrado
- **THEN** `src/domain/persistence/index.ts` ya no exporta `Operator` y no queda referencia al enum bracketed legado en `src`

#### Scenario: `ContactOperator` no rompe la build tras el borrado

- **WHEN** se construye el paquete (`ng-packagr`) tras resolver `ContactOperator`
- **THEN** la build pasa sin referencias colgantes al enum eliminado

### Requirement: Release MAJOR de `@aurorajs.dev/core-front` preparada

El paquete SHALL bumpear su versión de `1.1.0` a `2.0.0` reflejando el breaking change (enum `Operator` eliminado, vocabulario DSL upstream añadido), con la build ng-packagr verde y notas de release. La publicación real MUST quedar como acción que el usuario ejecuta o aprueba.

#### Scenario: El bump refleja el breaking change

- **WHEN** se prepara la release
- **THEN** `package.json` declara `2.0.0`, la build pasa, y las notas listan el borrado del enum `Operator` y el upstream del DSL

### Requirement: Swap del consumidor frontend al vocabulario upstream vía barrel-shim

El barrel `frontend/src/@aurora/query-dsl/index.ts` SHALL pasar a re-exportar el vocabulario de operadores + `QueryStatement` desde `@aurorajs.dev/core-front` en vez de definirlos localmente. Los builders, composables y usos hand-written MUST NO cambiar sus imports (siguen consumiendo por el barrel `@aurora/query-dsl`, HR-BARRELS-002); solo el shim cambia su fuente. El swap MUST quedar gated a core-front `2.0.0` reconstruido en `dist` (por el cacheo stale del consumo `file:`).

#### Scenario: El shim re-exporta desde el paquete sin churn de imports

- **WHEN** se inspecciona `frontend/src/@aurora/query-dsl/index.ts` tras el swap
- **THEN** re-exporta desde `@aurorajs.dev/core-front` y ningún builder/composable/uso hand-written ha cambiado su línea de import

#### Scenario: El frontend compila contra el vocabulario upstream

- **WHEN** se reconstruye core-front `2.0.0` en `dist`, se fuerza la reinstalación en el consumidor y se corre `pnpm --filter aurora-front build`
- **THEN** el build pasa consumiendo el vocabulario DSL desde el paquete, preservando la semántica de cada query
