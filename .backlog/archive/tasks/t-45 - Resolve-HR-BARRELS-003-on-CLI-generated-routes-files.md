---
id: T-45
title: HR-BARRELS-003 misfires on Angular lazy-route imports
status: Done
assignee: []
created_date: '2026-09-10 06:55'
updated_date: '2026-09-14 11:10'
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
ordinal: 37500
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
- blueprint/harness-rules/barrels.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A dynamic import() inside a route definition produces no HR-BARRELS finding, and a static deep-path import in the SAME file still produces one; both directions covered by a test in scripts/harness-rules/lint-barrels.test.ts
- [x] #2 pnpm hr:lint-barrels reports zero dynamic-import() findings in queue-manager.routes.ts and in the generated *.routes.ts files, and STILL reports the static resolver imports (reporting.routes.ts:2-3 and their generated equivalents)
- [x] #3 HR-BARRELS-003 is marked derogated and HR-BARRELS-004 is its active successor, recording the exception and its reason (per-route code splitting) in its Enunciado, its Casos exhaustivos and its Anchor patterns; pnpm hr:validate passes
- [x] #4 After the derogation the linter still enforces the rule: the manual finding count stays at 50, proving the runtime rule lookup was repointed at HR-BARRELS-004 and check-active did not silently disable the check
- [x] #5 pnpm test:catalog, pnpm test:hooks and pnpm test:backlog pass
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
Implemented on branch task/T-45, in two stacked steps, each with its own fresh-context review.

STEP 1 — the carve-out. `ExtractedSpecifier` gained `kind: 'static' | 'dynamic'`, set at extraction time; `classifyImport()` returns 'ok' early when the specifier came from a dynamic `import()`. The exemption is on the import FORM and is applied before any resolution, so no file name or path can reach the decision. Measured: 135 findings removed, 135/135 sitting on a dynamic `import()`, 0 added, HR-BARRELS-002 unchanged.

STEP 2 — the derogation. Recording the exception by editing `### Casos exhaustivos` in place violated the catalog's convention 7 / anti-pattern 3. HR-BARRELS-003 is now `derogated` with its `### Derogación` section, and HR-BARRELS-004 is its active successor, carrying cases 1-9 byte-identical plus the exception, stated in the `### Enunciado` itself so the rule no longer contradicts its own matrix.

THE TRAP, and why criterion 4 exists. The linter resolves the rule from the catalog at runtime (`toMeta(...)`, then `state === 'active'` gates the findings). Marking 003 derogated without repointing that lookup would have made the linter silently stop reporting every deep-path violation. Both lookups were repointed: `scripts/harness-rules/lint-barrels.ts:688` and `.claude/hooks/lint-barrels.ts:134`.

EVIDENCE (final run, this branch)

AC #1 — `scripts/harness-rules/lint-barrels.ts:386` (form-based early return), `:902` (propagation), `:337` (labelling). Tests at `lint-barrels.test.ts:648-659` (the classifyImport pair, flipping only `isDynamicImport`) and `:848-869` (one `*.routes.ts` holding a dynamic AND a static deep-path import, asserting exactly one finding AND its specifier). The reviewer killed each new test with a deliberate mutation; mutation M4 — replacing the form check with `importerAbsPath.endsWith('.routes.ts')` — fails 2 tests, so the suite mechanically rejects the file-based shortcut the task forbade.

AC #2 — `pnpm hr:lint-barrels`, whole repo: exit 2, 50 manual + 107 generated, zero `HR-BARRELS-003` labels. 59 findings sit in a `*.routes.ts`: the 57 generated static resolver imports plus `reporting.routes.ts:2-3`. Every dynamic `import()` finding is gone; every static one is still reported. `queue-manager.routes.ts` → `✔ sin violaciones`.

AC #3 — `blueprint/harness-rules/barrels.md`: HR-BARRELS-003 `Estado: derogated` with `### Derogación`; HR-BARRELS-004 active, the exception in its `### Enunciado`, in its `### Casos exhaustivos` (case 10) and in its `### Anchor patterns` ("Excepción por FORMA"). The derogation paperwork follows the same shape the already-derogated HR-BARRELS-001 uses in this same file. `pnpm hr:validate` → 11 files, 0 errors, 0 warnings, exit 0.

AC #4 — manual count stayed at 50, unchanged from the pre-change baseline. That is the proof the runtime lookup was repointed: had it not been, `state !== 'active'` would have emptied the findings and the count would read 0.

AC #5 — `pnpm test:catalog` 112/112, `pnpm test:hooks` 214/214, `pnpm test:backlog` 1312/1312, `pnpm test:packager` 219/219.

TWO REVIEW FINDINGS, both fixed before the PR

F1 (would have failed CI) — `packages/cli/src/templates/backend/application/src/@config/drizzle/aurora-field-schemas.ts` still cited the derogated id. It is a verbatim mirror of `backend/**`, and only the monorepo mirror had been regenerated; `cli-template-drift-check.yml` triggers on `backend/**` and would have gone red on that one file. Fixed by running `node scripts/packager/publish.mjs` (all 13 mirrors), never by hand-editing a template.

F2 — `.husky/pre-commit` cited the derogated id in three comments. Harmless at runtime, but HR-BARRELS-004's own `### Implementa` names that file as one of its three enforcement surfaces, so a reader would have landed on a retired rule.

FILES BEYOND THE ORIGINAL "Files to touch" LIST, and why

The declared list assumed the carve-out alone. The derogation the user approved mid-task widened it: the rule id is enforced at runtime, so every live citation had to move with it. Added: `.claude/hooks/lint-barrels.ts` + test, `scripts/backlog/close.ts` + test, `.husky/pre-commit`, the two backend citation files, the regenerated `blueprint/harness-rules-index.json` and `docs/harness-rules/INDEX.md`, the regenerated packager mirrors, and `.claude/hooks/__fixtures__/br-hr-regression-baseline.txt`. That last one is a byte-for-byte golden snapshot that went stale with the catalog edit; the reviewer proved its delta is exactly the 003→004 content change — 4 hunks, all inside the HR-BARRELS block, same rule blocks in the same order, and the consuming assertion still a full-string `assert.equal`.

DELIBERATELY UNTOUCHED

`openspec/changes/archive/` (historical records, correctly citing the id of their time) and `openspec/specs/` (the harness-rules-guard skill's convention 10 forbids modifying `openspec/` except `config.yaml`). Both keep citing HR-BARRELS-003; if a live spec proves stale, that is its own task.

FOLLOW-UP RAISED: T-59 — the CLI routes template emits the resolver import by deep path, which is what the 57 remaining generated findings are. The fix is the `data-access` sub-barrel, NOT the module barrel: the module barrel re-exports `./features`, so importing it would pull every feature component into the routes chunk — the same eager-payload regression this rule exists to prevent.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-45/intento-1
<!-- SECTION:NOTES:END -->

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

created: 2026-09-10 23:03
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/145 (rama task/T-45 -> main). Commit 427304fae, 25 ficheros. Los 5 criterios marcados con evidencia en las notas.
---

created: 2026-09-11 06:00
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
