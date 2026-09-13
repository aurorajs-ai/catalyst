---
id: T-13
title: El presupuesto de fallos del sondeo de billing-run no cuenta una lectura nula
status: In Progress
assignee: []
created_date: '2026-09-08 13:08'
updated_date: '2026-09-13 13:46'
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
ordinal: 21000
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
- [ ] #1 Una lectura que devuelve null consume presupuesto de fallo igual que un error de red
- [ ] #2 Tras agotar el presupuesto el sondeo se detiene y deja de emitir avisos
- [ ] #3 Existe un test que falla si una lectura nula vuelve a resetear el contador de fallos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-09-13 — Dispatch attempt 1 incident (lane:local, slot dispatch-a, model qwen/qwen3.8-27b). The worker session ended with a native Claude Code abort: terminal result event subtype "success" but is_error: true, result text "Autocompact is thrashing: the context refilled to the limit within 3 turns of the previous compact, 3 times in a row". 12 turns, 2528.9 s, no file written (WIP auto-save commit b1626f91d on origin/task/T-13 is empty). The Blocked comment reads "success" only because it reproduces the result subtype: it does NOT mean the attempt succeeded.

Evidence: tool outputs were small (largest 8985 chars, the polling file read); per-turn input 7-10K tokens under the lane cap CLAUDE_CODE_MAX_CONTEXT_TOKENS=48896; 73 compaction-related system events; 12-14 min between turns; after compaction the worker searched its own session transcript for "Allowed files" and use-billing-run-polling.spec.ts (two such Bash calls denied by dontAsk). Causal limit: LM Studio reports output_tokens=0, so the generated-token volume that filled the context cannot be measured; the most probable cause is long local generation filling the context window, not the task scope. The sibling spec is permitted by scripts/backlog/close.ts:94-107 (isDeclared, SIBLING_TEST_SUFFIX at line 82).

Verified before resuming: no worker/reconciler process, no per-task lock, all slots free, task Blocked. Decision (coordinators): not re-queued on lane:local, no harness/effort/context/model change; the task is executed in a supervised Opus 5 session on the same branch task/T-13 in an isolated worktree.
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
<!-- COMMENTS:END -->
