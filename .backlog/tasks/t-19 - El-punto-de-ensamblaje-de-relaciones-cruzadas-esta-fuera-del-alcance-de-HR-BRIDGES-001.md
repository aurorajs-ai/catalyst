---
id: T-19
title: >-
  El punto de ensamblaje de relaciones cruzadas esta fuera del alcance de
  HR-BRIDGES-001
status: In Progress
assignee: []
created_date: '2026-09-08 16:35'
updated_date: '2026-09-13 14:28'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-1
dependencies: []
references:
  - T-4
priority: medium
type: chore
ordinal: 20937.5
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
HR-BRIDGES-001 (`cliter/harness-rules/bridges.md`, `active`, `blocking`) exige que toda dependencia cruzada entre bounded contexts se materialice bajo `backend/src/@bridges/<bc>/`. Su enforcement de ESLint (`backend/eslint.config.mjs:54-93`) apunta a `files: ['src/@app/**/*.ts']`, y sus `paths` a `backend/src/@bridges/**`.

`backend/src/@config/drizzle/aurora-drizzle-schema.ts` no cae en NINGUNO de los dos. Ahí vive `crossBcRelations`, que es literalmente el punto donde una relacion cruza de contexto en la capa de persistencia. **No esta exento: la regla simplemente no le llega.** Sin gobierno por accidente, no por decision.

Hallado por la investigacion de campo de la exploracion de T-4 (2026-09-08). Es PREVIO al cambio `generate-cross-bc-drizzle-relations`, y ese cambio no lo puede arreglar: las reglas de artefacto de OpenSpec prohiben que una propuesta ordinaria modifique una Harness Rule o programe trabajo de HR para despues del archivado. Una HR se cambia solo por su propio cambio deliberado, derogandola y creando un identificador nuevo.

Por eso esto es una tarea aparte, y por eso NO depende del cambio: la laguna existe con el bloque escrito a mano y seguira existiendo con el generado. Lo que cambia es que, tras `generate-cross-bc-drizzle-relations`, el punto de ensamblaje pasa a ser propiedad del generador, asi que conviene decidir si la regla debe alcanzarlo antes o despues.

Ojo con el alcance: extender un `glob` no es lo mismo que ampliar el enunciado de la regla. Si el enunciado de HR-BRIDGES-001 tiene que admitir el punto de ensamblaje como excepcion nombrada, eso es una derogacion con identificador nuevo, no una edicion. Decidir cual de las dos aplica es parte de la tarea.

Test command: pnpm test:catalog

Files to touch:
- cliter/harness-rules/bridges.md
- backend/eslint.config.mjs
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Se decide, con razon escrita, si HR-BRIDGES-001 extiende su alcance al punto de ensamblaje o si hace falta una derogacion con identificador nuevo
- [ ] #2 El fichero que declara las relaciones cruzadas queda cubierto por una regla activa, o su exencion queda declarada de forma explicita
- [ ] #3 El enforcement de ESLint coincide con el enunciado de la regla; ninguno de los dos promete mas que el otro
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
Consenso con el supervisor (2026-09-13), opción B mínima:
1. Derogar HR-BRIDGES-001 y crear HR-BRIDGES-002 en cliter/harness-rules/bridges.md. Se conserva el núcleo (casos 1-4 y la aclaración de tools).
2. Excepciones con nombre: E1 (un *.field-schema.ts de domain/ importa solo el domain/ de otro BC) y E2 (solo @config/drizzle/aurora-drizzle-schema.ts declara relaciones cruzadas e importa solo <bc>.relations). Supuesto: una sola base de datos.
3. Sección de enforcement alineada 1:1 con backend/eslint.config.mjs: application/, infrastructure/ y domain/ (fuera de E1) + E1 + E2. Límite explícito: @app/<bc>/shared/** y @api/** no los revisa ESLint; no son exención y la regla no afirma que cumplan.
4. Ciclo de vida mínimo: índices generados, fixture del hook afectado y las 5 rutas del espejo del packager. Sin punteros en otras 3 reglas, sin traducir la 001, sin tareas extra.
5. Medida de base: la variante A (shared/ + @api/) da 20 hallazgos (16 DTO generados + 4 manuales). Quedan fuera de alcance y se reportan tal cual, sin falsear verde.
Prosa nueva de la regla en inglés; claves de metadata y encabezados en español.
<!-- SECTION:PLAN:END -->
