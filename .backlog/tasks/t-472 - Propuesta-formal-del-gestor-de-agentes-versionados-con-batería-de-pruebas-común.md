---
id: T-472
title: >-
  Propuesta formal del gestor de agentes versionados con batería de pruebas
  común
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-03T18:08:37Z'
updated_date: '2026-12-21T21:17:47Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-37
dependencies: []
references:
  - >-
    backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
  - >-
    backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts
  - >-
    backend/src/@app/tools/anthropic/shared/functions/tools-anthropic-build-assistant-request.function.ts
  - backend/test/assistant-contract/
  - blueprint/automation/CONTEXT.md
priority: medium
type: spike
ordinal: 345001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: tres agentes de IA (paso 1 y paso 2 de la extracción de facturas del portal, y el asistente de tools) tienen el prompt y el esquema de salida en el código, y el modelo en key-value. Cambiar un prompt exige un deploy, no hay rollback por agente y cada agente valida su respuesta con type guards escritos a mano, separados del JSON Schema que envía a la API.

Evidencia: dos baterías de pruebas separadas y sin base común: la del asistente en backend/test/assistant-contract/ (T-356) y la de facturas en ~/Desktop/ocr-eval, fuera del repo y sin copia de seguridad. Historial medido (2026-12-03): de 20 subidas de versión de prompt (step-one-v13, step-two-v8), solo 4 cambiaron únicamente el prompt; 16 cambiaron también el esquema, el mapper o las comprobaciones del código.

Hecho cuando: existe una propuesta formal de OpenSpec, explorada y aprobada por el propietario, que fija las bases del gestor de agentes y el alcance de su primera entrega.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La exploración con /openspec-explore fija el alcance de la primera entrega con los tres consumidores reales (paso 1, paso 2 y asistente) y lista lo que se aplaza
- [ ] #2 La propuesta define qué incluye una versión de agente: prompt de sistema, modelo, effort, max_tokens y esquema de salida; el mensaje de usuario queda en el código del consumidor
- [ ] #3 La propuesta define versión mayor (cambia el esquema de salida, el contrato con el código, y va con deploy) y versión menor (cambia prompt o modelo y se publica sin deploy)
- [ ] #4 La propuesta define el ciclo de vida: borrador, batería, promoción a activa con permiso propio y auditoría de quién y cuándo; latest apunta a la versión activa dentro de la versión mayor que espera el código, y un consumidor puede fijar una versión concreta
- [ ] #5 La propuesta define el borrado: solo se borra una versión que ningún registro usa (FK con RESTRICT), porque cada ejecución guarda su versión
- [ ] #6 La propuesta define un único JSON Schema por versión mayor, usado por la API para generar, por ajv para validar en la frontera de confianza (HR-ACL-001) y para generar los tipos TypeScript; el límite «grammar too large» de Anthropic queda medido con el esquema real
- [ ] #7 La propuesta define una batería común que compara la candidata con la versión activa campo a campo con umbral, y decide cómo integra la de assistant-contract y la de ocr-eval
- [ ] #8 La propuesta define el ciclo de correcciones humanas: registro de cada ejecución (versión, referencia a la entrada, propuesta), valor definitivo y comparador por campo declarados por el consumidor, y cola de revisión antes de que un caso entre en la batería
- [ ] #9 La propuesta decide si la primera entrega incluye el agente como tipo de acción del motor de reglas (entrada: campos del catálogo; salida: acciones del catálogo) y qué falta para usar campos personalizados como condición
- [ ] #10 Cada artefacto arquitectónico nuevo pasa los cinco pasos del Architectural Artifact Gate y tiene el consentimiento explícito del propietario antes de /openspec-propose
- [ ] #11 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #12 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #13 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
