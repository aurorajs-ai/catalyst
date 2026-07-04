## ADDED Requirements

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

#### Scenario: Ningún fichero del paquete referencia `QueryStatement`/`Operator`/`IndexHints`

- **WHEN** se busca (`rg`) `QueryStatement`, `IndexHints` o el enum `Operator` legado sobre `src`
- **THEN** no hay coincidencias fuera de las del DSL (`QueryStatement`, `AuroraOperator`)

### Requirement: Retipado de los puertos `IRepository`/`ICriteria` a `QueryStatement`

Los puertos `IRepository` (`repository.ts`) e `ICriteria` (`criteria.ts`) SHALL tipar todos sus parámetros de query (`queryStatement`, `constraint`, `finderQueryStatement`, y las firmas de `implements`/`mergeQueryConstraintStatement`) sobre `QueryStatement` en vez de `QueryStatement`. La cascada interna (`drizzle.criteria.ts`, `drizzle-base.repository.ts`, `drizzle-catalyst.repository.ts`, `drizzle.repository.ts`, `mock.repository.ts`, `infrastructure/i18n/core-add-i18n-constraint.service.ts` y `domain/types/aurora.types.ts`) MUST retiparse en consecuencia. La superficie pública de `IRepository` (los 16 métodos y su forma de retorno) MUST NO cambiar más allá del tipo del contrato de query.

#### Scenario: El puerto expone el contrato DSL, no el Sequelize-shaped

- **WHEN** se inspecciona la firma de `IRepository` e `ICriteria`
- **THEN** los parámetros de query se tipan sobre `QueryStatement` y no queda ninguna importación de `QueryStatement` en el paquete

#### Scenario: El motor Drizzle valida el DSL sin apoyarse en asignabilidad estructural laxa

- **WHEN** `DrizzleCriteria.implements` recibe un `QueryStatement`
- **THEN** lo valida vía `QueryDslValidator` con el tipo ya correcto, sin narrowing implícito desde un `QueryStatement` de campos `any`

#### Scenario: El consumidor ya migrado compila contra el puerto retipado

- **WHEN** se compila el backend consumidor (`pnpm --filter aurora-back build`) contra el core-back retipado
- **THEN** el build pasa sin errores de tipo, porque el consumidor ya pasa objetos `QueryStatement`

### Requirement: Retirada ordenada de las dependencias Sequelize

El `package.json` de `aurora-core-back` SHALL eliminar `sequelize`, `sequelize-typescript`, `@nestjs/sequelize` y `pg-hstore`, conservando `pg`, `@types/pg` y `drizzle-orm`. La retirada MUST NO dejar `pg-hstore` declarado en un estado donde `sequelize` ya no esté (salen juntas), porque Sequelize hace un `require('pg-hstore')` incondicional con dialecto postgres y el orden inverso rompería el arranque. La eliminación MUST ejecutarse solo tras el borrado del motor y del código que lo importa.

#### Scenario: Las cuatro dependencias Sequelize salen y las de Drizzle permanecen

- **WHEN** se editan las dependencias del paquete
- **THEN** `sequelize`, `sequelize-typescript`, `@nestjs/sequelize` y `pg-hstore` desaparecen, y `pg` + `drizzle-orm` permanecen

#### Scenario: `drizzle-orm` se mantiene pineado en `1.0.0-rc.4`

- **WHEN** se revisa la dependencia `drizzle-orm`
- **THEN** queda pineada en `1.0.0-rc.4` (no hay GA `1.0.0` estable; el `latest` de npm `0.45.2` es RQB v1 no viable), con una nota de re-chequeo de GA en el momento de la release

### Requirement: Release MAJOR de `@aurorajs.dev/core-back` preparada

El paquete SHALL bumpear su versión de `2.0.0` a `3.0.0` reflejando los breaking changes (motor Sequelize borrado, `QueryStatement`/`Operator`/`IndexHints` eliminados, puerto retipado a `QueryStatement`), con la build verde y notas de release. La publicación real (`npm publish` / flujo de release de la organización) MUST quedar como acción que el usuario ejecuta o aprueba — F5 no publica por su cuenta.

#### Scenario: El bump y las notas reflejan los breaking changes

- **WHEN** se prepara la release
- **THEN** `package.json` declara `3.0.0`, la build (`pnpm build`) pasa, y las notas listan los breaking changes del major

#### Scenario: La publicación queda en manos del usuario

- **WHEN** F5 termina el trabajo de código
- **THEN** el paquete queda listo para publicar pero NO se ha publicado ni commiteado sin acción del usuario
