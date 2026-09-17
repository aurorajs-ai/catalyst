---
id: T-114
title: Medir si toWireDateTime también sobra
status: In Progress
assignee: []
created_date: '2026-09-17 12:19'
updated_date: '2026-09-17 23:29'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
  - 'mode:supervised'
milestone: m-10
dependencies:
  - T-110
  - T-108
references:
  - T-110
  - 'https://github.com/avvale/aurora-catalyst/pull/242'
  - 'https://github.com/avvale/aurora-catalyst/pull/244'
priority: low
type: chore
ordinal: 103500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `toWireDateTime` sobrevivió a T-110 porque una propiedad `dateTime` llega al navegador como texto crudo de Postgres (`2026-08-30 22:00:00+00`). Pero que llegue así no prueba que el helper haga falta. Nadie ha medido qué se rompe sin él, y el árbol conserva código cuya razón de ser no está probada — justo lo que T-110 venía a corregir.

Evidencia: tres eslabones medidos en T-110 (PR #242) apuntan a que puede ser prescindible. El `valueAsDate` del picker hace `new Date(iso)` y parsea las dos formas (`frontend/src/@aurora/components/datetime-picker/datetime-picker.component.ts:111`, con su JSDoc en :104-109). Su `commit()` reescribe el modelo con `local.toISOString()` en cuanto el usuario toca el control (:207). Y al persistir, `DateTimeTypeHandler.sanitize()` hace `new Date(value).toISOString()` en el servidor, cableado por `@ApplySchema` en todos los handlers generados de create y update (`packages/core-back/src/modules/type-handlers/handlers/datetime.type-handler.ts:37-47`). Leer código no basta para cerrarlo: hay que ejecutar el escenario.

Hecho cuando: una medición ejecutada en el navegador decide si el helper se retira o se conserva, y el árbol queda coherente con esa decisión.

Test command: pnpm cli:test

Files to touch:
- frontend/src/@aurora/lib/to-wire-date.ts
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/
- packages/cli/src/templates/frontend/application/src/@aurora/lib/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una medición EJECUTADA en el navegador, no una lectura de código, decide si toWireDateTime hace falta: se edita un campo dateTime en un formulario real sin el helper y se registra qué valor se persiste, en los dos caminos (el usuario toca el control y el usuario no lo toca)
- [ ] #2 Si la medición dice que sobra, se retira de la librería, de las dos plantillas .eta y de los formularios vivos, y el gemelo del scaffold se regenera con el packager
- [ ] #3 Si la medición dice que hace falta, el comentario del helper cita esa medición concreta y no una deducción sobre lo que exige el backend
- [ ] #4 pnpm cli:test y la compilación del frontend pasan
- [ ] #5 Si toWireDateTime se retira, la fila Form model seed de la tabla How a date value travels en .claude/skills/catalyst-schema/types-reference.md se actualiza en el mismo cambio, y el espejo del scaffold se regenera al final
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
