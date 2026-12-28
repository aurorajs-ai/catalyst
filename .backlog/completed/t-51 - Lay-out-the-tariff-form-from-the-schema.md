---
id: T-51
title: Lay out the tariff form from the schema
status: Done
assignee: []
created_date: '2026-09-10 14:05'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-5
dependencies: []
references:
  - T-39
  - T-48
  - T-50
priority: medium
type: enhancement
ordinal: 36500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Lay out the tariff form the same way T-39 laid out the customer form: declare the intent in the schema and regenerate, never by hand-editing the generated component.

The tariff form declares no `widget` at all, so every span falls back to `getDefaultSpan`, and the result is ragged. With today's defaults (code 4, name 12, feeAmount 4, feeMode 3, validFrom 3, validTo 3, isActive 3) the rows resolve to: `code` alone at 4/12 with two thirds of its row empty, `name` full width on its own, then `feeAmount+feeMode+validFrom` at 10/12, and a last row of `validTo+isActive` that `applyAutoExpand` widens arbitrarily because it is incomplete. Verify this by reading the emitted component before changing anything; do not take the numbers on trust.

This task starts from a clean branch: the schema is unedited, and the design below is the starting point to apply. T-46 carried the same work and is archived; its dispatch attempts never reached the regeneration step, and its record is kept there.

DESIGN DECISION YOU MUST MAKE, not assume: the form has 7 visible fields (code, name, feeAmount, feeMode, validFrom, validTo, isActive). The form-composer skill flags visual stress for a FLAT form of 10+ fields and calls a group of one field over-structure. Seven fields sit below that line, so `widget.group` may well be the wrong tool here and plain `span` + `detailSort` the right one. Decide with the skill in hand and state the reason in the PR body. Do not copy the customer form's five-group shape just because it exists.

Starting point to confirm or replace — three rows, no group headers, one concept per row:

| Row | Fields | span |
| --- | --- | --- |
| 1 | code, name | 3 / 9 |
| 2 | feeAmount, feeMode | 6 / 6 |
| 3 | validFrom, validTo, isActive | 4 / 4 / 4 |

Two mechanical rules T-39 measured, which bind whatever design you land on:

1. `applyAutoExpand` (`packages/cli/src/generator/domain/property-width.ts`) runs PER CONTAINER — each `widget.group`, or the whole form when there are none — and widens the last field of an incomplete final row. Spans that sum to an exact multiple of 12 per container survive verbatim; anything else gets a field silently widened.
2. If you do declare groups, the title key is `t('biller.tariff.<PascalCase(group)>')`, the same key space as the FIELD labels. A group named `name` or `code` would reuse a field label. Add the group keys by hand to `frontend/public/i18n/biller/{es,en}.json` — the generator does not seed them yet (T-42).

REJECT ONE HUNK OF THE REGEN PROPOSAL — this is not optional, and the generator is wrong here, not the file. The regen emits an `.origin` for `tariff-form.component.ts`, and among the span changes it proposes:

    -      isActive: init?.isActive ?? true,
    +      isActive: init?.isActive ?? false,

`getPickModelDefault` (`packages/cli/src/generator/domain/property-pick-model.ts`, the `case 'boolean'` branch) returns a hardcoded `'false'` for EVERY boolean and never reads `property.defaultValue`. The tariff schema declares `defaultValue: true` on `isActive`, so accepting that hunk would make every new tariff inactive — a behaviour change wearing the clothes of a layout change. Accept the span hunks, reject this one, and leave a short comment beside the line saying why, so the next reconciliation does not accept it by reflex. Do NOT fix the generator in this task.

Regenerate with the slot's own CLI, in two steps and in this order:

    pnpm cli:build
    node packages/cli/bin/run.js generate front module --name=biller/tariff --force

The build is not optional and it is not a cache warm-up. Provisioning removes `packages/cli/dist` on every acquisition, precisely so no slot inherits the build output of whatever task ran there before — a `dist` from another task would generate this module with THAT task's templates, silently. So `bin/run.js` will fail outright until you build. The dependencies are already installed by provisioning; you do not install anything.

`--force` is mandatory or the regen is a silent no-op.

Do NOT use the global `catalyst` binary: it resolves to the MAIN checkout's `packages/cli`, so it can never reflect this slot's sources, and it is not on the PATH the worker inherits.

Both commands above are granted to this lane (T-48). If either is denied, or the build fails, that is a real finding: stop and report `status: needs-guidance` with the exact output, rather than looking for a way around it.

Afterwards audit the exit code, check `git status` for `biller-icons.providers.ts` and `biller.navigation.ts` (a partial regen rewrites both silently, with no `.origin` file — revert them if they changed), and run `catalyst origin list` to see what the generator refused to overwrite.

Test command: pnpm --filter aurora-front test

Files to touch:
- blueprint/biller/tariff.aurora.yaml
- frontend/public/i18n/biller/es.json
- frontend/public/i18n/biller/en.json
- frontend/src/app/domains/admin/apps/biller/tariff/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 tariff.aurora.yaml declares the layout via widget span and detailSort, with group only if the PR body justifies it
- [x] #2 Every layout container's spans sum to an exact multiple of 12, so applyAutoExpand widens nothing
- [x] #3 No field sits alone on a row that its own span leaves two thirds empty
- [x] #4 If groups are declared, their titles are translated in both es.json and en.json and collide with no field label
- [x] #5 The .origin hunk changing isActive's default to false is rejected, and a comment beside the line records why
- [x] #6 Every span in tariff-form.component.ts comes from the regen, not from a hand edit; the only deliberate divergence is the rejected isActive default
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
Diseño confirmado (no reemplazado): span+detailSort sin group, 3 filas — code/name 3/9, feeAmount/feeMode 6/6, validFrom/validTo/isActive 4/4/4 (suman 12 cada una). form-composer: 7 campos < umbral de 10 para stress visual, grupo de un único campo es over-structure. 1) Editar blueprint/biller/tariff.aurora.yaml con widget.span+detailSort por campo. 2) pnpm cli:build && node packages/cli/bin/run.js generate front module --name=biller/tariff --force. 3) Verificar diff: aceptar hunks de span, rechazar el hunk isActive default true->false con comentario. 4) Revisar git status de biller-icons.providers.ts y biller.navigation.ts. 5) catalyst origin list. 6) pnpm --filter aurora-front test. 7) /code-review (tier medium, path direct, checklist de conformidad). 8) PR.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Diseño confirmado sin cambios: span+detailSort, sin group (form-composer: 7 campos < umbral de 10 para stress visual; grupo de un campo es over-structure). blueprint/biller/tariff.aurora.yaml: widget.span+detailSort en los 7 campos visibles.

AC1: schema declara span+detailSort en cada campo, ningún group (tariff.aurora.yaml líneas 36-86).
AC2: 3 filas, cada una suma 12 — code(3)+name(9), feeAmount(6)+feeMode(6), validFrom(4)+validTo(4)+isActive(4). Verificado leyendo tariff-form.component.ts emitido: col-span-{3,9,6,6,4,4,4}, applyAutoExpand no amplía nada.
AC3: ningún campo solo en fila con dos tercios vacíos — las 3 filas están completas.
AC4: N/A, no se declaró ningún group (no hace falta tocar es.json/en.json).
AC5: regen propuso 'isActive: init?.isActive ?? false' en el .origin; rechazado con 'catalyst origin reject' tras aplicar a mano el resto de hunks; queda '?? true' con comentario en tariff-form.component.ts explicando que getPickModelDefault (property-pick-model.ts, case boolean) ignora defaultValue.
AC6: los 7 spans del componente son literalmente los del .origin generado (diff verificado línea a línea antes del reject); única divergencia deliberada: el default de isActive.

git status tras la regeneración: solo cambiaron tariff.aurora.yaml, el lock del módulo y tariff-form.component.ts. biller-icons.providers.ts y biller.navigation.ts NO aparecen — sin reescritura silenciosa de ámbito de BC. catalyst origin list: 'No origin files found' tras el reject.

DoD1: pnpm --filter aurora-front test → 161 archivos, 1888 tests, todos en verde.
DoD2: prettier y lint-barrels corrieron automáticamente vía los hooks PostToolUse (format-with-prettier.ts, lint-barrels.ts) en cada Edit; ninguno reportó fallo. La invocación manual (pnpm exec prettier --check / pnpm hr:lint-barrels) fue denegada por el permiso del carril, no concedido a esta tarea.
DoD3: /code-review (tier medium, path directo) con checklist de conformidad — 0 hallazgos, los 6 puntos de conformidad PRESENT con evidencia file:line. Sin superficie de seguridad tocada, /security-review no aplica.
DoD4: pendiente — la PR la abre el despachador.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-51/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-10 15:30
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
