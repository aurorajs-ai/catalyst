---
id: T-46
title: Lay out the tariff form from the schema
status: In Progress
assignee: []
created_date: '2026-09-10 07:15'
updated_date: '2026-09-10 07:44'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-5
dependencies: []
references:
  - T-39
priority: medium
type: enhancement
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Lay out the tariff form the same way T-39 laid out the customer form: declare the intent in the schema and regenerate, never by hand-editing the generated component.

The tariff form declares no `widget` at all, so every span falls back to `getDefaultSpan`, and the result is ragged. With today's defaults (code 4, name 12, feeAmount 4, feeMode 3, validFrom 3, validTo 3, isActive 3) the rows resolve to: `code` alone at 4/12 with two thirds of its row empty, `name` full width on its own, then `feeAmount+feeMode+validFrom` at 10/12, and a last row of `validTo+isActive` that `applyAutoExpand` widens arbitrarily because it is incomplete. Verify this by reading the emitted component before changing anything; do not take the numbers on trust.

HEAD START: attempt 1 of this task already committed the schema edit to the branch `task/T-46` — the three-row design below, with no `widget.group`. Read it, judge it on its merits, and keep or change it. That attempt blocked before it could regenerate, which is the ONLY step still missing; the permission gap that blocked it is fixed.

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

Regenerate with the worktree's own CLI, not the global `catalyst` binary, which is a symlink to the main checkout:

    pnpm --dir packages/cli install
    pnpm cli:build
    node packages/cli/bin/run.js generate front module --name=biller/tariff --force

`--force` is mandatory or the regen is a silent no-op. Afterwards audit the exit code, check `git status` for `biller-icons.providers.ts` and `biller.navigation.ts` (a partial regen rewrites both silently, with no `.origin` file — revert them if they changed), and run `origin list` to reconcile anything the generator refused to overwrite.

Test command: pnpm --filter aurora-front test

Files to touch:
- cliter/biller/tariff.aurora.yaml
- frontend/public/i18n/biller/es.json
- frontend/public/i18n/biller/en.json
- frontend/src/app/domains/admin/apps/biller/tariff/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 tariff.aurora.yaml declares the layout via widget span and detailSort, with group only if the PR body justifies it
- [ ] #2 Every layout container's spans sum to an exact multiple of 12, so applyAutoExpand widens nothing
- [ ] #3 No field sits alone on a row that its own span leaves two thirds empty
- [ ] #4 If groups are declared, their titles are translated in both es.json and en.json and collide with no field label
- [ ] #5 The .origin hunk changing isActive's default to false is rejected, and a comment beside the line records why
- [ ] #6 Every span in tariff-form.component.ts comes from the regen, not from a hand edit; the only deliberate divergence is the rejected isActive default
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
Diseño: SIN widget.group (7 campos < umbral de 10+ que activa 'visual stress' en catalyst-form-composer-auditor; grupos de 2-3 campos no violan 'over-grouping' pero el propio form-composer ordena usar span+detailSort si no hay 8+ campos con subdominios claros). 3 filas, cada una suma 12: fila1 code(3)+name(9)=identificación; fila2 feeAmount(6)+feeMode(6)=configuración de precio; fila3 validFrom(4)+validTo(4)+isActive(4)=vigencia+estado. Declarar widget.span + widget.detailSort explícitos en las 7 propiedades visibles del YAML (mismo orden natural, pero explícito). Sin grupos -> no hace falta tocar es.json/en.json (las claves de campo ya existen). Regenerar con la CLI del worktree (--force), auditar exit code y git status de biller-icons.providers.ts / biller.navigation.ts, correr origin list. Sin TDD (exención objetiva: cambio puramente declarativo + archivo @aurora-catalyst-generated). Gate de verificación Medium/direct: /code-review con checklist de conformidad contra la descripción de T-46. Sin superficie de seguridad tocada -> sin /security-review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
BLOQUEO DE ENTORNO (needs-guidance): cliter/biller/tariff.aurora.yaml ya tiene widget.span + widget.detailSort en los 7 campos visibles (code=3, name=9, feeAmount=6, feeMode=6, validFrom=4, validTo=4, isActive=4; 3 filas, cada una suma 12; sin widget.group -> justificado porque 7 campos está por debajo del umbral de 8-10+ que activa 'visual stress' en catalyst-form-composer-auditor). Verifiqué el componente ANTES de editar: el layout roto descrito en la tarea es exacto (isActive termina en col-span-9 porque applyAutoExpand rellena la última fila incompleta). PERO no puedo ejecutar el paso de regeneración: ni 'pnpm cli:build' ni 'node packages/cli/bin/run.js generate front module --name=biller/tariff --force' están en la lista blanca de Bash de .claude/settings.json de este worktree (modo don't-ask deniega todo lo no listado, y las reglas del carril frontier prohíben editar .claude/). Delegé el mismo intento a un sub-agente y recibió la misma denegación. Sin la regeneración no puedo verificar AC#2, AC#3 ni AC#4, así que no marco ningún criterio. Hipótesis: falta añadir 'Bash(pnpm cli:build:*)' y 'Bash(node packages/cli/bin/run.js:*)' (o equivalentes más estrechos) al permissions.allow de este worktree, o un humano debe correr esos dos comandos y devolverme la salida.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-10 07:23
---
needs-guidance
**status: needs-guidance**

Verifiqué el layout roto del formulario de tariff: es exacto a lo que describe la tarea (`isActive` termina en `col-span-9` por `applyAutoExpand`). Edité `cliter/biller/tariff.aurora.yaml` con el diseño de 3 filas sin `widget.group` (7 campos, por debajo del umbral de 8-10+ que justifica agrupar según `catalyst-form-composer-auditor`): code=3+name=9, feeAmount=6+feeMode=6, validFrom=4+validTo=4+isActive=4.

No puedo dar el siguiente paso. La tarea exige regenerar con `pnpm cli:build` y luego `node packages/cli/bin/run.js generate front module --name=biller/tariff --force`. Ninguno de los dos comandos está en la lista blanca de Bash de `.claude/settings.json` de este worktree. El modo "don't ask" deniega todo lo que no está listado, y edité el archivo no está permitido para mí en este carril. Delegué el mismo intento a un sub-agente y recibió la misma denegación.

Sin la regeneración, no puedo verificar los criterios de aceptación #2, #3 y #4, así que no marqué ninguno. Dejé constancia del bloqueo y de la evidencia en las notas de T-46.

Mi hipótesis: hace falta añadir `Bash(pnpm cli:build:*)` y `Bash(node packages/cli/bin/run.js:*)` (o patrones más estrechos) al `permissions.allow` de este worktree, o que una persona corra esos dos comandos y me pase la salida.
Rama: task/T-46
Log: .backlog/.dispatch/T-46/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---
<!-- COMMENTS:END -->
