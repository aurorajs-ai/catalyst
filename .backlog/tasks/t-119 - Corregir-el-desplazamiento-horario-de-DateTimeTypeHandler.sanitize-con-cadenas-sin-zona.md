---
id: T-119
title: >-
  Corregir el desplazamiento horario de DateTimeTypeHandler.sanitize() con
  cadenas sin zona
status: In Progress
assignee: []
created_date: '2026-09-17 21:09'
updated_date: '2026-09-17 22:28'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:core-back'
  - 'mode:supervised'
milestone: m-10
dependencies: []
references:
  - T-111
  - .backlog/docs/doc-7
priority: medium
type: bug
ordinal: 108500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `DateTimeTypeHandler.sanitize()` reinterpreta como hora local una cadena de fecha y hora que no lleva zona horaria, y la desplaza el desfase del servidor. El valor que se persiste no es el que el cliente escribió. El defecto está en el type handler, no en quien lo llama.

Evidencia: medido en el spike T-111, `.backlog/docs/doc-7`, sección 5, bloque B. Con el desfase del proceso en -120 minutos: `'2026-09-17 18:33:17'` pasa `validate()` y sale de `sanitize()` como `'2026-09-17T16:33:17.000Z'`, dos horas menos. La misma marca con `Z`, `'2026-09-17T18:33:17Z'`, sale intacta. La cadena con espacio y sin zona no es un caso raro: es la forma que produce `dayjs(...).format('YYYY-MM-DD HH:mm:ss')`, usada hoy en `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.ts:109-122`.

Hoy el defecto está latente en ese handler porque no lleva `@ApplySchema` y el saneado no corre. Eso deja de ser cierto con T-118, que hace pasar toda escritura por el saneado: conviene arreglarlo antes.

Hecho cuando: una cadena de fecha y hora sin zona produce el mismo instante que la misma marca con zona explícita, o se rechaza en `validate()` con un mensaje que dice qué forma se espera. La decisión entre las dos la toma una persona.

Sin línea de `Files to touch:` a propósito: el trabajo vive en `packages/core-back/`, que la guarda 1e bloquea en cola por política (SUPERVISED_ONLY_PATHS). La tarea se trabaja entera en sesión interactiva.

Test command: pnpm --filter @aurorajs.dev/core-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe un test que falla con el código actual y pasa con el arreglo: `'2026-09-17 18:33:17'` deja de salir desplazado respecto a `'2026-09-17T18:33:17Z'`
- [ ] #2 El test fija el desfase del proceso de forma explícita, de modo que no pasa por casualidad en una máquina en UTC
- [ ] #3 Queda decidido y documentado si una cadena sin zona se interpreta como UTC o se rechaza en `validate()`, con la razón
- [ ] #4 Las formas que hoy funcionan siguen funcionando: cadena con `Z`, cadena con desfase explícito y objeto `Date`, cada una con su caso de test
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
