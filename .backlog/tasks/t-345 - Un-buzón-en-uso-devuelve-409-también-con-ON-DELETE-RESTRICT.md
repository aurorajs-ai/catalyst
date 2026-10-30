---
id: T-345
title: Un buzón en uso devuelve 409 también con ON DELETE RESTRICT
status: To Do
assignee: []
created_date: '2026-10-30T18:25:00Z'
updated_date: '2026-10-30T18:53:00Z'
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
- [ ] #1 toolsMailboxTranslateDeleteError devuelve el ConflictException 409 «tools.error.mailboxInUse» para SQLSTATE 23503 y para 23001
- [ ] #2 Cualquier otro error sigue devolviéndose sin cambios
- [ ] #3 Un test unitario junto a la función cubre 23503, 23001 y un código distinto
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
created: 2026-10-30T18:31:00Z

---

Bloqueado: servidor local sin el modelo qwen/qwen3.8-27b cargado en http://localhost:1234. Cárgalo en LM Studio y vuelve a poner la tarea en Queued.

---

created: 2026-10-30T18:41:00Z

---

Bloqueado: servidor local sin el modelo qwen/qwen3.8-27b cargado en http://localhost:1234. Cárgalo en LM Studio y vuelve a poner la tarea en Queued.

---
<!-- COMMENTS:END -->
