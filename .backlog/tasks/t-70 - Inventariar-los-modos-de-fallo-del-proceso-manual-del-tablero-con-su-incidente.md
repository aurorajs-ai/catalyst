---
id: T-70
title: Inventariar los modos de fallo del proceso manual del tablero con su incidente
status: In Progress
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 12:00'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies: []
documentation:
  - .backlog/docs/doc-6 - PRD-—-Agente-supervisor-aurora-supervisor.md
priority: medium
type: spike
ordinal: 500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el supervisor heredará los modos de fallo del proceso manual actual (tableros que caducan, ramas fantasma que revierten un Done, Blocked reencoladas sin comprobar) si nadie los inventaría antes con su incidente.

Evidencia: PRD doc-6 §7 y §8 (riesgo 2). Incidentes en `.backlog/.dispatch/*/intento-N` y en los comentarios de las tareas que pasaron por Blocked.

Hecho cuando: el §7 del PRD lista cada modo de fallo con su incidente, su clasificación y su cobertura.

Modo: supervisada, y no es opcional. El entregable se escribe en `.backlog/docs/`, prefijo de la lista dura `SLOT_EXECUTED_PATHS` (scripts/backlog/guards.ts:146): declararlo en `Files to touch:` bloquea la tarea en la cola (guarda 1c, `slot-executed-path`), y el cierre lo rechaza en ambos carriles. Por eso esta tarea no lleva esa línea: no es despachable.

Test command: pnpm test:backlog
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada modo de fallo cita una ruta de incidente (.backlog/.dispatch/<id>/intento-N o el comentario de una tarea Blocked); sin incidente no entra
- [ ] #2 Cada modo de fallo está clasificado como entorno, proceso o idoneidad
- [ ] #3 Cada modo de fallo indica su cobertura: mecanismo existente (con ruta) o pieza pendiente; una pieza pendiente solo pasa al tablero con su incidente
- [ ] #4 El inventario está en el §7 del PRD doc-6
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 11:57
---
Bloqueado: la tarea declara ".backlog/docs/", que alcanza ficheros que se ejecutan dentro del slot durante el intento o el cierre (design.md — split-dispatcher-forbidden-paths, decisión 1: la lista no está en función de su severidad sino de si algo los ejecuta). Ese cambio necesita una sesión interactiva — quita la entrada de "Files to touch:" y haz esa parte del trabajo a mano.
---

created: 2026-09-14 12:00
---
Respondido: el bloqueo es correcto. `.backlog/` está en SLOT_EXECUTED_PATHS (scripts/backlog/guards.ts:146), así que la guarda 1c rechaza la declaración en cola. Aquí no queda resto despachable — todo el entregable vive en .backlog/docs/ — de modo que la tarea se trabaja entera en sesión interactiva. Retirada la línea 'Files to touch:' y anotado el motivo en la descripción.
---
<!-- COMMENTS:END -->
