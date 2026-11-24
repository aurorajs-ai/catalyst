---
id: T-110
title: Retirar los normalizadores de fecha del frontend
status: Done
assignee: []
created_date: '2026-09-17 08:42'
updated_date: '2026-09-17 13:11'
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
  - 'https://github.com/avvale/aurora-catalyst/pull/242'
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
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Medicion (AC#1). El escalar GraphQLISODateTime no serializa: declarado en core.graphql:8 sin implementacion, resolvers registra solo JSON, y los unicos @Scalar del proyecto son Any, Upload y JSON. Sin setTypeParser en backend/src ni core-back. Resultado por tipo: date llega como 2026-08-01, ya la forma del contrato, asi que toWireDate era la funcion identidad. dateTime llega como 2026-08-30 22:00:00+00, medido en vivo con un SELECT de solo lectura via Drizzle sobre production_planning_production_order_position. formatIsoDate no es un normalizador sino un formateador de presentacion, y por eso queda intacto.

Alineacion (AC#2). Retirado toWireDate de las dos plantillas .eta y de los 9 formularios vivos, 18 sitios de siembra. El comentario de toWireDateTime cita el mecanismo medido y no afirma nada sobre lo que exige el lado de escritura.

Gemelos (AC#3). diff byte a byte entre frontend/src/@aurora/lib/to-wire-date.ts y .spec.ts y sus homonimos del scaffold: sin diferencia. El espejo se regenera con scripts/packager/publish.mjs, nunca a mano.

Verificacion (AC#4). pnpm cli:test 2907 passing 0 failing. pnpm front:build exit 0 sin errores. pnpm front:test 1959 tests. pnpm test:packager 225/225. prettier --check limpio sobre los 9 componentes. pnpm br:validate 0 errores.

Puertas. Conformidad de spec en contexto fresco: CONFORMS. judgment-day con dos jueces ciegos: 7 hallazgos verificados y corregidos, mas 5 en la re-judicatura. code-review high: 4 hallazgos, uno grave que habria tumbado la puerta de deriva del CLI por un espejo sin regenerar tras br:generate.

Pendientes deliberados. Uno: medir si toWireDateTime tambien sobra. El picker parsea el texto crudo y el backend lo normaliza al escribir, asi que su necesidad no esta probada; exige ejecutar el escenario en el navegador. Dos: auditar nueve punteros rotos de la seccion Implementa en blueprint/biller/business-rules/device.md, anteriores a este cambio.

## Registro de ejecución

- **Modo:** supervisada — `tier:complex` con `path:sdd`, y el criterio 1 exige una medición en vivo contra la base de datos que ningún carril del despachador puede decidir por sí solo
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 8 — tipo: otra
- **Fallos de entorno:** cuota
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #242
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-17 10:21
---
Dependencia de conocimiento con T-111, no declarable porque el alcance de esta tarea ya está congelado. El criterio 1 pide decidir qué fuente produce un dato con forma distinta a la del contrato y por qué camino entra. T-111 inventaría justo esas escrituras que esquivan ApplySchema. Conviene tener su inventario antes de concluir que la defensa sobra. Además T-106, T-109, T-108 y T-107 dependen ahora de esta tarea porque tocan las mismas dos plantillas de formulario y el mismo árbol generado.
---

created: 2026-09-17 12:17
---
Respuesta a la objecion del comentario 1. El inventario de T-111 no cambia la conclusion del criterio 1 para el tipo date, y la razon es el tipo de la columna, no la capa de aplicacion. Una escritura que esquiva ApplySchema sigue insertando en una columna Postgres de tipo date, que solo admite una fecha valida y siempre se lee como YYYY-MM-DD. La garantia la da el motor, no el decorador. Verificado: las 22 propiedades type date del proyecto mapean a date(col, mode string) y la migracion 20260916230702_date-columns-to-real-date convirtio las 22 en base de datos. Por eso toWireDate era la funcion identidad para cualquier origen de escritura, no solo para los que pasan por ApplySchema. La objecion si aplicaria a una columna varchar que guardase fechas como texto libre, que no es el caso desde T-103.
---

created: 2026-09-17 13:11
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Retirado `toWireDate`, que era la funcion identidad para su entrada real. Una medicion de la cadena completa lo demostro: el escalar GraphQLISODateTime no serializa, asi que una propiedad `date` llega al navegador como `2026-08-01`, ya con la forma del contrato. `toWireDateTime` se conserva porque una propiedad `dateTime` llega como `2026-08-30 22:00:00+00`, medido en vivo. `formatIsoDate` queda intacto: es un formateador de presentacion, no un normalizador, y la premisa de la tarea no le aplicaba.

Alcance: dos plantillas .eta, 9 formularios generados vivos con 18 sitios de siembra, la libreria y su gemelo del scaffold, y los punteros de BR-BILLER-001.

Verificacion: pnpm cli:test 2907 passing, pnpm front:build exit 0, pnpm front:test 1959 tests, pnpm test:packager 225/225, prettier limpio, br:validate sin errores. Puertas: conformidad de spec CONFORMS, judgment-day con dos jueces mas re-judicatura, y code-review high. Este ultimo caza el fallo mas serio: el espejo del CLI regenerado antes de br:generate habria tumbado la puerta de deriva en CI.

PR: https://github.com/avvale/aurora-catalyst/pull/242

Dos pendientes deliberados, cada uno con su tarea: medir si toWireDateTime tambien sobra, y auditar nueve punteros rotos de blueprint/biller/business-rules/device.md.
<!-- SECTION:FINAL_SUMMARY:END -->
