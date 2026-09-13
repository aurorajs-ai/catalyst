## Purpose

Esta capacidad asegura que el monorepo tenga una única fuente de verdad para la versión de la
aplicación, evitando que frontend y backend queden con números distintos tras un release. Un comando
de bump (`pnpm release`) sincroniza atómicamente los tres `package.json` (raíz, frontend, backend),
valida el argumento de versión o incremento SemVer, y crea el commit y el tag de Conventional Commits
correspondientes. El frontend, a su vez, muestra en el footer del sidebar la versión reportada en
caliente por el backend desplegado, no un valor horneado en el bundle, de modo que un operador siempre
ve la versión real en producción sin necesidad de recompilar el frontend.

## Requirements

### Requirement: Fuente de la verdad única para la versión

El `package.json` raíz del monorepo SHALL ser la única fuente de la verdad para
la versión de la aplicación. La herramienta de bump SHALL escribir el mismo
número en los tres `package.json` (raíz, `frontend/`, `backend/`) de forma
atómica, de modo que tras un bump los tres declaren idéntica `version`.

#### Scenario: Los tres package.json quedan sincronizados

- **WHEN** se ejecuta el bump a una versión `1.0.1`
- **THEN** el `version` de `package.json` (raíz), `frontend/package.json` y
  `backend/package.json` es `1.0.1` en los tres

#### Scenario: Escritura atómica sin corromper el JSON

- **WHEN** el bump reescribe los tres `package.json`
- **THEN** cada fichero conserva su formato (indentación y orden de claves) y el
  único campo modificado es `version`

### Requirement: Comando de bump `pnpm release`

El monorepo SHALL exponer un script `release` que acepte como argumento o bien
una versión semántica explícita (`x.y.z`) o bien uno de los incrementos
`patch` / `minor` / `major`. Cuando se indica un incremento, la nueva versión
SHALL calcularse a partir de la versión actual del `package.json` raíz siguiendo
SemVer. El argumento SHALL validarse y un valor inválido SHALL abortar sin
modificar ningún fichero.

#### Scenario: Versión explícita

- **WHEN** se ejecuta `pnpm release 2.3.4`
- **THEN** la nueva versión de los tres `package.json` es `2.3.4`

#### Scenario: Incremento patch

- **WHEN** la versión actual es `1.0.0` y se ejecuta `pnpm release patch`
- **THEN** la nueva versión es `1.0.1`

#### Scenario: Incremento minor

- **WHEN** la versión actual es `1.0.5` y se ejecuta `pnpm release minor`
- **THEN** la nueva versión es `1.1.0`

#### Scenario: Argumento inválido aborta sin tocar ficheros

- **WHEN** se ejecuta `pnpm release foo`
- **THEN** el comando termina con error y ningún `package.json` es modificado

### Requirement: Commit y tag automáticos

Tras sincronizar los tres `package.json`, la herramienta de bump SHALL crear por
defecto un commit con mensaje `chore(release): vX.Y.Z` que incluya los tres
ficheros modificados, y a continuación un git tag `vX.Y.Z`. El mensaje de commit
SHALL cumplir Conventional Commits (verificado por el `commit-msg` hook
existente).

#### Scenario: Commit + tag creados por defecto

- **WHEN** se ejecuta `pnpm release 1.2.0` en un árbol de trabajo limpio
- **THEN** existe un commit `chore(release): v1.2.0` que modifica los tres
  `package.json` y un git tag `v1.2.0` apuntando a ese commit

### Requirement: Display de la versión en el footer del sidebar

El frontend SHALL mostrar la versión de la aplicación como un texto pequeño, no
interactivo, en el footer del sidebar (`app-sidebar.ts`), debajo del bloque de
usuario, con el formato `v<version>`. La versión mostrada SHALL ser la reportada
por el backend desplegado (ver capability `system-health-endpoint`), no un valor
horneado en el bundle del frontend.

#### Scenario: La versión aparece bajo el bloque de usuario

- **WHEN** la aplicación frontend ha cargado y el backend reporta `1.0.1`
- **THEN** el footer del sidebar muestra el texto `v1.0.1` debajo del bloque de
  usuario

#### Scenario: Refleja la versión desplegada del backend

- **WHEN** el backend se redespliega con la versión `1.0.2` y el frontend
  recarga
- **THEN** el footer del sidebar muestra `v1.0.2` sin necesidad de recompilar el
  frontend
