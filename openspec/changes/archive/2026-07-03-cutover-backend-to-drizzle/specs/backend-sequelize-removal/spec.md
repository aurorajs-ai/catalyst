## ADDED Requirements

### Requirement: Eliminación de las dependencias Sequelize del backend

El `backend/package.json` SHALL eliminar `sequelize`, `sequelize-typescript`, `@nestjs/sequelize` y `pg-hstore`, conservando `pg` y `drizzle-orm`. La eliminación MUST ejecutarse solo después de que no quede ningún import de Sequelize en `backend/src` (todos los módulos regenerados, todo el código hand-written portado, y el wire/DI girado). Es la última tarea de la fase.

#### Scenario: Cero imports de Sequelize antes de quitar las deps

- **WHEN** se prepara la eliminación de dependencias
- **THEN** una búsqueda (`rg`) de `sequelize`/`sequelize-typescript`/`@nestjs/sequelize` sobre `backend/src` devuelve cero coincidencias

#### Scenario: pg permanece como dependencia

- **WHEN** se editan las dependencias del backend
- **THEN** `pg` y `drizzle-orm` permanecen y las cuatro dependencias Sequelize se retiran

### Requirement: Orden obligado de eliminación (`pg-hstore` no antes que `sequelize`)

La eliminación SHALL retirar `pg-hstore` y `sequelize` juntas, y MUST NO retirar `pg-hstore` mientras `sequelize` siga presente, porque Sequelize hace un `require('pg-hstore')` incondicional con dialecto postgres y quitarlo antes rompería el arranque.

#### Scenario: pg-hstore y sequelize salen en la misma operación

- **WHEN** se retiran las dependencias
- **THEN** `pg-hstore` no se retira en un estado en el que `sequelize` siga declarado, evitando romper el arranque

### Requirement: Verificación de cierre del cutover

El cierre SHALL verificarse con la suite completa del backend en verde (`pnpm --filter aurora-back test`), un boot smoke contra un Postgres real, y las suites e2e de aceptación de los BCs con cobertura (`backend/test/acceptance/<bc>/`).

#### Scenario: El backend arranca sobre Drizzle sin Sequelize instalado

- **WHEN** se arranca el backend contra un Postgres real tras quitar las deps Sequelize
- **THEN** el arranque es limpio (sin `require` fallido de Sequelize/`pg-hstore`) y las operaciones CRUD básicas responden vía el motor Drizzle

#### Scenario: Las suites e2e de aceptación pasan sobre Drizzle

- **WHEN** se corren las suites de `backend/test/acceptance/` de los BCs cubiertos (`authentication`, `health`, `hub`, `o-auth`, `reporting`)
- **THEN** pasan contra el motor Drizzle, confirmando paridad de comportamiento
