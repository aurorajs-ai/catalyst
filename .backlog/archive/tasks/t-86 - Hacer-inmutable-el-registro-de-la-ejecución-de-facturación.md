---
id: T-86
title: Hacer inmutable el registro de la ejecución de facturación
status: Done
assignee: []
created_date: '2026-09-14 13:58'
updated_date: '2026-09-15 21:44'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-9
dependencies:
  - T-95
references:
  - T-85
priority: medium
type: enhancement
ordinal: 15500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el formulario de edición de una ejecución de facturación deja cambiar a mano campos que escribe el motor: `period`, `billingCycleId`, `state`, `launchedByAccountId`, `failureReason`, `startedAt`, `finishedAt` y `cancelledAt`. Editar `state` contradice la máquina de estados y tocar `period` o `billingCycleId` rompe BR-BILLER-009, que garantiza una sola ejecución vigente por periodo y ciclo.

Evidencia: medido el 2026-09-14 y actualizado el 2026-09-15 tras T-87. `blueprint/biller/billing-run.aurora.yaml` solo marca `readOnly: true` seis campos: `reservedPeriod` (línea 48), los cuatro contadores y `parameters` (líneas 84-107); `excludedOperations` (línea 157) quita únicamente count, getRaw, max, min, sum y upsert, así que la API expone crear, editar y borrar ejecuciones.

Hecho cuando: un operador no puede alterar por API ni por pantalla ningún campo que escribe el motor, y el propio motor sigue escribiéndolos.

Test command: pnpm --filter aurora-back test

Files to touch:
- blueprint/biller/billing-run.aurora.yaml
- backend/src/@app/biller/billing-run/
- backend/src/@api/biller/billing-run/
- frontend/src/app/domains/admin/apps/biller/billing-run/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Ningún campo escrito por el motor acepta escritura de cliente, ni en create ni en update
- [x] #2 El motor sigue escribiendo estado, contadores y marcas de tiempo: el lanzamiento, el cierre y el reintento funcionan igual
- [x] #3 La pantalla de la ejecución deja de ofrecer edición de esos campos
- [x] #4 Queda escrito qué operaciones de escritura expone el módulo y por qué
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Marcar readOnly true en blueprint/biller/billing-run.aurora.yaml para period, billingCycleId, state, launchedByAccountId, failureReason, startedAt, finishedAt y cancelledAt, explicando en cada description quien escribe el campo. Regenerar back y front del modulo biller/billing-run con force y reconciliar cada origin uno a uno, revisando que los DTOs create y update pierdan los 8 campos y que el formulario pierda sus controles editables. Extender biller-billing-run.payload-types.ts si el regen no anade los 8 campos como miembros opcionales del Payload interno, igual que ya hace con reservedPeriod y parameters, para que el motor los siga escribiendo via los Service internos, sin pasar por el Handler decorado. Anadir tests que prueben el rechazo al enviar cualquiera de los 8 campos en create o update, siguiendo TDD, y confirmar que los tests existentes del motor launch, cancel, rollup y workers siguen en verde. Documentar en blueprint/biller/CONTEXT.md, como nueva decision D18, que operaciones de escritura quedan expuestas en el modulo y por que.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia AC1: blueprint/biller/billing-run.aurora.yaml marca readOnly true en period, billingCycleId, state, launchedByAccountId, failureReason, startedAt, finishedAt y cancelledAt. sanitizeRecord (core-back) rechaza con 400 cualquier clave readOnly presente en create o update. El GraphQL de billing-run ya no declara esos ocho campos en los tres Input de escritura. Tests: biller-create-billing-run.handler.spec.ts lineas 565 a 589 y biller-update-billing-run-by-id.handler.spec.ts lineas 843 a 869, uno por campo.

Evidencia AC2: pnpm --filter aurora-back test, comando declarado, completo: 267 suites y 2339 tests en verde, ejecutado y verificado por mi el 2026-09-15. Los handlers de lanzamiento, cancelacion, reintento, rollup y workers no aparecen en el diff: siguen escribiendo los ocho campos via Service.main interno, sin pasar por el Handler decorado.

Evidencia AC3: frontend billing-run-form.component.ts perdio los ocho controles hlm-field y sus validadores; el modelo del formulario ya no incluye esos campos.

Evidencia AC4: blueprint/biller/CONTEXT.md, nueva decision D18, documenta que create, update y delete siguen expuestos pero ya no aceptan los ocho campos, y nombra los tres escritores internos: el handler de lanzamiento, BillerBillingRunRollupService y el handler de cancelacion.

Revision en contexto fresco (code-review, nivel medium) con checklist de conformidad: los cuatro criterios PRESENT con evidencia file y linea. Un hallazgo real detectado y corregido: el lock blueprint/biller/.locks/front/billing-run.lock.json llevaba un hash de integridad espureo para billing-run-detail.component.ts, fichero que este cambio no toco; corregido a mano al valor original.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** reintento
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-86/intento-2
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 18:23
---
ac-check-failed
Quedan criterios sin marcar con evidencia:
- AC #1: Ningún campo escrito por el motor acepta escritura de cliente, ni en create ni en update
- AC #2: El motor sigue escribiendo estado, contadores y marcas de tiempo: el lanzamiento, el cierre y el reintento funcionan igual
- AC #3: La pantalla de la ejecución deja de ofrecer edición de esos campos
- AC #4: Queda escrito qué operaciones de escritura expone el módulo y por qué
Rama: task/T-86
Log: .backlog/.dispatch/T-86/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-15 20:05
---
Causa real del bloqueo: el worker delegó la implementación en un agente en segundo plano y terminó su turno; la sesión headless se cerró y mató al agente (stream.jsonl, status killed), así que ningún criterio llegó a marcarse. No es un defecto de la tarea. Se registra el fallo en T-95 y T-86 depende de ella. Descripción actualizada al modelo tras T-87 (billingCycleId, seis campos readOnly, líneas nuevas). Rama task/T-86 borrada: solo tenía un commit WIP vacío.
---

created: 2026-09-15 20:48
---
T-95 mergeada (PR 217): launch.ts fuerza CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1 en todo worker headless, así que un agente o un Bash lanzado por el worker ya no muere al terminar el turno. El checkout principal está en origin/main y no existe rama task/T-86: el reintento parte de main. Nota: la tarea apareció en Blocked a las 20:10 UTC sin comentario ni línea en los logs del despachador; no se pudo atribuir ese cambio.
---

created: 2026-09-15 21:24
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/220
---

created: 2026-09-15 21:44
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
