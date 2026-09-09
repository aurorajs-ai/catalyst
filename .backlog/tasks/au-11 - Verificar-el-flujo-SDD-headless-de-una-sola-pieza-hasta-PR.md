---
id: AU-11
title: Verificar el flujo SDD headless de una sola pieza hasta PR
status: To Do
assignee: []
created_date: '2026-09-08 10:52'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - AU-1
priority: medium
type: chore
ordinal: 16000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Evidencia que falta para el AC #2 de AU-1: una tarea path:sdd, lane:frontier, de una sola pieza (sin descomposicion), que recorra en headless propose, apply, verify y judgment-day y termine en una PR abierta por el cierre. Lo observado hasta hoy: AU-6 (Complex) hizo explore y propose y se descompuso; sus hijas fueron path:direct; AU-3 salto el flujo SDD antes de que el anexo del worker lo hiciera vinculante.

Procedimiento: elegir o crear una tarea Medium acotada a un modulo de la aplicacion (fuera de scripts/backlog, packages/cli y package.json), etiquetarla tier:medium,lane:frontier,path:sdd con Test command y Files to touch, encolarla, y observar en .backlog/.dispatch/<id>/intento-1/stream.jsonl: creacion del change OpenSpec, apply, conformidad con el spec, judgment-day y PR. Registrar la evidencia en las notas de esta tarea y, con ella, marcar el AC #2 de AU-1 o recomponerlo (opcion B: reescribir el AC #2 con lo verificado y pasar AU-1 a Done).

Test command: pnpm test:backlog

Files to touch:
- .backlog/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe un run headless de una tarea path:sdd de una sola pieza con change OpenSpec creado, apply, verify y judgment-day en su stream.jsonl, terminado en PR
- [ ] #2 El AC #2 de AU-1 queda marcado con esa evidencia o recompuesto por decision de la persona, y AU-1 pasa a Done
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
