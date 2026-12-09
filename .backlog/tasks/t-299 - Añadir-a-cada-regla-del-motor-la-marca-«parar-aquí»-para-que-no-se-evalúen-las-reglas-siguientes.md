---
id: T-299
title: >-
  Añadir a cada regla del motor la marca «parar aquí» para que no se evalúen las
  reglas siguientes
status: Done
assignee: []
created_date: '2026-10-20 09:43'
updated_date: '2026-10-20 16:31'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:automation'
milestone: m-17
dependencies:
  - T-298
references:
  - T-277
priority: medium
type: feature
ordinal: 170001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el motor evalúa todas las reglas que se cumplen y no se para nunca. Si una regla manda la factura a revisión, las reglas siguientes (por ejemplo, el envío de correos) actúan igual, salvo que cada una repita una condición sobre STATE. Esa condición repartida es fácil de olvidar y el fallo es silencioso.
Evidencia: BR-AUTOMATION-RULES-ENGINE-001 (evaluación acumulativa); backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts. Decidido con el propietario el 2026-10-20 (exploración de T-277): marca por regla como la acción «Stop processing more rules» de Outlook. DecisionRules solo ofrece First Match por tabla, que cortaría también los correos de una factura válida.
Hecho cuando: una regla puede declarar «parar aquí»; si se cumple y sus acciones se ejecutan, el motor no evalúa ninguna regla posterior en esa evaluación, y el panel lo muestra.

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
- [x] #1 Una regla declara la marca «parar aquí» (por defecto desactivada), guardada en su definición, con tests
- [x] #2 Si una regla con la marca se cumple, el motor ejecuta sus acciones y no evalúa ninguna regla de prioridad posterior en esa evaluación; el resultado registra que la evaluación se paró y en qué regla, con tests
- [x] #3 Una regla con la marca que no se cumple no detiene nada, con tests
- [x] #4 El editor de la tabla de decisión permite activar la marca en cada regla y muestra qué reglas cortan la evaluación
- [x] #5 Las reglas existentes dan el mismo resultado que antes, con tests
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
Evidencia de los criterios (cambio OpenSpec add-rules-engine-stop-processing-flag; conformidad + seguridad sin hallazgos + judgment-day APPROVED):
- #1 isStopsEvaluation en fila y regla (YAML, migración DEFAULT false NOT NULL), obligatorio en el input de guardado; write-plan.spec, persisted-state.spec, handler.spec, e2e «generates a rule that carries the flag of its row».
- #2 corte tras la primera regla con marca que se cumple, aunque falle una acción o no tenga acciones; stoppedAtRuleId en el resultado: run.function.spec, evaluator.adapter.spec, e2e «ends the evaluation at a matching flagged rule, across definitions» y el caso de la marca guardada entre dos evaluaciones.
- #3 una regla con marca que no se cumple (o con condición en error, o inactiva) no detiene nada: run.function.spec, adapter.spec, e2e «runs the next definition when the flagged rule does not match».
- #4 interruptor por fila en el editor (deshabilitado sin permiso de filas) e insignia «Para aquí» en la vista compacta; editor.spec, table.spec, derive.spec, detail.page.spec.
- #5 caso de compatibilidad con resultado completo en run.function.spec y los casos e2e previos en verde.
Pruebas: back automation+bridges+BPP 2376/2376, front automation 248/248 (+página 17/17), e2e rules-engine-capability 126/126.

## Registro de ejecución

- **Modo:** supervisada — tier:complex con SDD interactivo y decisiones de diseño abiertas (disparo del corte con acción fallida, nombre del campo)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #495
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 15:44
---
PR #495 abierta contra main (https://github.com/avvale/aurora-catalyst/pull/495). Cambio OpenSpec archivado en openspec/changes/archive/2026-10-20-add-rules-engine-stop-processing-flag; reglas promovidas (BR-AUTOMATION-RULES-ENGINE-001 derogada; 027 y 028 nuevas).
---

created: 2026-10-20 16:31
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
