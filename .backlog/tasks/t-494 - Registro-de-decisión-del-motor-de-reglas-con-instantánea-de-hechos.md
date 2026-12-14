---
id: T-494
title: Registro de decisión del motor de reglas con instantánea de hechos
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-14T08:35:52Z'
updated_date: '2026-12-14T11:51:36Z'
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
ordinal: 367001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el motor no guarda el resultado de una evaluación, así que cada BC consumidor construye su propio registro. BPP lo hizo con la traza RULE_ACTION: una fila por acción ejecutada, sin los hechos de entrada, sin las reglas no cumplidas y sin referencia a la tabla usada. No se puede explicar con hechos por qué se cumplió o no una regla.
Evidencia: automation-rules-engine-evaluation-result.dto.ts («The engine persists none of it»); traza RULE_ACTION en blueprint/business-partner-portal/purchase-invoice-trace.module.yaml, escrita por business-partner-portal-purchase-invoice-trace-rules-engine-recorder.service.ts y leída por la línea de tiempo de la factura y por el reenvío de PDF. doc-19 §2 y §4.
Hecho cuando: el motor guarda cada decisión con su instantánea de hechos y la referencia a la tabla, y BPP lee ese registro en lugar de su traza RULE_ACTION.

Pieza P2 de la tarea de contexto T-492. Sin solape con la auditoría de m-35 (T-459 guarda qué cambió; P2 guarda por qué decidió el motor); el correlation-id de T-458 puede unir ambos registros más adelante, no es una dependencia.

Test command: pnpm --filter aurora-back test src/@app/automation/ src/@bridges/automation/ src/@app/business-partner-portal/purchase-invoice-trace/ src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- blueprint/automation/
- backend/src/@app/automation/
- backend/src/@api/automation/
- backend/src/@bridges/automation/rules-engine/
- blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
- blueprint/business-partner-portal/business-rules/
- backend/src/@app/business-partner-portal/purchase-invoice-trace/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-pdf-forwarder.service.ts
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts
- backend/src/@api/business-partner-portal/purchase-invoice-trace/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-trace/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-timeline.view.ts
- openspec/changes/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada evaluación guarda los hechos de entrada, el resultado de cada condición (también de las reglas no cumplidas), las acciones con su estado y una referencia al contenido de la tabla usada
- [x] #2 El registro es del motor (automation), no de un BC consumidor, y se consulta por entidad e item
- [x] #3 La traza RULE_ACTION de BPP queda sustituida por el registro del motor: la línea de tiempo de la factura y el reenvío de PDF leen del registro nuevo, y el recorder de BPP desaparece
- [x] #4 Si hace falta un módulo nuevo en automation, pasa la Architectural Artifact Gate con consentimiento explícito del humano
- [x] #5 Procesos y reglas de negocio de `automation` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Manual de `automation` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #8 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #9 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #10 T-492: criterio P2 marcado con esta tarea, y doc-19 §2 y §4 actualizados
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
Cambio OpenSpec add-rules-engine-decision-record (rama task/T-494), 34/34 tareas.
- #1-#3: módulo automation/rules-engine-decision (una fila por evaluate: facts, rules, contentHash por posición de evaluación), escrito por el adaptador del evaluador en la misma transacción; BPP lee `decisions` por itemId en la línea de tiempo (dos niveles); recorder eliminado; filas RULE_ACTION borradas en la migración 20261214093442. El reenvío de PDF no leía RULE_ACTION (solo comentarios). Evidencia: tests de alcance 80 ficheros / 1274 tests; e2e fixture + traza 141 en verde (en serie); conformidad 6.7 sin huecos; security-review sin hallazgos; judgment-day APPROVED (1 hallazgo verificado y corregido: prioridad absoluta en el hash).
- #4: Architectural Artifact Gate con consentimiento explícito del dueño (2026-12-14) para rules-engine-decision.
- #5: automation — procesos sin cambios; reglas: deroga BR-AUTOMATION-RULES-ENGINE-008 + regla nueva del registro (pendiente /business-rules:promote).
- #6: business-partner-portal — procesos sin cambios en el diff (review-supplier-invoice cambia la cita -089 tras promote); reglas: deroga BR-BPP-PURCHASE-INVOICE-HEADER-022, -088 y -089 (pendiente promote).
- #7: manual de automation sin cambios (el registro no tiene pantalla).
- #8: manual de business-partner-portal actualizado: purchase-invoice-header (en, es).
- Arreglo colateral: el e2e de la traza pedía `name` del estado (campo `nameI18n` desde 1d1a03bf6); ya fallaba en main.

Archivo y promoción (2026-12-14), en la misma rama antes de la PR: cambio archivado en openspec/changes/archive/2026-12-14-add-rules-engine-decision-record; specs principales sincronizadas (rules-engine, rules-engine-consumer, bpp purchase-invoice-lifecycle y -review).
- #5 automation: actualizados BR-AUTOMATION-RULES-ENGINE-034 (sustituye a -008, derogada) y BR-AUTOMATION-RULES-ENGINE-035 (nueva: el motor registra cada decisión); procesos sin cambios.
- #6 business-partner-portal: actualizados BR-BPP-PURCHASE-INVOICE-HEADER-090, -091, -092 (sustituyen a -022, -088, -089, derogadas); proceso business-partner-portal.review-supplier-invoice: cita -089 → -092.
- Validadores: br:validate 0 errores / 0 avisos, processes:validate, manual:compile, test:packager 547/0, test:hooks 223/0, backend 80 ficheros / 1275 tests, tsc 0 errores.

PR #854 abierta a main (commit 45a6554fd). Pendiente tras la fusión: #9 (catalyst-docs-from-spec, el cambio toca .claude/) y #10 (T-492 criterio P2, doc-19 §2 y §4).

PR #854 fusionada (2026-12-14, 385dd5094). #10: T-492 criterio P2 marcado con T-494; doc-19 §2 (registro de decisión en Evaluación, fuera de «Lo que no hay») y §4 (P2 Hecha) actualizados.

#9: documentación técnica actualizada — PR de docs aurorajs-ai/docs#42 (concepts/backend/rules-engine y guides/backend/register-an-entity-with-the-rules-engine, en y es; pnpm build 226 páginas, check:links sin enlaces rotos).

## Registro de ejecución

- **Modo:** supervisada — tier:complex con artefacto arquitectónico nuevo (módulo rules-engine-decision) que exigía consentimiento humano
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #854
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-14T11:50:23Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
