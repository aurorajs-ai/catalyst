---
id: T-45
title: HR-BARRELS-003 misfires on Angular lazy-route imports
status: In Progress
assignee: []
created_date: '2026-09-10 06:55'
updated_date: '2026-09-10 22:42'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
references:
  - T-41
priority: high
type: bug
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
HR-BARRELS-003 fires on Angular lazy-route imports, where the barrel form it demands is architecturally impossible. Carve the exception into the linter and the rule catalog.

MEASURED ON A CLEAN main, 2026-09-10: `pnpm hr:lint-barrels` exits 2 with 292 HR-BARRELS-003 findings. Only manual findings reach the exit code — `computeExitCode` skips `isGenerated` (lint-barrels.ts:768) and `main()` feeds it `manualFindings` alone (lines 958-967) — so the 237 `[generado]` findings are already suppressed and are NOT the cause of the exit code. The 55 manual findings are. This corrects the original description of this task, which blamed the generated file.

THE DEFECT. Five of those 55 findings sit on a dynamic `import()` inside a route definition:

  frontend/src/app/domains/admin/apps/queue-manager/queue-manager.routes.ts:8,13
  frontend/src/app/domains/admin/apps/reporting/reporting.routes.ts:9,13,18

Angular emits one chunk per route only when the specifier names one concrete component file. Routing that import through `<bc>/<module>/index.ts` would pull the whole module into an eager chunk — the exact regression the parent change `reduce-frontend-eager-payload`, which introduced HR-BARRELS-003, was built to prevent. So the barrel form the rule demands cannot apply here, and a per-component micro-barrel would satisfy the linter's letter against its own intent.

The same import shape produces all 237 `[generado]` findings in `tools.routes.ts`, so this carve-out clears both surfaces at once and `packages/cli` needs NO change. Option 1 of the original description (emit barrel imports from the routes template) is therefore rejected: it would be architecturally wrong, not merely more expensive.

WHY IT IS WORTH FIXING, not merely tidy. The close runs the barrels linter scoped to the attempt's own changed files (`planMechanicalChecks`, close.ts:1299-1309) and fails the attempt on ANY non-zero status (`dispatch.ts:1078`, `format-lint-test-failed`). `computeExitCode` returns 2 for an informational finding, so a dispatched task that merely touches a `*.routes.ts` file loses its whole attempt over an import Angular requires. Pre-existing debt in files the attempt does not touch is not affected, which is why the remaining 50 findings are hygiene and this one is a blocker.

SCOPE THE EXCEPTION BY THE IMPORT FORM, NEVER BY THE FILE NAME. A `*.routes.ts` file also carries ordinary static imports, and those stay violations: `reporting.routes.ts:2-3` import resolvers by deep path and must be fixed by exporting them from their module barrel. They belong to the follow-up debt task, not here. A blanket per-file exemption would wrongly clear them.

NOT DISPATCHABLE, ON EITHER LANE. `scripts/harness-rules/` is on the close's hard path list (`SLOT_EXECUTED_PATHS`): the barrels lint runs `tsx scripts/harness-rules/lint-barrels.ts` from inside the slot, so guard 1c blocks this task in the queue. Work it in an interactive session, on a `task/T-45` worktree.

Test command: pnpm test:catalog

Files to touch:
- scripts/harness-rules/lint-barrels.ts
- scripts/harness-rules/lint-barrels.test.ts
- cliter/harness-rules/barrels.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A dynamic import() inside a route definition produces no HR-BARRELS finding, and a static deep-path import in the SAME file still produces one; both directions covered by a test in scripts/harness-rules/lint-barrels.test.ts
- [ ] #2 pnpm hr:lint-barrels reports zero dynamic-import() findings in queue-manager.routes.ts and in the generated *.routes.ts files, and STILL reports the static resolver imports (reporting.routes.ts:2-3 and their generated equivalents)
- [ ] #3 HR-BARRELS-003 is marked derogated and HR-BARRELS-004 is its active successor, recording the exception and its reason (per-route code splitting) in its Enunciado, its Casos exhaustivos and its Anchor patterns; pnpm hr:validate passes
- [ ] #4 After the derogation the linter still enforces the rule: the manual finding count stays at 50, proving the runtime rule lookup was repointed at HR-BARRELS-004 and check-active did not silently disable the check
- [ ] #5 pnpm test:catalog, pnpm test:hooks and pnpm test:backlog pass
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
created: 2026-09-10 20:52
---
ac-check-failed
Quedan criterios sin marcar con evidencia:
- AC #1: pnpm hr:lint-barrels exits 0 on a clean checkout
- AC #2: The chosen option is recorded with its reason, next to the code that implements it
- AC #3: If the routes template changed, a regenerated tools.routes.ts imports through barrels and pnpm cli:test still passes
Rama: task/T-45
Log: .backlog/.dispatch/T-45/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-10 21:43
---
Reescrita 2026-09-10 tras medir el linter en un main limpio. La premisa original era falsa: el exit 2 lo producen 55 hallazgos MANUALES, no el fichero generado (computeExitCode ya excluye los generados, lint-barrels.ts:768). El alcance real es un carve-out de HR-BARRELS-003 para el import() dinamico de una ruta lazy, que afecta por igual al codigo generado y al escrito a mano. Rechazada la Opcion 1 (plantilla del CLI). La deuda restante (50 hallazgos) sale a T-54 y T-55. La tarea NO es despachable: scripts/harness-rules/ esta en la lista dura.
---

created: 2026-09-10 22:05
---
Bloqueado: la tarea declara "scripts/harness-rules/lint-barrels.ts", que alcanza ficheros que se ejecutan dentro del slot durante el intento o el cierre (design.md — split-dispatcher-forbidden-paths, decisión 1: la lista no está en función de su severidad sino de si algo los ejecuta). Ese cambio necesita una sesión interactiva — quita la entrada de "Files to touch:" y haz esa parte del trabajo a mano.
---

created: 2026-09-10 22:14
---
Respondido: el bloqueo no es un error de la tarea, es su premisa. T-45 declara scripts/harness-rules/ a proposito y por eso NO se despacha; la propia descripcion lo dice. Se trabaja en sesion interactiva sobre un worktree task/T-45, que es lo que empieza ahora. No re-encolar.
---

created: 2026-09-10 22:42
---
AC corregidos 2026-09-11 con el usuario. #2: la redaccion anterior (cero hallazgos en tools.routes.ts) era inalcanzable, porque los imports estaticos de resolvers deben seguir reportandose y eximirlos exigiria una exencion por nombre de fichero, prohibida por el propio brief. #3: pasa a la forma derogacion 003 -> 004, decidida por el usuario. #4 es nuevo y fija la trampa medida: el linter lee el estado de la regla del catalogo, asi que derogar sin repuntar la busqueda apagaria el check en silencio.
---
<!-- COMMENTS:END -->
