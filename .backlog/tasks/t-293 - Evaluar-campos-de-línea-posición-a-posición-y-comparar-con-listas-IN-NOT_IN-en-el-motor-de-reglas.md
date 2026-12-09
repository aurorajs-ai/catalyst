---
id: T-293
title: >-
  Evaluar campos de línea posición a posición y comparar con listas (IN /
  NOT_IN) en el motor de reglas
status: Done
assignee: []
created_date: '2026-10-19 10:35'
updated_date: '2026-10-20 06:55'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:automation'
milestone: m-15
dependencies: []
references:
  - T-277
documentation:
  - >-
    .backlog/docs/doc-12 -
    PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md
priority: high
type: feature
ordinal: 164001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el motor de reglas solo compara un valor escalar con un texto. No puede evaluar un campo de línea posición a posición ni comprobar si un valor está en una lista, y el portal lo necesita: «si alguna línea tiene el localizador fuera de [A, B, C], la factura pasa a revisión».
Evidencia: los operadores reciben `value: string | null` (backend/src/@app/automation/shared/functions/automation-rules-engine-operators.function.ts); la condición y la celda guardan un solo `varchar(255)` (blueprint/automation/rules-engine-condition.aurora.yaml:71, rules-engine-definition-cell.aurora.yaml:59); un array nunca es igual a nada. Sale de la exploración de T-277 (2026-10-19).
Hecho cuando: un campo declarado de línea se evalúa en cada posición por separado, y las condiciones admiten IN y NOT_IN con una lista de valores, en el back y en el editor de la tabla de decisión.
Pregunta abierta para /opsx:explore: con varias condiciones de línea en una regla, ¿deben cumplirse todas en la MISMA posición?

Test command: pnpm --filter aurora-back test src/@app/automation/

Files to touch:
- blueprint/automation/
- backend/src/@app/automation/
- backend/src/@bridges/automation/rules-engine/
- frontend/src/app/domains/admin/apps/automation/
- frontend/public/i18n/automation/en.json
- frontend/public/i18n/automation/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un campo declara en su registro que es de línea; el motor no lo deduce al ver un array, con tests
- [x] #2 Un campo de línea se evalúa en cada posición de forma aislada: basta una posición que cumpla la condición para que la condición se cumpla (por ejemplo, línea 1 NOT_IN [A, B, C] → la regla se cumple aunque las demás líneas estén bien), con tests
- [x] #3 Los operadores IN y NOT_IN comparan un valor escalar con una lista de valores declarada en la condición, en campos de cabecera y de línea, con tests
- [x] #4 La condición y la celda de la tabla de decisión guardan una lista de valores, y el editor de la tabla de decisión permite escribirla
- [x] #5 Las reglas y los campos existentes dan el mismo resultado que antes, con tests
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
## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #484

## Registro de ejecución

- **Modo:** supervisada — tier:complex con mode:supervised; SDD interactivo con el propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #484

Evidencia de la DoD #2: Prettier limpio en los ficheros del diff salvo backend/src/@api/graphql.ts (salida del codegen; tampoco pasa en main); hr:lint-barrels del hook de commit sin violaciones en todos los commits; el lint completo y back:lint fallan en main por ficheros que este change no toca. Intervenciones humanas: tres órdenes ! para crear y copiar la BD temporal del e2e, que el clasificador denegó a la sesión.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 06:55
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
