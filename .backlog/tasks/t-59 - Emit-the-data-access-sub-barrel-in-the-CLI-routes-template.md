---
id: T-59
title: Emitir el sub-barrel de data-access en la plantilla de rutas del CLI
status: Done
assignee: []
created_date: '2026-09-10 22:44'
updated_date: '2026-09-13 00:36'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
references:
  - T-45
priority: medium
type: bug
ordinal: 20500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
La plantilla de rutas del CLI emite el import del resolver por deep path, lo cual HR-BARRELS-004 reporta. Medido en un main limpio, 2026-09-11: 57 hallazgos en 10 ficheros `*.routes.ts` generados (biller 13, production-planning 12, tools 7, o-auth 6, iam 6, business-partner-portal 6, sap-integration 3, common 2, northwind 1, hub 1).

Emitido hoy, en `frontend/src/app/domains/admin/apps/tools/tools.routes.ts`:

    import {
      customFieldDefinitionDetailResolver,
      customFieldDefinitionListResolver,
      customFieldDefinitionNewResolver,
    } from './custom-field-definition/data-access/custom-field-definition.resolvers';

SOLUCIÓN: emitir el SUB-BARREL de `data-access`, no el fichero:

    } from './custom-field-definition/data-access';

NO EMITIR EL BARREL DEL MÓDULO. `./custom-field-definition/index.ts` reexporta `./features`, así que un import estático desde ahí arrastraría cada componente de feature de ese módulo al chunk de rutas — la regresión de eager-payload que la regla existe para prevenir, y la misma trampa que T-45 documentó para los imports de lazy-route. El sub-barrel `data-access` es una forma de barrel legítima bajo el caso 2 de la regla (una carpeta con su propio `index.ts` que expone una superficie acotada), y no cuesta nada extra: los resolvers ya importan `detail-config` y `list-config` por sí mismos, así que el sub-barrel solo añade el módulo `.graphql` junto a ellos.

ALCANCE: la plantilla de rutas bajo `packages/cli/`. El barrel del módulo y el sub-barrel `data-access` ya se generan correctamente y no necesitan cambios. Los imports dinámicos `loadComponent: () => import('./<module>/features/<x>.component')` se mantienen EXACTAMENTE como están — T-45 eximió esa forma a propósito, y enrutarlos a través de un barrel rompería el code splitting por ruta.

MODO FRAMEWORK. Esta tarea edita el generador. Cambiar con `/catalyst-dev-mode framework` antes de trabajarla. Verificar el cambio regenerando un módulo y leyendo el fichero emitido, no solo con el test unitario.

Observación relacionada, FUERA DE ALCANCE: `custom-field-definition.resolvers.ts:21` importa el barrel de un módulo HERMANO (`'../../custom-field-group'`), lo que arrastra los componentes de feature de ese módulo al mismo chunk. Esa es una segunda fuga de eager-payload en el código data-access generado, con su propia causa y su propia plantilla. Plantearla por separado si se confirma real.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La plantilla de rutas emite el import del resolver desde el sub-barrel data-access del módulo, nunca desde el fichero de resolvers ni desde el barrel del módulo
- [x] #2 Los especificadores de los import() dinámicos de loadComponent son idénticos byte a byte a lo que la plantilla emite hoy
- [x] #3 Un tools.routes.ts regenerado produce cero hallazgos de HR-BARRELS, y pnpm hr:lint-barrels reduce a cero los 57 hallazgos de rutas generadas
- [x] #4 pnpm cli:test pasa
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
2026-09-13 en sesion (modo framework). Correccion de premisa: el import por deep-path no lo emite la plantilla .eta de rutas (solo el bootstrap vacio) sino el generador ts-morph CodeWriter.generateFrontRoutes (code-writer.ts:~1083); se corrige ahi, con migracion in-place del moduleSpecifier antiguo porque ImportDriver empareja por texto exacto. Verificado con regeneracion real de tools/custom-field-definition (binario del worktree): unico diff aceptado el import de tools.routes.ts; un .origin de deriva rechazado y un fichero patched-in-place restaurado. Los otros nueve *.routes.ts alineados a mano (sin regenerar: ficheros de ambito de BC sin .origin). hr:lint-barrels en rutas: 57 -> 2. Los 2 restantes (production-planning/planner y production-dashboard) son pantallas escritas a mano sin YAML ni sub-barrel data-access: no son el defecto de T-59 y crear un barrel es un artefacto nuevo; quedan como deuda fuera de alcance (decision del orquestador, sin tarea). Observacion medida, fuera de alcance: custom-field-definition.resolvers.ts:21 importa el barrel del modulo hermano custom-field-group, que reexporta features (segunda fuga de eager-payload, plantilla propia).

2026-09-13 correccion tras la revision del tier: un data-access/index.ts en un modulo escrito a mano sigue el patron del modulo y no es un artefacto nuevo (Architectural Artifact Gate: 'a file inside an existing module that follows its pattern'); se crean los sub-barrels de planner y production-dashboard y AC3 queda literal (57 -> 0). Defectos corregidos en la rama de fusion de imports: alias y namespace del import antiguo se perdian al migrar. Seguimiento framework sin tarea: primitiva ImportDriver.relocateImport(from, to) por binding local en vez del caso especial de 25 lineas.

Revision del tier aplicada. AC1: code-writer.ts generateFrontRoutes emite './<modulo>/data-access' (resolversModulePath), con migracion in-place del especificador antiguo que conserva alias, namespace y default imports (tests con fixture de ambas formas, rojo->verde). AC2: test de migracion compara las lineas loadComponent literalmente contra el fixture. AC3: tools.routes.ts regenerado sin hallazgos; los diez *.routes.ts alineados y los sub-barrels data-access de planner y production-dashboard creados: hr:lint-barrels en rutas 57 -> 0. AC4: pnpm cli:test 2622. tsc frontend 0 errores; ng test production-planning 184/184, tools 121/121; espejo sin deriva; pies de atribucion a cero.

PR: https://github.com/avvale/aurora-catalyst/pull/168
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-13 00:36
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
