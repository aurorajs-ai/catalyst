---
id: T-493
title: Separar la evaluación de los efectos en el motor de reglas
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-13T17:47:55Z'
updated_date: '2026-12-13T22:01:27Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:automation
  - bc:business-partner-portal
milestone: m-38
dependencies: []
documentation:
  - >-
    .backlog/docs/doc-19 -
    Motor-de-reglas-estado-actual-objetivo-y-piezas-de-evolución.md
priority: medium
type: enhancement
ordinal: 366001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el motor ejecuta las acciones de cada regla antes de evaluar la siguiente (BR-AUTOMATION-RULES-ENGINE-002), así que una regla ve los efectos de las anteriores. Es la única decisión del motor que se encarece con cada tabla y cada tipo de acción nuevos, y bloquea decisión pura, simulador, conflictos y agentes.
Evidencia: doc-19 §2, §4 y §5. Medición 2026-12-13 (local y acme development, dev): 0 dependencias reales del encadenamiento. El código ya empieza a depender de él: APPROVE de BPP comprueba el estado guardado para fallar tras un HOLD o un REVIEW de la misma evaluación.
Hecho cuando: dentro de un paso ninguna regla ve los efectos de otra, y los efectos se aplican entre pasos, sin cambiar el resultado de ninguna tabla real.

Pieza P1 de la tarea de contexto T-492.

Test command: pnpm --filter aurora-back test src/@app/automation/ src/@bridges/automation/ src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts
- backend/src/@bridges/automation/rules-engine/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts
- blueprint/automation/business-rules/
- blueprint/business-partner-portal/business-rules/
- openspec/changes/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Dentro de un paso, ninguna condición ve los efectos de una acción del mismo paso; los efectos se aplican al terminar el paso, en orden de prioridad y cada acción en su savepoint
- [x] #2 isStopsEvaluation conserva su significado: corta la recolección en la primera regla cumplida que lleva la marca
- [x] #3 La protección de APPROVE frente a un HOLD o un REVIEW de la misma evaluación (BPP) tiene un comportamiento definido y probado que no depende del estado guardado por una regla anterior
- [x] #4 El puerto del evaluador (@bridges/automation/rules-engine) no cambia para los BC consumidores, o el cambio está justificado en design.md
- [x] #5 BR-AUTOMATION-RULES-ENGINE-002 (y BR-003 si le afecta) derogada o extendida con /business-rules:promote; citas @rule actualizadas en el código tocado
- [x] #6 La consulta del anexo de doc-19 se ejecuta de nuevo antes de fusionar, en local y en acme development, y confirma 0 dependencias reales
- [x] #7 Procesos y reglas de negocio de `automation` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #9 Manual de `automation` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #10 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #11 T-492: criterio P1 marcado con esta tarea, y doc-19 §2 y §4 actualizados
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
AC #6 (2026-12-13): consulta del anexo de doc-19 ejecutada de nuevo en solo lectura. Local: 0 filas. acme development (dev, acme_business_partner_portal_dev): 9 posibles, 0 reales. 6 ACTION (APPROVE tras HOLD/REVIEW): todas las anteriores llevan isStopsEvaluation. 3 CONDITION (identificación, SUPPLIER_TIN): regla 10 escribe ESA70000096 (solo en la lista de la 10), regla 20 escribe ESA70000054 (en ninguna lista); la 30 contiene el CIF de su propio proveedor (ESB70000104), referencia a sí misma. Envíos: ninguna regla activa con FORWARD_PDF en local ni en acme development.

Evidencias (2026-12-13, rama task/T-493, commits c3a2ee107, 4916e977c, 67f79f858):
- AC #1/#2: automation-rules-engine-run.function.ts COLLECT/APPLY; tests del run (spec :201, :467, :780) y e2e fixture 126/126.
- AC #3: APPROVE excludes [HOLD, REVIEW] en la registración BPP; tests de exclusión en registration.spec y rules-evaluation.service.spec ('an excluded action').
- AC #4: puerto ampliado de forma compatible (excludes opcional, estado excluded, ACTION_EXCLUDED); justificado en design.md.
- AC #5: promote: derogadas BR-AUTOMATION-RULES-ENGINE-002 y -003 (sucesora -032), BR-BPP-PURCHASE-INVOICE-HEADER-049 (sucesora -088) y -054 (sucesora -089); nueva BR-AUTOMATION-RULES-ENGINE-033; 027 extendida. Citas @rule actualizadas. br:validate 0 errores, 0 avisos.
- AC #7 automation: procesos sin cambios; reglas actualizados 002, 003 → 032, 027, 033.
- AC #8 business-partner-portal: procesos actualizados business-partner-portal.review-supplier-invoice (054 → 089); reglas actualizados 049 → 088, 054 → 089.
- AC #9 automation: manual actualizado rules-engine-definition (es, en).
- AC #10 business-partner-portal: manual actualizado purchase-invoice-header (es, en).
- Tests: backend acotado 208 ficheros, 3386 tests; frontend timeline 23/23; test:hooks 223/223; processes:validate y manual:compile ok; Prettier y barrels ok.
- judgment-day: APPROVED (ronda 2).
- AC #11 queda para después de la fusión.

PR #852 abierta a main: https://github.com/aurorajs-ai/catalyst/pull/852

AC #11: T-492 criterio P1 marcado; doc-19 §2 (evaluación en dos fases, exclusión declarada) y §4 (P1 hecha) actualizados.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #852

Documentación técnica (catalyst-docs-from-spec, modo A): PR aurorajs-ai/docs#41 — concepts/backend/rules-engine.md y guides/backend/register-an-entity-with-the-rules-engine.md (en, es).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-13T21:50:09Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
