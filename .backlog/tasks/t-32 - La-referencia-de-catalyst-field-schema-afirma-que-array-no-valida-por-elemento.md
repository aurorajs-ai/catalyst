---
id: T-32
title: La referencia de catalyst-field-schema afirma que array no valida por elemento
status: Done
assignee: []
created_date: '2026-09-09 17:20'
updated_date: '2026-09-12 12:56'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:framework'
dependencies: []
references:
  - T-29
priority: medium
type: docs
ordinal: 16625
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
La linea 119 de backend/.claude/skills/catalyst-field-schema/references/field-schema-and-decorators.md dice: "array | JS array; no per-element validation unless rules declares one." Desde T-29 (PR #122) es falso. ArrayTypeHandler rechaza siempre un elemento null o undefined, sin que rules declare nada. Verificado el 2026-09-09 leyendo el fichero y el handler.

Una documentacion que miente sobre una validacion es peor que no tenerla: el proximo lector, humano o IA, decide con ella.

Ojo con el gemelo. El mismo fichero existe en packages/cli/src/templates/backend/application/.claude/skills/catalyst-field-schema/references/, y NO se edita a mano: lo escribe el packager, que espeja backend/. Se corrige el original y se regenera el espejo. Un worker no puede escribir en packages/cli, pero el cierre del dispatcher regenera el espejo por su cuenta cuando el diff toca una raiz espejada.

Artefactos nuevos permitidos: ninguno.

Test command: pnpm test:packager

Files to touch:
- backend/.claude/skills/catalyst-field-schema/references/field-schema-and-decorators.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La tabla de tipos describe la validacion real de array: el elemento nulo se rechaza siempre, y rules solo anade comprobaciones adicionales como minLength
- [x] #2 El gemelo de packages/cli queda regenerado por el packager, nunca editado a mano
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
2026-09-12: fila array de field-schema-and-decorators.md corregida (rechazo incondicional de elemento null con índice; rules.minLength solo añade mínimo; tipo del elemento no validado), verificado contra array.type-handler.ts. Gemelo regenerado por scripts/packager/publish.mjs, byte-idéntico. pnpm test:packager 220/220. Commit 1adc0a67 en task/T-32.

PR: https://github.com/avvale/aurora-catalyst/pull/162
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-12 12:56
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
