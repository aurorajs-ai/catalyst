---
id: T-86
title: Hacer inmutable el registro de la ejecución de facturación
status: In Progress
assignee: []
created_date: '2026-09-14 13:58'
updated_date: '2026-09-15 20:52'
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
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el formulario de edición de una ejecución de facturación deja cambiar a mano campos que escribe el motor: `period`, `billingCycleId`, `state`, `launchedByAccountId`, `failureReason`, `startedAt`, `finishedAt` y `cancelledAt`. Editar `state` contradice la máquina de estados y tocar `period` o `billingCycleId` rompe BR-BILLER-009, que garantiza una sola ejecución vigente por periodo y ciclo.

Evidencia: medido el 2026-09-14 y actualizado el 2026-09-15 tras T-87. `cliter/biller/billing-run.aurora.yaml` solo marca `readOnly: true` seis campos: `reservedPeriod` (línea 48), los cuatro contadores y `parameters` (líneas 84-107); `excludedOperations` (línea 157) quita únicamente count, getRaw, max, min, sum y upsert, así que la API expone crear, editar y borrar ejecuciones.

Hecho cuando: un operador no puede alterar por API ni por pantalla ningún campo que escribe el motor, y el propio motor sigue escribiéndolos.

Test command: pnpm --filter aurora-back test

Files to touch:
- cliter/biller/billing-run.aurora.yaml
- backend/src/@app/biller/billing-run/
- backend/src/@api/biller/billing-run/
- frontend/src/app/domains/admin/apps/biller/billing-run/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Ningún campo escrito por el motor acepta escritura de cliente, ni en create ni en update
- [ ] #2 El motor sigue escribiendo estado, contadores y marcas de tiempo: el lanzamiento, el cierre y el reintento funcionan igual
- [ ] #3 La pantalla de la ejecución deja de ofrecer edición de esos campos
- [ ] #4 Queda escrito qué operaciones de escritura expone el módulo y por qué
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Marcar readOnly true en cliter/biller/billing-run.aurora.yaml para period, billingCycleId, state, launchedByAccountId, failureReason, startedAt, finishedAt y cancelledAt, explicando en cada description quien escribe el campo. Regenerar back y front del modulo biller/billing-run con force y reconciliar cada origin uno a uno, revisando que los DTOs create y update pierdan los 8 campos y que el formulario pierda sus controles editables. Extender biller-billing-run.payload-types.ts si el regen no anade los 8 campos como miembros opcionales del Payload interno, igual que ya hace con reservedPeriod y parameters, para que el motor los siga escribiendo via los Service internos, sin pasar por el Handler decorado. Anadir tests que prueben el rechazo al enviar cualquiera de los 8 campos en create o update, siguiendo TDD, y confirmar que los tests existentes del motor launch, cancel, rollup y workers siguen en verde. Documentar en cliter/biller/CONTEXT.md, como nueva decision D18, que operaciones de escritura quedan expuestas en el modulo y por que.
<!-- SECTION:PLAN:END -->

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
<!-- COMMENTS:END -->
