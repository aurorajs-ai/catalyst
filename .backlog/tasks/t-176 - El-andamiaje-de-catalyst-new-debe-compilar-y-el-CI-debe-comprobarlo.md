---
id: T-176
title: 'El andamiaje de catalyst new debe compilar, y el CI debe comprobarlo'
status: Done
assignee: []
created_date: '2026-09-20 20:48'
updated_date: '2026-10-04 08:00'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
dependencies:
  - T-234
references:
  - T-174
  - T-170
  - openspec/changes/verify-scaffolded-app-builds/proposal.md
priority: high
type: bug
ordinal: 53001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un backend creado con catalyst new no compila. La plantilla packages/cli/src/templates/backend/application llega con src/@app y src/@api vacíos, pero sus ficheros agregadores siguen importando módulos de negocio que el andamiaje no distribuye. Ninguna comprobación lo detecta: test:packager y cli-template-drift-check solo comparan el espejo con una regeneración de sí mismo. El CLI 2.0.0 publicado el 2026-09-20 lleva ese andamiaje, igual que la 1.1.3.
Evidencia: nest build sobre una copia de la plantilla da 158 errores (medido en T-174, 2026-09-20). src/@config/drizzle/aurora-field-schemas.ts importa 60 módulos de @app que no existen en el andamiaje, y bridges.module.ts usa 9 identificadores sin import; en main ocurría lo mismo antes de T-174. Cinco funciones de scripts/packager/lib/code-writer.mjs fallan en silencio cuando no encuentran lo que deben quitar (removeDecoratorProperty, changeProviderUseClass, removeCallExpressionArgument, removeProviderFromArray, removeObjectProperty); removeImport ya lanza un error. La cabecera de scripts/release-cli.ts avisa NO PUBLICAR TODAVÍA por esta causa.
Hecho cuando: un backend y un frontend ensamblados con catalyst new compilan sin ediciones a mano, y un job de CI lo comprueba en cada PR que toque el empaquetador o las plantillas.

El cambio OpenSpec verify-scaffolded-app-builds ya existe, con 0 de 26 tareas: se aplica con /opsx:apply, no se vuelve a proponer. Su propuesta es del 2026-08-05 y cita cifras anteriores a T-174 (6 + 5 módulos): hay que revisarla contra el estado actual antes de aplicarla.

Test command: pnpm test:packager

Files to touch:
- scripts/packager/
- packages/cli/src/templates/
- .github/workflows/
- scripts/release-cli.ts
- openspec/changes/verify-scaffolded-app-builds/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un backend ensamblado con catalyst new compila con nest build sin ninguna edición a mano, y su grafo carga con node -e "await import('./dist/src/app.module.js')"
- [x] #2 Un frontend ensamblado con catalyst new compila sin ninguna edición a mano
- [x] #3 Un job de CI ensambla un andamiaje completo y lo compila en cada PR que toque scripts/packager/ o packages/cli/src/templates/, y falla si no compila
- [x] #4 Los pasos de limpieza del backend deciden qué quitar a partir de los imports reales, no de una lista de nombres de contexto
- [x] #5 Ninguna función del empaquetador ignora en silencio un elemento que debía quitar y no encuentra: el empaquetador aborta nombrando el fichero y el elemento
- [x] #6 Se retira el aviso NO PUBLICAR TODAVÍA de la cabecera de scripts/release-cli.ts
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Medición del 2026-09-20 y decisión de aplazar

Decisión del propietario (2026-09-21): T-176 se aplaza hasta que haga falta generar una instalación nueva con catalyst new. Vuelve a To Do sin cambios de código. La rama task/T-176 y su worktree se retiraron vacíos.

El problema NO viene de T-174 (NestJS 12). Medido en el commit 8d582e4d4 (2026-09-05, NestJS 11): el espejo ya llevaba 73 imports de @app en aurora-field-schemas.ts y 5 de @api en app.module.ts, con src/@app y src/@api vacíos. Causa: catalyst generate añade entradas a los agregadores (registerBcInDrizzleAggregation y registerModuleInFieldSchemaRegistry en packages/cli/src/generator, code-writer.ts) y nada las quita; el empaquetador limpia dos ficheros con una lista de nombres a mano.

Backend ensamblado con catalyst new, sin paquetes: nest build da 155 errores (no 158). Por fichero: aurora-drizzle-schema.ts 69 (12 imports rotos más 57 en cascada de tipos), aurora-field-schemas.ts 60, bridges.module.ts 14 (5 imports rotos más 9 identificadores sin import), app.module.ts 5, storage-account.providers.ts 2, @bridges/storage-account 5. Sin paso de limpieza hoy: los dos agregadores de @config/drizzle, @config/storage-account y @bridges/storage-account (el glob de exclusión de copyApplication no lo cubre). La forma vacía válida de los agregadores es un objeto literal vacío por cada constante exportada; el generador ancla por estructura, no por marcador.

El diseño del cambio OpenSpec verify-scaffolded-app-builds solo cubre app.module.ts y bridges.module.ts (19 de los 155 errores) y no tiene tarea para el criterio 5. Su contexto está caducado: gap-finder ya no se importa, el conjunto de imports rotos de bridges.module.ts cambió, core-back va por ^4.0.0 y no ^2.0.0, y su afirmación de que el frontend no tiene el problema es falsa. Hay que reescribir design.md y tasks.md antes de aplicar.

Frontend ensamblado con catalyst new, sin paquetes: no puede compilar. El prebuild (graphql-codegen) falla porque @aurora/modules/authentication usa OAuthCreateTokenInput, OAuthRevokeTokenInput y OAuthCreateImpersonateTokenInput, que viven en @api/o-auth/flows/graphql/flows.graphql y solo llegan con el paquete identity de catalyst add. Ninguna limpieza del empaquetador lo arregla. El criterio 2, leído literal, no se puede cumplir sin decidir antes qué unidad compila.

Con new más add identity: el codegen del frontend pasa, pero ng build da 22 errores porque la plantilla pide core-front ^1.0.9, npm tiene hasta 1.1.0 sin el Query DSL, y la 2.0.0 local está sin publicar. El backend baja a 138 errores y aparecen defectos nuevos: o-auth depende de @bridges/tools/key-value y tools no tiene paquete en BACK_PACKAGES; wireBridgesModule escribe un import a @bridges/iam/index.js que el paquete iam no distribuye. catalyst add no tiene modo no interactivo (falla sin TTY), así que un CI no lo puede ejecutar. Los paquetes hub y dashboard existen en disco y ningún menú los alcanza.

Funciones silenciosas de code-writer.mjs: en una pasada real de publish.mjs solo dos llamadas caen en el camino silencioso, ambas removeObjectProperty sobre environment.msEntraId desde scripts/packager/frontend/application.mjs línea 294. Esa propiedad ya no existe en el origen; la llamada es código muerto y hay que retirarla al hacer que la función lance.

Decisión pendiente al retomar, antes de tocar código: qué unidad debe compilar el CI. Opción 1, new para el backend y new más add identity para los dos stacks; amplía el alcance a packages/cli/src/generator y a la dependencia de tools. Opción 2, mover identity a la base del andamiaje; cambia el contrato de generación. Opción 3, partir la tarea: backend, guarda, funciones silenciosas y CI de backend aquí, y el frontend en una tarea nueva. Requisito previo en cualquier caso: publicar core-front 2.0.0 y subir el suelo de la plantilla.

## Decisión del 2026-10-01

El propietario elige la opción 1: el job de CI compila el backend de catalyst new y los dos stacks de catalyst new más add identity, por ser el ejemplo más real. El alcance incluye packages/cli/src/generator, un modo no interactivo de catalyst add y el paquete de tools que o-auth necesita. core-front 2.0.1 está publicado en npm (latest); falta subir el suelo de la plantilla del frontend, hoy ^1.0.9.

## Filtro de rutas del job (2026-10-01)

El propietario acepta reducir el filtro del criterio 3: el job vigila packages/cli/src/templates/{backend,frontend,monorepo}, scripts/packager/ y el código que ejecutan new y add. Quedan fuera codegen/, ai/ y pipeline/, porque ni new ni add los leen.

## T-176 espera a T-234 (2026-10-01)

Decisión del propietario: tools debe poder instalarse sin identity; el desacoplamiento de @bridges no puede romperse en el seeder. T-234 desacopla el seeder generado de IAM y saca tools a un paquete propio. T-176 espera a T-234. La rama task/T-176 conserva el cambio OpenSpec revisado (commit c07910e3c); al retomar, D4 pasa de tools dentro de identity a tools como paquete propio.

Evidencia de los criterios (PR #387, último commit f260331b9):
- #1: catalyst new -> nest build con 0 errores y node -e "await import('./dist/src/app.module.js')" carga. Medido a mano (tarea 8.1) y en CI: pasos «Build the backend of catalyst new» y «Load the compiled backend module graph», run verde https://github.com/avvale/aurora-catalyst/actions/runs/36988135793.
- #2: la unidad es new + add identity (el frontend de new solo no tiene los tipos OAuth; decisión del propietario del 2026-10-01). ng build con 0 errores, a mano (8.2) y en CI (paso «Build the frontend with identity installed», mismo run).
- #3: .github/workflows/scaffold-build-check.yml en cada PR que toca scripts/packager/**, templates/{backend,frontend,monorepo}/**, commands/{new,add}/**, generator/**, package.json y lockfile del CLI. Rojo sobre e2b13d6f3 (solo el workflow): https://github.com/avvale/aurora-catalyst/actions/runs/36978042824, falla en «Build the backend of catalyst new» con 237 errores. Verde: run 36988135793. templates/{codegen,ai,pipeline} quedan fuera a propósito: ni new ni add los leen.
- #4: scripts/packager/lib/bc-pruning.mjs deriva los BC de backend/src/@app y poda por imports reales; application.mjs no contiene nombres de BC (grep) y el test «leaves a bounded context added later out of @bridges and @config without editing anything» está en verde.
- #5: las 9 funciones de code-writer.mjs y cleanNavMainIcons lanzan nombrando fichero y elemento (tests en code-writer.test.mjs y frontend/application.test.mjs); sonda negativa: publish.mjs aborta con exit 1 al renombrar msEntraId.
- #6: grep -n "NO PUBLICAR" scripts/release-cli.ts no devuelve nada (commit b29e18f38).
DoD: test:packager 289/289 y cli:test 3592 passing; Prettier pasa sobre el workflow y scripts/ está fuera de PRETTIER_WORKSPACES por convención; el diff no toca ficheros .ts gobernados por HR-BARRELS (backend/, frontend/), así que el lint de barrels sobre el diff no tiene nada que comprobar.
Puertas: /security-review sin hallazgos ≥ 8; judgment-day (dos jueces + /code-review high): 5 hallazgos verificados y corregidos, re-juicio aprobado; conformidad de spec: 27/27 escenarios implementados.

## Registro de ejecución

- **Modo:** supervisada — toca scripts/packager/ (lista dura del despachador) y packages/cli/, y lleva mode:supervised
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 6 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #387
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-02 09:47
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
