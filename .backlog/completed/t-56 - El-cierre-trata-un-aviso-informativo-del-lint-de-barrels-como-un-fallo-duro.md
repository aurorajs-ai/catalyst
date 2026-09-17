---
id: T-56
title: The close treats an advisory barrels-lint status as a hard failure
status: Done
assignee: []
created_date: '2026-09-10 21:52'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-45
priority: medium
type: bug
ordinal: 5500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The barrels linter publishes a two-level exit contract, and the close ignores it: an advisory finding fails a dispatched attempt exactly like a blocking one.

THE CONTRACT. `computeExitCode` (scripts/harness-rules/lint-barrels.ts:787) returns 1 for a `blocking` finding and 2 for an `informational` one. `.husky/pre-commit` honours it explicitly (lines 73-82): exit 1 aborts the commit, and exit 2 prints "sin violaciones blocking" and lets it through, under the comment "Exit code 2 = solo avisos informativos (HR-BARRELS-003). No bloquea."

THE DEFECT. The close runs that same linter as one of its mechanical checks (`planMechanicalChecks`, close.ts:1299-1309) and the loop that evaluates the results fails the attempt on ANY non-zero status (dispatch.ts:1078, reason `format-lint-test-failed`). So the `Severidad` field of the rule catalog has no effect inside the close: `informational` and `blocking` are treated identically, and a whole frontier attempt is lost over an advisory notice. Measured 2026-09-10.

Note the asymmetry that makes this easy to miss: 1 is the HARDER code and 2 the softer one, the inverse of the usual convention. A reader who assumes "higher is worse" will read the current behaviour as correct.

SCOPE. Teach the close the contract that pre-commit already implements. The mechanical check is the natural place to carry it: a check declares which non-zero statuses are advisory, the planner sets that for the barrels lint (2), and the evaluation loop reports an advisory status in the attempt log without failing the attempt. A status the check does not declare advisory still fails, unchanged. Do NOT special-case the exit code inside the loop by number alone — the tolerance belongs to the check that owns the contract, so the next check added does not inherit it silently.

Only the barrels lint has such a contract today. Prettier and the task's own test command keep failing on any non-zero status.

OUT OF SCOPE: changing `computeExitCode`'s mapping, or the rule catalog's severities. `scripts/harness-rules/` is on the close's hard path list and cannot be touched by a dispatched worker. The contract is fine; the consumer is wrong.

This is the dispatcher's own source, so the PR is marked `harness-review` for a person to read. Warranted: the change makes the close TOLERATE a lint status, and a mistake here would silence a real blocking violation instead of a notice. That is what acceptance criterion 2 pins down.

Related: T-45 is the concrete case that exposed this — a task that merely touches a `*.routes.ts` file loses its attempt to exit 2. T-45 removes that particular finding; this task removes the class.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/close.ts
- scripts/backlog/close.test.ts
- scripts/backlog/dispatch.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A mechanical check whose exit status is declared advisory does not fail the attempt; the status is recorded in test.log with its label
- [x] #2 An exit status the check does not declare advisory still fails the attempt with format-lint-test-failed; covered by a test for BOTH directions on the barrels lint (exit 1 fails, exit 2 passes)
- [x] #3 Only the barrels lint declares an advisory status; Prettier and the task test command still fail on any non-zero status, asserted by a test
- [x] #4 pnpm test:backlog passes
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
TDD: añadido MechanicalCheck.advisoryStatuses (opcional) y la función pura evaluateMechanicalCheckResult en close.ts; planMechanicalChecks declara advisoryStatuses:[2] solo en el check lint-barrels; el bucle de evaluación en dispatch.ts (formatLintTest) usa esa función en vez de comparar el status a mano, y anota el aviso en test.log. Pruebas nuevas en close.test.ts cubren ambas direcciones (exit 1 falla, exit 2 pasa) y confirman que prettier/test no heredan la tolerancia. Verificado con pnpm test:backlog (1312/1312) y revisión fresca sin defectos.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1: dispatch.ts:1075-1082 — evaluateMechanicalCheckResult marca outcome.advisory; test.log recibe la línea [advisory] "<label>" exited <status>; not failing the attempt. sin fallar el intento. AC2: dispatch.ts:1083-1089 sigue devolviendo format-lint-test-failed cuando outcome.ok es false; probado en ambas direcciones en close.test.ts (exit 1 -> ok:false, exit 2 -> ok:true/advisory:true) contra el check real de lint-barrels. AC3: close.ts:1341-1345 declara advisoryStatuses:[2] SOLO en el check lint-barrels; prettier y el check de test no llevan ese campo, cubierto por una prueba que recorre todos los checks y por una prueba que falla prettier en exit 2. AC4: pnpm test:backlog -> 1312 tests, 0 fallos. Revisión fresca (subagente) sin defectos; conformidad 4/4 confirmada con evidencia file:line. Alcance: solo se tocaron scripts/backlog/close.ts, close.test.ts y dispatch.ts; scripts/harness-rules/lint-barrels.ts no se tocó.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-56/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-10 22:00
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/142
---

created: 2026-09-10 22:10
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
