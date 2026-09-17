---
id: T-110
title: Retirar los normalizadores de fecha del frontend
status: In Progress
assignee: []
created_date: '2026-09-17 08:42'
updated_date: '2026-09-17 12:17'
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
- [x] #1 Una medición decide, por cada normalizador, si el dato puede llegar hoy con una forma distinta a la del contrato: qué fuente lo produce y por qué camino entra
- [x] #2 Los formularios generados y los vivos quedan alineados con esa decisión: sin normalizador donde no hace falta, o con un comentario que cite la medición donde sí
- [x] #3 Las plantillas `.eta` y sus gemelas del scaffold quedan idénticas entre sí
- [x] #4 `pnpm cli:test` y la compilación del frontend pasan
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
Medicion (AC#1). El escalar GraphQLISODateTime no serializa: declarado en core.graphql:8 sin implementacion, resolvers registra solo JSON, y los unicos @Scalar del proyecto son Any, Upload y JSON. Sin setTypeParser en backend/src ni core-back. Resultado por tipo: date llega como 2026-08-01, ya la forma del contrato, asi que toWireDate era la funcion identidad. dateTime llega como 2026-08-30 22:00:00+00, medido en vivo con un SELECT de solo lectura via Drizzle sobre production_planning_production_order_position. formatIsoDate no es un normalizador sino un formateador de presentacion, y por eso queda intacto.

Alineacion (AC#2). Retirado toWireDate de las dos plantillas .eta y de los 9 formularios vivos, 18 sitios de siembra. El comentario de toWireDateTime cita el mecanismo medido y no afirma nada sobre lo que exige el lado de escritura.

Gemelos (AC#3). diff byte a byte entre frontend/src/@aurora/lib/to-wire-date.ts y .spec.ts y sus homonimos del scaffold: sin diferencia. El espejo se regenera con scripts/packager/publish.mjs, nunca a mano.

Verificacion (AC#4). pnpm cli:test 2907 passing 0 failing. pnpm front:build exit 0 sin errores. pnpm front:test 1959 tests. pnpm test:packager 225/225. prettier --check limpio sobre los 9 componentes. pnpm br:validate 0 errores.

Puertas. Conformidad de spec en contexto fresco: CONFORMS. judgment-day con dos jueces ciegos: 7 hallazgos verificados y corregidos, mas 5 en la re-judicatura. code-review high: 4 hallazgos, uno grave que habria tumbado la puerta de deriva del CLI por un espejo sin regenerar tras br:generate.

Pendientes deliberados. Uno: medir si toWireDateTime tambien sobra. El picker parsea el texto crudo y el backend lo normaliza al escribir, asi que su necesidad no esta probada; exige ejecutar el escenario en el navegador. Dos: auditar nueve punteros rotos de la seccion Implementa en cliter/biller/business-rules/device.md, anteriores a este cambio.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-17 10:21
---
Dependencia de conocimiento con T-111, no declarable porque el alcance de esta tarea ya está congelado. El criterio 1 pide decidir qué fuente produce un dato con forma distinta a la del contrato y por qué camino entra. T-111 inventaría justo esas escrituras que esquivan ApplySchema. Conviene tener su inventario antes de concluir que la defensa sobra. Además T-106, T-109, T-108 y T-107 dependen ahora de esta tarea porque tocan las mismas dos plantillas de formulario y el mismo árbol generado.
---
<!-- COMMENTS:END -->
