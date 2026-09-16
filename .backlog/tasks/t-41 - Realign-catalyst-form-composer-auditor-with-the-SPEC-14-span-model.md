---
id: T-41
title: Realign catalyst-form-composer-auditor with the SPEC-14 span model
status: Done
assignee: []
created_date: '2026-09-09 22:33'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-6
dependencies: []
references:
  - T-39
priority: high
type: chore
ordinal: 38500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`catalyst-form-composer-auditor` documents a form-layout model the generator no longer implements. Its "Grid tiers" and "Col-span proportions (AUTHORITATIVE)" tables, and its `references/catalyst-detail-form-rules.md` (`SPAN_TABLE`, `calculateFieldColSpan`, `gridMode`), describe compact/medium/full tiers over grid-2/grid-6/grid-12.

Measured while working T-39: `calculateFieldColSpan`, `gridMode` and `SPAN_TABLE` appear NOWHERE in `packages/cli/src` — only in those two markdown files and in their packager mirror. What the generator actually implements is SPEC-14: one uniform 12-column grid, `widget.span`, `resolveFieldSpan` and `applyAutoExpand` (`packages/cli/src/generator/domain/property-width.ts`), with grouping and tabs driven by `widget.group` / `widget.tab` in `partials/form/form-body.eta`.

The drift is not cosmetic: Judge 1's checklist item 2 ("col-span matches calculateFieldColSpan(type, length, gridMode)") would flag every span T-39 declared as a violation. A stale skill that fails correct code is worse than no skill.

Realign the compact ruleset and the reference file with SPEC-14, including `widget.span`, the per-container `applyAutoExpand` pass, and the group/tab rendering hierarchy the template really emits. Rewrite the three judge prompts so their checklists cite the real helpers.

The skill exists twice: the source under `frontend/.claude/skills/` and a packager mirror under `packages/cli/src/templates/frontend/application/.claude/skills/`. Edit the source, then regenerate the mirror with the packager — never hand-edit the mirror.

Test command: pnpm cli:test

Files to touch:
- frontend/.claude/skills/catalyst-form-composer-auditor/
- packages/cli/src/templates/frontend/application/.claude/skills/catalyst-form-composer-auditor/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 No skill file mentions calculateFieldColSpan, gridMode, SPAN_TABLE or the compact/medium/full tiers
- [x] #2 The compact ruleset documents widget.span, resolveFieldSpan and the per-container applyAutoExpand pass
- [x] #3 Judge 1's checklist cites the helpers the generator really implements
- [x] #4 The packager mirror under packages/cli matches the source skill
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1) Verified via reads (property-width.ts, form-body.eta, view-frame.eta, dialog-frame.eta) the real SPEC-14 model: uniform 12-col grid (grid-cols-1 md:grid-cols-12), resolveFieldSpan/getDefaultSpan/applyAutoExpand per-container, widget.group/widget.tab rendering. Also found cardMaxWidth (field-count based view-mode card width) is REAL and separate from the removed span-tier system -- must preserve it under a corrected heading, not delete it. 2) Rewrite SKILL.md: replace Grid tiers + Col-span proportions sections, Judge 1 items 2-3, Judge 3 item 3, verdict pre-analysis line, COMPOSE protocol steps 4-5, stale example text. 3) Rewrite references/catalyst-detail-form-rules.md sections 1 (Detail Modes table), 6-7 (grid+span model), 14 (example templates), 15-16 (closing refs). 4) Run node scripts/packager/frontend/application.mjs to regen the mirror, diff to confirm sync. 5) Run pnpm cli:test (declared test command). 6) Invoke catalyst-update-skill-registry per route-skill-md.md rule. 7) Fresh-context /code-review pass (Medium tier gate).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
BLOCKED (needs-guidance), not completed. Investigation done (see plan): confirmed the real SPEC-14 model via property-width.ts (getDefaultSpan/resolveFieldSpan/applyAutoExpand), form-body.eta (uniform FORM_GRID_CLASS='grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-5', per-container auto-expand keyed by widget.group), and view-frame.eta's cardMaxWidth (REAL, separate field-count-based view-mode card width rule that must be preserved, not deleted). Full corrected content for both SKILL.md and references/catalyst-detail-form-rules.md is designed and ready to apply (documented in this attempt's transcript) -- no code change was possible to actually write it. BLOCKER: the Edit and Write tools are denied for any path containing a '.claude/' segment (tested frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md -- denied twice, both Edit and Write; then confirmed Edit WORKS on a dot-free path, frontend/src/main.ts, with a reverted no-op test edit). Bash redirection to write files is also unavailable (only git read-only + the worker-edit.ts wrapper + the declared test command are granted). This contradicts scripts/backlog/README.md's own documented assumption ('the lane settings grant Write(./**) with no CLAUDE.md deny' / 'a frontier attempt can rewrite its own skills') -- guards.ts's SLOT_EXECUTED_PATHS and frontier.settings.json's deny list both deliberately do NOT forbid .claude/skills/, so this looks like an unintended gap between the documented design and the actual Claude Code permission-engine matching of Edit(./**)/Write(./**) against paths with an interior dot-segment, not a deliberate restriction. RECOMMENDATION: verify whether any past frontier attempt has ever successfully edited a file under any .claude/skills/ path; if none has, this is a previously-unknown systemic gap blocking ALL skill-editing tasks on the frontier lane, not specific to T-41 -- worth an explicit allow-rule test (e.g. an literal '.claude/**' or '**/.claude/**' entry) or routing skill-edit tasks to an interactive session.

Ejecutada en sesion interactiva (el carril frontier no puede editar rutas bajo .claude/ — ver el comentario de desbloqueo). Worktree .claude/worktrees/t41-form-composer-auditor sobre task/T-41. Evidencia por criterio: AC1 grep de calculateFieldColSpan|gridMode|SPAN_TABLE|tier|grid-2|grid-6 vacio en fuente y espejo (incluye dos residuos que la revision cazo: SKILL.md:258 'tier chosen' y SKILL.md:490 'change tier', mas 'grid-cols classes' en plural). AC2 SKILL.md tabla de widget.span y secciones de span y auto-expand, verificadas contra packages/cli/src/generator/domain/property-width.ts:21-136. AC3 checklist del juez 1 cita resolveFieldSpan/getDefaultSpan/applyAutoExpand/cardMaxWidth; juez 3 cita cardMaxWidth y widget.span. AC4 diff -rq fuente vs packages/cli/src/templates/frontend/application/.claude/skills/... sin salida. cardMaxWidth PRESERVADO y acotado a view-frame.eta sin pestanas. Puertas: pnpm cli:test 2605 passing exit 0; prettier --check pasa en los dos ficheros fuente (fallaba tambien en la version base, corregido con --write). Pendiente ajeno: pnpm hr:lint-barrels falla con HR-BARRELS-003 en frontend/src/app/domains/admin/apps/tools/tools.routes.ts, fichero que este cambio no toca.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (needs-guidance)
- **Rondas de corrección:** 1 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-41/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 23:14
---
needs-guidance
I sent an Explore agent to map the stale skill content against the real SPEC-14 implementation. I will wait for its report before I write the plan.
Rama: task/T-41
Log: .backlog/.dispatch/T-41/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-10 05:59
---
Respondido. La causa NO es la lista del carril: medido 2026-09-10 con sondas 'claude -p', bajo --permission-mode dontAsk ninguna regla concede Edit sobre una ruta con segmento .claude/ — ni Edit(./**), ni Edit(**), ni Edit(**/.claude/**), ni Edit(**/.claude/skills/**), ni la ruta exacta relativa o absoluta. Controles que SI pasan con Edit(./**): sub/plain/a.md y sub/.hidden/a.md, asi que no es 'directorio oculto', es el nombre .claude. Sin dontAsk la misma regla sobre la misma ruta si permite. Conclusion: el carril frontier NO puede editar skills y ninguna regla lo arregla; scripts/backlog/README.md:651 afirma lo contrario y es falso. Esta tarea se ejecuta en sesion interactiva. El agujero del despachador se trata aparte.
---

created: 2026-09-10 06:22
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/127 (task/T-41 -> main). Los 4 criterios marcados con evidencia en las notas. Queda en In Progress hasta el merge.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Realineada la skill catalyst-form-composer-auditor con SPEC-14. La skill documentaba calculateFieldColSpan, gridMode y SPAN_TABLE sobre tiers compact/medium/full en rejillas grid-2/grid-6/grid-12; ninguno existe en packages/cli/src, asi que el checklist del juez 1 habria marcado como violacion cada span que el generador emite. Ahora documenta el modelo real: rejilla uniforme de 12 columnas (FORM_GRID_CLASS en form-body.eta), widget.span resuelto por resolveFieldSpan sobre getDefaultSpan con clamp a [1,12], la pasada applyAutoExpand por contenedor, y el agrupado por widget.group/widget.tab. cardMaxWidth se CONSERVA bajo encabezado corregido: es real, independiente del sistema de tiers retirado, y solo aplica a view-frame.eta sin pestanas (ausente en view-frame-tabbed.eta y en dialog-frame.eta). Reescritos los tres prompts de juez para que citen helpers existentes. Espejo del packager regenerado con node scripts/packager/frontend/application.mjs, nunca a mano. Verificacion: pnpm cli:test 2605 passing exit 0; prettier --check pasa en los dos ficheros fuente (fallaba tambien en la version base, corregido con --write); diff -rq fuente vs espejo sin salida; grep de terminos muertos vacio en fuente y espejo. Una revision en contexto fresco verifico cada afirmacion contra property-width.ts y los partials/form/*.eta, y cazo dos usos vivos de 'tier' en lineas que la reescritura no habia tocado (SKILL.md:258 y SKILL.md:490), corregidos. PR https://github.com/avvale/aurora-catalyst/pull/127 mergeada en main (a9c4099). Ejecutada en sesion interactiva porque el carril frontier no puede editar rutas bajo .claude/ (medido; seguimiento en T-44). Pendiente ajeno detectado y encolado: T-45.
<!-- SECTION:FINAL_SUMMARY:END -->
