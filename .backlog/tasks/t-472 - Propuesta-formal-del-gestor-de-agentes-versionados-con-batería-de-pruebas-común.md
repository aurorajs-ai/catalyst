---
id: T-472
title: >-
  Propuesta formal del gestor de agentes versionados con batería de pruebas
  común
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-03T18:08:37Z'
updated_date: '2026-12-22T22:40:09Z'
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
- [x] #1 La exploración con /openspec-explore fija el alcance de la primera entrega con los tres consumidores reales (paso 1, paso 2 y asistente) y lista lo que se aplaza
- [x] #2 La propuesta define qué incluye una versión de agente: prompt de sistema, modelo, effort, max_tokens y esquema de salida; el mensaje de usuario queda en el código del consumidor
- [x] #3 La propuesta define versión mayor (cambia el esquema de salida, el contrato con el código, y va con deploy) y versión menor (cambia prompt o modelo y se publica sin deploy)
- [x] #4 La propuesta define el ciclo de vida: borrador, batería, promoción a activa con permiso propio y auditoría de quién y cuándo; latest apunta a la versión activa dentro de la versión mayor que espera el código, y un consumidor puede fijar una versión concreta
- [x] #5 La propuesta define el borrado: solo se borra una versión que ningún registro usa (FK con RESTRICT), porque cada ejecución guarda su versión
- [x] #6 La propuesta define un único JSON Schema por versión mayor, usado por la API para generar, por ajv para validar en la frontera de confianza (HR-ACL-001) y para generar los tipos TypeScript; el límite «grammar too large» de Anthropic queda medido con el esquema real
- [x] #7 La propuesta define una batería común que compara la candidata con la versión activa campo a campo con umbral, y decide cómo integra la de assistant-contract y la de ocr-eval
- [x] #8 La propuesta define el ciclo de correcciones humanas: registro de cada ejecución (versión, referencia a la entrada, propuesta), valor definitivo y comparador por campo declarados por el consumidor, y cola de revisión antes de que un caso entre en la batería
- [x] #9 La propuesta decide si la primera entrega incluye el agente como tipo de acción del motor de reglas (entrada: campos del catálogo; salida: acciones del catálogo) y qué falta para usar campos personalizados como condición
- [x] #10 Cada artefacto arquitectónico nuevo pasa los cinco pasos del Architectural Artifact Gate y tiene el consentimiento explícito del propietario antes de /openspec-propose
- [x] #11 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #12 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #13 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
## Evidencia de los criterios (2026-12-22)

- **#1** `openspec/changes/add-agent-manager/proposal.md`: los tres consumidores reales en «First consumers migrated» y la lista «Deferred».
- **#2** Definido en `specs/tools-agent-versions` («A minor version holds all the content of the agent»). Dos cambios decididos por el propietario: la plantilla del mensaje va en la versión, y no en el código; y el esquema de salida va en la versión mayor, y la menor solo cambia sus descripciones.
- **#3** Forma de los datos = versión mayor con deploy; contenido = versión menor sin deploy (`specs/agent-definition-file`, `specs/tools-agent-versions`).
- **#4** `specs/tools-agent-versions` (permiso, registro, motivo, vuelta atrás) y `specs/tools-agent-execution` (versión activa y versión fijada).
- **#5** Solo se borra un borrador que nunca estuvo activo; FK `RESTRICT` desde `agent-run` (design D1).
- **#6** Un JSON Schema por versión mayor para el proveedor, ajv y los tipos (design D2 y D7). Límite: tamaños medidos sin descripciones el 2026-12-22 (paso 1, 2567; perfil del paso 2, 753; revisión, 3175 caracteres). La API aceptó 3175 (T-449) y rechazó 3626 (T-420). No se hizo una llamada nueva. Según la documentación de Anthropic, cambiar una descripción no cambia la gramática.
- **#7** `specs/tools-agent-battery`. `assistant-contract` sigue en el repositorio y aporta casos; `ocr-eval` sigue fuera, porque contiene datos reales.
- **#8** Valores finales, comparadores por campo y clasificación por una persona (`specs/tools-agent-battery`, design D10).
- **#9** Fuera de la primera entrega: necesita un diseño en dos fases. Los campos personalizados como condición quedan aplazados con él.
- **#10** Consentimiento explícito del propietario a los siete artefactos el 2026-12-22, antes de escribir la propuesta. Propuesta aprobada el mismo día.
- **#11** Sin cambios: el diff solo añade ficheros de OpenSpec. `processes:validate` y `br:validate` sin errores; `br:check`: 0 reglas afectadas. La propuesta declara los procesos y las reglas que cambiará la implementación.
- **#12** Sin cambios: no hay comportamiento nuevo que documentar. La página se escribirá tras archivar el change (`tasks.md`, «Workflow follow-up»).
- **#13** Sin cambios: ninguna pantalla cambia. Los capítulos nuevos son la tarea 9.6 del change y los que citan el tope global, la 8.9.
- **DoD #1** El diff no contiene código, así que no hay pruebas que ejecutar; `openspec validate add-agent-manager --strict` es válido.
- **DoD #2** Prettier correcto en los 12 ficheros Markdown; no hay barrels en el diff.

## Registro de ejecución

- **Modo:** supervisada — spike Complex con decisiones de diseño del propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #11
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-22T22:40:09Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
