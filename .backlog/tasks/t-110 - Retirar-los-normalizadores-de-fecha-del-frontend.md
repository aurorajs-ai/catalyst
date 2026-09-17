---
id: T-110
title: Retirar los normalizadores de fecha del frontend
status: In Progress
assignee: []
created_date: '2026-09-17 08:42'
updated_date: '2026-09-17 10:21'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
milestone: m-10
dependencies: []
references:
  - T-103
  - 'https://github.com/avvale/aurora-catalyst/pull/241'
priority: medium
type: chore
ordinal: 101500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `toWireDate` y `formatIsoDate` normalizan en el frontend un valor que el backend ya entrega con la forma correcta. Desde T-103, una propiedad `type: date` vive en una columna `date` de Postgres y Drizzle la devuelve como `YYYY-MM-DD`. El normalizador quedó como defensa frente a datos de terceros, y hay que decidir si esa defensa sigue justificada o es código muerto que engaña al siguiente lector.

Evidencia: T-103 (PR #241) lo declaró pendiente de forma explícita. Los normalizadores viven en `frontend/src/@aurora/lib/to-wire-date.ts` y `format-iso-date.ts`, y las plantillas del generador los cablean en cada formulario (`__module_name__-form.component.ts.eta` y su gemela `-form-embed`).

Hecho cuando: los formularios generados siembran su modelo sin normalizador cuando el campo ya llega con la forma del contrato, o el código documenta con una medición por qué la defensa sigue siendo necesaria.

Test command: pnpm cli:test

Files to touch:
- frontend/src/@aurora/lib/to-wire-date.ts
- frontend/src/@aurora/lib/format-iso-date.ts
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/
- packages/cli/src/templates/frontend/application/src/@aurora/lib/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una medición decide, por cada normalizador, si el dato puede llegar hoy con una forma distinta a la del contrato: qué fuente lo produce y por qué camino entra
- [ ] #2 Los formularios generados y los vivos quedan alineados con esa decisión: sin normalizador donde no hace falta, o con un comentario que cite la medición donde sí
- [ ] #3 Las plantillas `.eta` y sus gemelas del scaffold quedan idénticas entre sí
- [ ] #4 `pnpm cli:test` y la compilación del frontend pasan
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-17 10:21
---
Dependencia de conocimiento con T-111, no declarable porque el alcance de esta tarea ya está congelado. El criterio 1 pide decidir qué fuente produce un dato con forma distinta a la del contrato y por qué camino entra. T-111 inventaría justo esas escrituras que esquivan ApplySchema. Conviene tener su inventario antes de concluir que la defensa sobra. Además T-106, T-109, T-108 y T-107 dependen ahora de esta tarea porque tocan las mismas dos plantillas de formulario y el mismo árbol generado.
---
<!-- COMMENTS:END -->
