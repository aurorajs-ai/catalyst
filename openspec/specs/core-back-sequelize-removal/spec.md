# core-back-sequelize-removal Specification

## Purpose

This is the closing act of the Sequelize→Drizzle program in `@aurorajs.dev/core-back`: F1 introduced the Drizzle engine and the Aurora Query DSL alongside Sequelize (a deliberate coexistence decision so both engines could sit behind the same port shape), F2 retargeted the CLI codegen, F3 cut the consumer backend over to Drizzle, and F4 ported the frontend to the DSL. Sequelize itself, though, kept running inside `core-back` the whole time, and the `IRepository`/`ICriteria` ports were still typed on `QueryStatement` — the Sequelize `FindOptions` shape copied into the domain as a legacy contract. Removing Sequelize now that no consumer depends on it eliminates the reason the port ever needed a Sequelize-shaped type: the port can (and must) type on the DSL's own `QueryStatement` successor instead, ending the structural-assignability workaround the Drizzle criteria adapter relied on. This capability packages that removal — the Sequelize engine tree, the legacy domain types (`QueryStatement`/`Operator`/`IndexHints`), the four Sequelize dependencies (removed together with `pg-hstore`, never before `sequelize`, because Sequelize does an unconditional `require('pg-hstore')` for the postgres dialect) — together with the port retyping that is the actual breaking change justifying the `3.0.0` major. The publication of that major is prepared and documented here; executing/approving the `npm publish` stays the user's action.

## Requirements

### Requirement: Borrado del motor Sequelize de `aurora-core-back`

El paquete `@aurorajs.dev/core-back` SHALL eliminar `src/infrastructure/persistence/sequelize/` por completo (los dos base repos, `sequelize.criteria.ts`, `sequelize-auditing-agent.ts`, el decorador `@Auditable`, `sequelize-config.module.ts`, `functions/` y sus specs) y su export del barrel `src/infrastructure/persistence/index.ts`. El motor Drizzle MUST permanecer como el único motor de persistencia.

#### Scenario: Cero rastro de Sequelize en el árbol de fuentes

- **WHEN** se completa el borrado
- **THEN** no existe el directorio `src/infrastructure/persistence/sequelize/` y una búsqueda (`rg`) de `sequelize`/`sequelize-typescript`/`@nestjs/sequelize` sobre `src` devuelve cero coincidencias

#### Scenario: El barrel de persistencia deja de exportar el motor borrado

- **WHEN** se inspecciona `src/infrastructure/persistence/index.ts`
- **THEN** ya no contiene `export * from './sequelize'` y conserva los exports de `./drizzle` y `./mock`

### Requirement: Borrado de los tipos de dominio legados (`sql-statement/`)

El paquete SHALL eliminar `src/domain/persistence/sql-statement/` por completo — `QueryStatement` (el `FindOptions` de Sequelize copiado), el enum `Operator` de ~34 valores, y el fósil solo-MySQL `IndexHints` — junto con sus exports del barrel `src/domain/persistence/index.ts`. El tipo sucesor `QueryStatement` (en `src/domain/persistence/query-dsl/`) MUST ser el único contrato de query del dominio.

#### Scenario: Los tipos legados desaparecen del dominio y del barrel

- **WHEN** se completa el borrado
- **THEN** no existe `src/domain/persistence/sql-statement/` y `src/domain/persistence/index.ts` ya no exporta `./sql-statement/operator` ni `./sql-statement/sql-statement`

#### Scenario: Ningún fichero del paquete referencia el `QueryStatement`/`Operator`/`IndexHints` legado

- **WHEN** se busca (`rg`) `QueryStatement`, `IndexHints` o el enum `Operator` legado sobre `src`
- **THEN** no hay coincidencias fuera del vocabulario DSL sucesor (el `QueryStatement` de `query-dsl/query-statement.ts`, y los tipos `WhereOperator`/`LogicalOperator` de `query-dsl/operator.ts`, cuyos nombres contienen la subcadena "Operator" por diseño pero no son el enum legado)

### Requirement: Retipado de los puertos `IRepository`/`ICriteria` a `QueryStatement`

Los puertos `IRepository` (`repository.ts`) e `ICriteria` (`criteria.ts`) SHALL tipar todos sus parámetros de query (`queryStatement`, `constraint`, `finderQueryStatement`, y las firmas de `implements`/`mergeQueryConstraintStatement`) sobre el `QueryStatement` sucesor del DSL (`query-dsl/query-statement.ts`), dejando de tipar sobre el `QueryStatement` legado de Sequelize (`sql-statement/sql-statement.ts`, eliminado por este mismo change). La cascada interna (`drizzle.criteria.ts`, `drizzle-base.repository.ts`, `drizzle-catalyst.repository.ts`, `drizzle.repository.ts`, `mock.repository.ts`, `infrastructure/i18n/core-add-i18n-constraint.service.ts` y `domain/types/aurora.types.ts`) MUST retiparse en consecuencia. La superficie pública de `IRepository` (los 16 métodos y su forma de retorno) MUST NO cambiar más allá del tipo del contrato de query.

#### Scenario: El puerto expone el contrato DSL, no el Sequelize-shaped

- **WHEN** se inspecciona la firma de `IRepository` e `ICriteria`
- **THEN** los parámetros de query se tipan sobre el `QueryStatement` del DSL (`query-dsl/`) y no queda ninguna importación del `QueryStatement` legado de Sequelize (`sql-statement/`, ya eliminado) en el paquete

#### Scenario: El motor Drizzle valida el DSL sin apoyarse en asignabilidad estructural laxa

- **WHEN** `DrizzleCriteria.implements` recibe un `QueryStatement`
- **THEN** lo valida vía `QueryDslValidator` con el tipo ya correcto, sin narrowing implícito desde el `QueryStatement` legado (Sequelize-shaped, de campos `any`, ya eliminado)

#### Scenario: El consumidor ya migrado compila contra el puerto retipado

- **WHEN** se compila el backend consumidor (`pnpm --filter aurora-back build`) contra el core-back retipado
- **THEN** el build pasa sin errores de tipo, porque el consumidor ya pasa objetos `QueryStatement` del DSL

### Requirement: Retirada ordenada de las dependencias Sequelize

El `package.json` de `aurora-core-back` SHALL eliminar `sequelize`, `sequelize-typescript`, `@nestjs/sequelize` y `pg-hstore`, conservando `pg`, `@types/pg` y `drizzle-orm`. La retirada MUST NO dejar `pg-hstore` declarado en un estado donde `sequelize` ya no esté (salen juntas), porque Sequelize hace un `require('pg-hstore')` incondicional con dialecto postgres y el orden inverso rompería el arranque. La eliminación MUST ejecutarse solo tras el borrado del motor y del código que lo importa.

#### Scenario: Las cuatro dependencias Sequelize salen y las de Drizzle permanecen

- **WHEN** se editan las dependencias del paquete
- **THEN** `sequelize`, `sequelize-typescript`, `@nestjs/sequelize` y `pg-hstore` desaparecen, y `pg` + `drizzle-orm` permanecen

#### Scenario: `drizzle-orm` se mantiene pineado en `1.0.0-rc.5`

- **WHEN** se revisa la dependencia `drizzle-orm`
- **THEN** queda pineada en `1.0.0-rc.5` (no hay GA `1.0.0` estable; la línea `0.45.x` del `latest` de npm es RQB v1 no viable), con una nota de re-chequeo de GA en el momento de la release

### Requirement: Release MAJOR de `@aurorajs.dev/core-back` preparada

El paquete SHALL bumpear su versión de `2.0.0` a `3.0.0` reflejando los breaking changes (motor Sequelize borrado, `QueryStatement`/`Operator`/`IndexHints` legados eliminados, puerto retipado al `QueryStatement` del DSL), con la build verde y notas de release. La publicación real (`npm publish` / flujo de release de la organización) MUST quedar como acción que el usuario ejecuta o aprueba — F5 no publica por su cuenta.

#### Scenario: El bump y las notas reflejan los breaking changes

- **WHEN** se prepara la release
- **THEN** `package.json` declara `3.0.0`, la build (`pnpm build`) pasa, y las notas listan los breaking changes del major

#### Scenario: La publicación queda en manos del usuario

- **WHEN** F5 termina el trabajo de código
- **THEN** el paquete queda listo para publicar pero NO se ha publicado ni commiteado sin acción del usuario
