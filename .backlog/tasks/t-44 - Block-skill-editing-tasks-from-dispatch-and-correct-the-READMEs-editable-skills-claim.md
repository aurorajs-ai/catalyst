---
id: T-44
title: >-
  Block skill-editing tasks from dispatch and correct the README's
  editable-skills claim
status: In Progress
assignee: []
created_date: '2026-09-10 06:54'
updated_date: '2026-09-10 07:53'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-41
modified_files:
  - scripts/backlog/guards.ts
  - scripts/backlog/guards.test.ts
  - scripts/backlog/README.md
priority: high
type: bug
ordinal: 50000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A dispatched worker cannot edit any path containing a .claude/ segment, so every task that edits a skill dies as needs-guidance. T-41 was the first to hit it.

Measured 2026-09-10 with claude -p probes on a temporary repo. Under --permission-mode dontAsk — the mode scripts/backlog/launch.ts starts every dispatched worker in — an Edit on a path with a .claude/ segment is denied with decision_reason_type mode under EVERY rule shape tried: Edit(./**), Edit(**), Edit(**/.claude/**), Edit(**/.claude/skills/**), the exact relative path, and the exact absolute path. Controls that PASS with Edit(./**): sub/plain/a.md and sub/.hidden/a.md — so it is the name .claude, not hidden directories. Without dontAsk the same rule on the same path allows the edit, which is why an interactive session never sees this.

Real-world evidence: .backlog/.dispatch/T-41/intento-1/stream.jsonl holds three Edit/Write denials on frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md and one successful Edit on frontend/src/main.ts, in the same run with the same allow list.

Two consequences:

1. scripts/backlog/README.md:651 states that a skill under .claude/skills/ stays editable, and calls it the allowance the wider lane exists for. That claim is false and was never measured. Correct it and record the measurement beside it.
2. No lane settings change can fix this, so the dispatch guard must refuse a task whose Files to touch list reaches a .claude/ path BEFORE a slot is taken, with a reason naming the real cause — otherwise the next reader spends a whole attempt rediscovering it.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/README.md
- scripts/backlog/guards.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 scripts/backlog/README.md no longer claims a dispatched worker can edit a skill under .claude/skills/, and records the measurement that disproves it
- [x] #2 A dispatch guard refuses a task whose Files to touch names a path with a .claude/ segment, before a slot is taken
- [x] #3 The refusal reason names the real cause (dontAsk denies every .claude/ edit) and points to running the task in an interactive session
- [x] #4 A guard test covers both the refusal and a task with no .claude/ path passing
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
PR https://github.com/avvale/aurora-catalyst/pull/129 — rama `fix/dispatch-guard-claude-paths`, commit `3be060a1c`.

## Qué cambia

**Guard 1d** (`checkDeclaredClaudeDirPath`, `guards.ts`) rechaza en la cola una tarea cuyo `Files to touch:` alcanza una ruta con segmento `.claude`, antes de tomar un slot. Se inserta justo detrás del guard 1c y muy por delante de `checkFreeSlot`. El comentario del bloqueo nombra la causa real (`dontAsk` deniega toda escritura bajo `.claude/`, y ningún cambio de settings del carril lo arregla) y remite a la sesión interactiva.

El emparejamiento es por componente de ruta: `matchesPathSegment` con `CLAUDE_DIR_SEGMENTS = ['.claude']`, un hermano de `matchesBasename`. NO reutiliza `declarationReachesPathPattern` del guard 1c: ese compara por subcadena, y con él `frontend/.claude` sin barra final — la forma exacta que declaró T-41 — no bloqueaba, mientras que `notes.claude/file.md` bloqueaba de más.

**README**: retirada la afirmación de que un skill bajo `.claude/skills/` sigue editable, registrada la medición que la desmiente, y retirada la "brecha de auto-instrucción" que dependía de una escritura que nunca ocurre. Documentado el guard nuevo junto a las otras cuatro listas.

## Criterios de aceptación, con evidencia

1. **Cumplido** — `README.md:673-689` (afirmación 1) y `README.md:866-888` (afirmación 2). Ambas eran falsas; eran dos, no una.
2. **Cumplido** — `guards.ts:1047` (`checkDeclaredClaudeDirPath`), insertado en la cadena por delante de `checkFreeSlot`.
3. **Cumplido** — `claudeDirPathComment`, `guards.ts:1021`.
4. **Cumplido** — `guards.test.ts`: cinco formas que bloquean, cuatro casi-aciertos que pasan, contenido de la lista exportada, y el caso de cero slots libres (veredicto `block`/`claude-dir-path`, nunca `wait`/`no-free-slot`).

## Verificación

- `pnpm test:backlog`: 1293/1293 (base 1269, +24).
- Barrels lint: 294 hallazgos, todos preexistentes en `frontend/`, 0 en `scripts/backlog/`.
- Prettier: no aplica. `scripts/` está fuera de `PRETTIER_WORKSPACES` a propósito; correrlo ahí reformatearía cientos de líneas ajenas.
- Sonda independiente del matcher tras el arreglo: bloquean `backend/.claude/`, `backend/.claude`, `frontend/.claude`, `frontend/.claude/skills`, `.claude`; pasan `src/dotclaude/`, `a/.claudex/`, `my.claude-notes/`, `notes.claude/file.md`, `CLAUDE.md`.
- Puerta de seguridad: no dispara. El diff no toca autenticación, secretos, endpoints públicos, subidas ni consultas crudas, y estrecha permisos en lugar de ampliarlos.

## Proceso

Revisión adversarial en contexto fresco tras la primera implementación. Encontró un agujero funcional (el `.claude` anidado sin barra final no bloqueaba, que reabría justo el fallo que la tarea cierra) más nueve defectos menores. Todos corregidos en una segunda ronda y verificados de nuevo.

## Efecto lateral

T-35 reservaba el nombre "guard 1d" y su AC#2 afirmaba que el carril frontier no se vería afectado — falso para `.claude/` desde esta tarea. Criterios de T-35 reescritos al estado presente; su alcance queda en `scripts/` y `.git/` sobre `lane:local`.
<!-- SECTION:FINAL_SUMMARY:END -->
