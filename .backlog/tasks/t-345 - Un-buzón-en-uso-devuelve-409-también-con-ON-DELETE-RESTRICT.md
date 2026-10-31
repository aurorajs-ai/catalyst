---
id: T-345
title: Un buzón en uso devuelve 409 también con ON DELETE RESTRICT
status: Done
assignee: []
created_date: '2026-10-30T18:25:00Z'
updated_date: '2026-10-30T20:04:00Z'
labels:
  - tier:minor
  - lane:local
  - path:direct
  - mode:headless
  - bc:tools
dependencies: []
priority: medium
type: bug
ordinal: 215501
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: borrar un buzón que otro BC referencia devuelve 500 en vez de 409 «mailboxInUse» cuando la FK usa ON DELETE RESTRICT.

Evidencia: el e2e backend/test/acceptance/tools/mailbox-catalog.e2e-spec.ts «A linked mailbox cannot be deleted» falla (500, espera 409) en la base compartida. La migración 20261027154013_legal-entity-references-tools-mailbox (commit 44ce196d4) usa ON DELETE RESTRICT, y Postgres da SQLSTATE 23001 (restrict_violation). toolsMailboxTranslateDeleteError en tools-mailbox-errors.function.ts:37 solo traduce 23503 (foreign_key_violation).

Hecho cuando: los dos códigos se traducen al mismo 409 y el e2e pasa.

Test command: pnpm --filter aurora-back test src/@app/tools/mailbox/

Files to touch:
- backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-errors.function.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 toolsMailboxTranslateDeleteError devuelve el ConflictException 409 «tools.error.mailboxInUse» para SQLSTATE 23503 y para 23001
- [x] #2 Cualquier otro error sigue devolviéndose sin cambios
- [x] #3 Un test unitario junto a la función cubre 23503, 23001 y un código distinto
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
Evidencia (PR #594):
- AC1: MAILBOX_IN_USE_CODES = ['23503','23001'] en tools-mailbox-errors.function.ts; test it.each de ambos códigos verde.
- AC2: test 'returns any other error unchanged' (23505) verde.
- AC3: tools-mailbox-errors.function.spec.ts nuevo, 3 tests; falló con 23001 antes del cambio.
- DoD: pnpm --filter aurora-back test src/@app/tools/mailbox/ 84/84; Prettier y hr:lint-barrels sin hallazgos en el diff; e2e mailbox-catalog 14/14.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #594
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-30T18:31:00Z

---

Bloqueado: servidor local sin el modelo qwen/qwen3.8-27b cargado en http://localhost:1234. Cárgalo en LM Studio y vuelve a poner la tarea en Queued.

---

created: 2026-10-30T18:41:00Z

---

Bloqueado: servidor local sin el modelo qwen/qwen3.8-27b cargado en http://localhost:1234. Cárgalo en LM Studio y vuelve a poner la tarea en Queued.

---

created: 2026-10-30T20:04:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
