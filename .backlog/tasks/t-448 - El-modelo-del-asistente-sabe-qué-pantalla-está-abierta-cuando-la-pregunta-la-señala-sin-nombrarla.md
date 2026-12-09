---
id: T-448
title: >-
  El modelo del asistente sabe qué pantalla está abierta cuando la pregunta la
  señala sin nombrarla
status: Done
assignee: []
created_date: '2026-11-24T12:32:00Z'
updated_date: '2026-11-24T15:56:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies:
  - T-447
references:
  - T-447
priority: low
type: bug
ordinal: 322001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: con 10 secciones (el límite de producción), el modelo recibe secciones de la pantalla abierta mezcladas con otras y nada le dice cuál está abierta. Ante «¿Qué se hace aquí?» o «¿Cómo creo uno?» declara NOT_FOUND o cita las secciones generales de formularios. ToolsAssistantModelInput solo trae screen cuando la pantalla publica contexto, y la batería envía screen: null.

Evidencia: dos ejecuciones reales del 2026-11-24 en T-447 (results/assistant-contract-2026-11-24T12-22-54.779Z.json y 12-27-21.440Z.json, git-ignored). Recuperación 100 %; here-what-country (NOT_FOUND) y here-create-role (PARTIAL, cita general.03-formularios.*) fallan en las dos con 10 candidatos y pasan con 5. Validación 15/17.

Hecho cuando: el modelo sabe qué pantalla está abierta en toda pregunta con ruta, y here-what-country y here-create-role pasan en dos ejecuciones reales con 10 candidatos.

Test command: pnpm --filter aurora-back test src/@app/tools/assistant-usage/

Files to touch:
- backend/src/@app/tools/assistant-usage/
- backend/src/@api/tools/assistant-usage/
- frontend/src/app/domains/admin/apps/tools/assistant/
- backend/test/assistant-contract/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El modelo recibe qué pantalla está abierta en toda pregunta enviada con ruta, aunque la pantalla no publique contexto, con un test que falla sin el cambio
- [x] #2 Sin ruta, la entrada del modelo no cambia
- [x] #3 Dos ejecuciones reales de la batería con 10 candidatos pasan here-what-country y here-create-role, y la validación no baja de 15/17
- [x] #4 El README de la batería quita la nota de los fallos de generación de los here-*
- [x] #5 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
- **Fuente:** PR #779
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-24T15:34:00Z

---

Evidencia de los criterios (rama task/T-448):
#1 handler.spec «the open screen» (openScreen con screen null, ruta /billing/invoice/edit/9 → /billing/invoice); voz: tools-assistant-voice.service.spec pasa route a prepare; frontend: tools-assistant.service.spec envía route sin screen (falla sin el cambio, medido).
#2 el snapshot en línea del canal de texto de build-model-messages.spec queda igual con openScreen null; sin ruta no hay línea Open screen.
#3 dos ejecuciones reales con 10 candidatos, 2026-11-24 15:27 y 15:31 UTC: here-what-country y here-create-role pasan en las dos; validación 16/17 y 17/17; recuperación 100 %.
#4 backend/test/assistant-contract/README.md: la nota de los here-* describe ahora la línea Open screen (commit 5621c4ccd).
#5 procesos de tools: sin cambios (/processes:check, catálogo válido); reglas de tools: sin cambios (/business-rules:check, ningún enunciado de BR-TOOLS-ASSISTANT-USAGE-001..012 cambia).
#6 manual de tools: sin cambios (docs/manual/es/04-asistente.md ya promete «¿Qué puedo hacer en esta pantalla?»).
DoD: tests acotados de tools, manual y arnés en verde (1274 backend, 71 frontend); Prettier y hr:lint-barrels limpios en el diff. Revisión: judgment-day (un juez + re-juicio, aprobado), /code-review medium, /security-review sin vulnerabilidades.

---

created: 2026-11-24T15:37:00Z

---

PR #779 abierta a main.

---

created: 2026-11-24T15:56:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
