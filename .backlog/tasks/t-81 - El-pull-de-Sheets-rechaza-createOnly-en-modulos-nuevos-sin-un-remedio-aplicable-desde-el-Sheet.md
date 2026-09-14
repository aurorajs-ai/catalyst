---
id: T-81
title: 'Desde el Sheet, un modulo nuevo no puede conservar createOnly'
status: In Progress
assignee: []
created_date: '2026-09-14 10:06'
updated_date: '2026-09-14 22:04'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
milestone: m-8
dependencies: []
references:
  - T-27
priority: low
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `readModuleSheet` valida el esquema final con las reglas del loader y toma `excludedOperations` solo del YAML que ya existe. Un modulo NUEVO (sin YAML) o un pivot que solo existe en el Sheet no tienen `excludedOperations`, asi que cualquier fila con `createOnly` se rechaza siempre. El remedio que se muestra ("add upsert to excludedOperations") no se puede aplicar desde el Sheet, y el mensaje presenta el nombre del Sheet como si fuera un fichero ('YAML schema error in "widget"'), con la ruta '/widget.code' porque el contexto acotado esta vacio. Hay salida (desmarcar createOnly, hacer pull, editar el YAML y volver a marcar), pero es torpe.

Evidencia: ronda 8 de judgment-day sobre T-27, los dos jueces (uno lo califica WARNING real y el otro SUGGESTION). `sheet-to-yaml.ts:251-263` (esquema de modulo nuevo sin excludedOperations), `:300-306` (llamada a validatePropertyFlags), `:885-894` (AuroraPivot sin excludedOperations). En la misma ronda: faltan tests de que las filas de pivot descartadas no bloquean el pull, de que se respeta el excludedOperations de un pivot existente y de que validatePropertyFlags no muta el esquema (clon); y hay dos comentarios falsos en `sheet-to-yaml.test.ts:135` y `:393`.

Hecho cuando: un pull de modulo nuevo con createOnly da un mensaje que el autor puede seguir, y los tres comportamientos citados tienen un test que falla si se rompen.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/sheets/sync/sheet-to-yaml.ts
- packages/cli/src/generator/domain/schema-loader.ts
- packages/cli/test/sheets/sync/sheet-to-yaml.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un pull de modulo nuevo, o de un pivot que solo existe en el Sheet, con una fila createOnly, termina con un mensaje cuyo remedio el autor puede aplicar, o se acepta si se decide que el pull no debe aplicar esa regla; la decision queda escrita con su motivo
- [ ] #2 El mensaje de rechazo del pull no presenta el nombre del Sheet como fichero ni muestra una ruta con el contexto acotado vacio
- [ ] #3 Hay tests que fallan si se rompen estos comportamientos: las filas de pivot descartadas no bloquean el pull, se respeta el excludedOperations de un pivot existente y validatePropertyFlags no muta el esquema
- [ ] #4 Los comentarios de sheet-to-yaml.test.ts sobre la forma que produce un push y sobre el reemplazo del pivot dicen solo cosas ciertas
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
Precision medida: el mensaje de rechazo ofrece dos remedios, anadir upsert a excludedOperations o quitar el flag. Desde el Sheet solo se puede quitar el flag; conservar createOnly en un modulo nuevo, o en un pivot que solo existe en el Sheet, exige editar un YAML. La descripcion dice que el remedio no se puede aplicar desde el Sheet: vale solo para la primera opcion.
<!-- SECTION:NOTES:END -->
