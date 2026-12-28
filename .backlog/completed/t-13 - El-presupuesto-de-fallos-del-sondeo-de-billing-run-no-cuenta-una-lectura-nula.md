---
id: T-13
title: El presupuesto de fallos del sondeo de billing-run no cuenta una lectura nula
status: Done
assignee: []
created_date: '2026-09-08 13:08'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:minor'
  - 'lane:local'
  - 'path:direct'
  - 'bc:biller'
  - 'kind:bug'
dependencies: []
references:
  - T-2
priority: medium
type: bug
ordinal: 60500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El presupuesto de fallos del sondeo de billing-run no cuenta como fallo una lectura que devuelve `null`, asi que un error persistente deja el sondeo armado para siempre y emite un aviso cada 3 segundos mientras la pantalla este abierta.

`use-billing-run-polling.ts:161-175` hace `service.findRun(id).subscribe({ next: value => { if (value) ...; done(true) } })`. Llama `done(true)` AUNQUE `value` sea `null`. Eso resetea `consecutiveFailures = 0` y `failed` nunca se activa. El presupuesto solo cuenta el camino `error:`, que es el de un fallo de red.

Con `errorPolicy: 'all'` (global, en `apollo.factory.ts`) una respuesta con error de GraphQL llega por `next` con `data: null`, NO por `error`. Por eso el presupuesto no la ve.

Los comentarios de `use-billing-run-polling.ts:14-21` declaran que el presupuesto existe justo para evitar esta tormenta. Cubre el caso "API caida"; no cubre el 200 con `data: null`.

BRECHA PREEXISTENTE, ensanchada por T-2. Antes de T-2 ya ocurria con cualquier error que trajera `extensions.originalError` (una excepcion del backend). T-2 dejo de descartar tambien los errores de nivel motor de GraphQL en `extractGraphqlErrorTranslations`, asi que ahora esa clase de error tambien entra en la tormenta. T-2 no la creo: la amplio.

Detectado por la revision adversarial del diff de T-2. Mecanismo verificado leyendo el codigo; NO ejecutado contra un backend real.

Arreglo propuesto, a validar por quien lo tome: que `done(false)` se llame tambien cuando `value` sea `null`, para que una lectura vacia consuma presupuesto igual que un fallo de red.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/app/domains/admin/apps/biller/billing-run/data-access/use-billing-run-polling.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una lectura que devuelve null consume presupuesto de fallo igual que un error de red
- [x] #2 Tras agotar el presupuesto el sondeo se detiene y deja de emitir avisos
- [x] #3 Existe un test que falla si una lectura nula vuelve a resetear el contador de fallos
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
2026-09-13 — Dispatch attempt 1 incident (lane:local, slot dispatch-a, model qwen/qwen3.8-27b). The worker session ended with a native Claude Code abort: terminal result event subtype "success" but is_error: true, result text "Autocompact is thrashing: the context refilled to the limit within 3 turns of the previous compact, 3 times in a row". 12 turns, 2528.9 s, no file written (WIP auto-save commit b1626f91d on origin/task/T-13 is empty). The Blocked comment reads "success" only because it reproduces the result subtype: it does NOT mean the attempt succeeded.

Evidence: tool outputs were small (largest 8985 chars, the polling file read); per-turn input 7-10K tokens under the lane cap CLAUDE_CODE_MAX_CONTEXT_TOKENS=48896; 73 compaction-related system events; 12-14 min between turns; after compaction the worker searched its own session transcript for "Allowed files" and use-billing-run-polling.spec.ts (two such Bash calls denied by dontAsk). Causal limit: LM Studio reports output_tokens=0, so the generated-token volume that filled the context cannot be measured; the most probable cause is long local generation filling the context window, not the task scope. The sibling spec is permitted by scripts/backlog/close.ts:94-107 (isDeclared, SIBLING_TEST_SUFFIX at line 82).

Verified before resuming: no worker/reconciler process, no per-task lock, all slots free, task Blocked. Decision (coordinators): not re-queued on lane:local, no harness/effort/context/model change; the task is executed in a supervised Opus 5 session on the same branch task/T-13 in an isolated worktree.

2026-09-13 — Supervised Opus 5 execution on task/T-13 (worktree .claude/worktrees/T-13), commit 6b67e9e3c pushed on top of the empty WIP b1626f91d.

Fix: use-billing-run-polling.ts findRun next handler calls done(value !== null) instead of done(true). BillingRunControlService.findRun maps r.data?.object ?? null (billing-run-control.service.ts:103) under errorPolicy 'all', so null is the only empty value; run.set and the terminal-state short-circuit stay inside if (value), so the snapshot is not blanked.

AC evidence:
- AC1: use-billing-run-polling.ts:172 done(value !== null); spec 'counts a run read that returns null as a failure and gives up after the budget'.
- AC2: same spec asserts failed() === true after BILLING_RUN_POLLING_FAILURE_BUDGET null ticks and no further findRun call over 3 more ticks (settle() sets armed = false).
- AC3: specs 'counts a run read that returns null...' and 'does not let a null run read reset the streak of consecutive failures' (error, null, error with sibling reads succeeding). Red with the fix reverted (Node 24): 2 failed / 23 passed (/tmp/t13/red-node24.log); green: 25/25 (/tmp/t13/green-node24.log).

DoD: declared command pnpm --filter aurora-front test on Node v24.16.0 (CI NODE_VERSION 24): 169 files / 1930 tests passed (/tmp/t13/full-node24.log). On the shell default Node v26.8.1 the suite shows 86 failures in 7 unrelated files (localStorage undefined: apollo.factory, authentication adapter, session-recovery coordinator, token-store, theme-palette, site-header, login-form); with the fix reverted the failing set is identical (/tmp/t13/baseline-full.log) — environment, not this change. Prettier check on both files: pass; hr:lint-barrels on staged files: no violations; packager mirror: no drift. Fresh-context review (opus, read-only): no defects, AC1-AC3 present. Non-blocking observation outside Files to touch: getStages/getUnresolvedErrors map a GraphQL error to [] (billing-run-control.service.ts:117,139), the same budget blind spot for the sibling reads; no task created.

2026-09-13 — PR opened to main: https://github.com/aurorajs-ai/catalyst/pull/171 (head 6b67e9e3c, MERGEABLE, CI check in progress at open time). Merge is left to the supervisor in the browser; no CLI merge.

2026-09-13 — Operational close. Board already Done at 14:07 by the native reconciler (board commit 8a816e48c "sync board state (T-13 -> Done)"; .backlog/.dispatch/T-13.log: "callback from a dispatcher-owned write (T-13 -> Done)"); not changed by hand. Merge evidence: PR #171 merged by the supervisor in the browser as a5f144971 ("Merge pull request #171 from aurorajs-ai/task/T-13"), ancestor of origin/main; the fix 6b67e9e3c is in origin/main (use-billing-run-polling.ts:172 done(value !== null)); remote branch task/T-13 deleted automatically. Cleanup: shared main checkout synced with a non-fast-forward merge of origin/main (88e21f869; merge-tree clean; local-only commits were 13 .backlog board syncs; no reset/stash/force); worktree .claude/worktrees/T-13 removed without --force (0 modified/untracked files); local branch task/T-13 deleted with git branch -d (merged). Dispatcher slot dispatch-a left untouched (dispatcher-owned). OpenSpec change, spec sync and business-rules promotion: N/A (tier:minor, path:direct, no OpenSpec change and no business rule declared). No active writer for T-13.

## Registro de ejecución

- **Modo:** headless — lane:local
- **Resultado del intento 1:** Blocked (success)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-13/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-13 13:40
---
success
Rama: task/T-13
Log: .backlog/.dispatch/T-13/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-13 14:07
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
