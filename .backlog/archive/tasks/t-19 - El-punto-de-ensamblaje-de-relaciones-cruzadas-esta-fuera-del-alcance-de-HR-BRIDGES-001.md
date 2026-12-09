---
id: T-19
title: >-
  El punto de ensamblaje de relaciones cruzadas esta fuera del alcance de
  HR-BRIDGES-001
status: Done
assignee: []
created_date: '2026-09-08 16:35'
updated_date: '2026-09-13 15:15'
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
ordinal: 58500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
HR-BRIDGES-001 (`blueprint/harness-rules/bridges.md`, `active`, `blocking`) exige que toda dependencia cruzada entre bounded contexts se materialice bajo `backend/src/@bridges/<bc>/`. Su enforcement de ESLint (`backend/eslint.config.mjs:54-93`) apunta a `files: ['src/@app/**/*.ts']`, y sus `paths` a `backend/src/@bridges/**`.

`backend/src/@config/drizzle/aurora-drizzle-schema.ts` no cae en NINGUNO de los dos. Ahí vive `crossBcRelations`, que es literalmente el punto donde una relacion cruza de contexto en la capa de persistencia. **No esta exento: la regla simplemente no le llega.** Sin gobierno por accidente, no por decision.

Hallado por la investigacion de campo de la exploracion de T-4 (2026-09-08). Es PREVIO al cambio `generate-cross-bc-drizzle-relations`, y ese cambio no lo puede arreglar: las reglas de artefacto de OpenSpec prohiben que una propuesta ordinaria modifique una Harness Rule o programe trabajo de HR para despues del archivado. Una HR se cambia solo por su propio cambio deliberado, derogandola y creando un identificador nuevo.

Por eso esto es una tarea aparte, y por eso NO depende del cambio: la laguna existe con el bloque escrito a mano y seguira existiendo con el generado. Lo que cambia es que, tras `generate-cross-bc-drizzle-relations`, el punto de ensamblaje pasa a ser propiedad del generador, asi que conviene decidir si la regla debe alcanzarlo antes o despues.

Ojo con el alcance: extender un `glob` no es lo mismo que ampliar el enunciado de la regla. Si el enunciado de HR-BRIDGES-001 tiene que admitir el punto de ensamblaje como excepcion nombrada, eso es una derogacion con identificador nuevo, no una edicion. Decidir cual de las dos aplica es parte de la tarea.

Test command: pnpm test:catalog

Files to touch:
- blueprint/harness-rules/bridges.md
- backend/eslint.config.mjs
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Se decide, con razon escrita, si HR-BRIDGES-001 extiende su alcance al punto de ensamblaje o si hace falta una derogacion con identificador nuevo
- [x] #2 El fichero que declara las relaciones cruzadas queda cubierto por una regla activa, o su exencion queda declarada de forma explicita
- [x] #3 El enforcement de ESLint coincide con el enunciado de la regla; ninguno de los dos promete mas que el otro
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
Consenso con el supervisor (2026-09-13), opción B mínima:
1. Derogar HR-BRIDGES-001 y crear HR-BRIDGES-002 en blueprint/harness-rules/bridges.md. Se conserva el núcleo (casos 1-4 y la aclaración de tools).
2. Excepciones con nombre: E1 (un *.field-schema.ts de domain/ importa solo el domain/ de otro BC) y E2 (solo @config/drizzle/aurora-drizzle-schema.ts declara relaciones cruzadas e importa solo <bc>.relations). Supuesto: una sola base de datos.
3. Sección de enforcement alineada 1:1 con backend/eslint.config.mjs: application/, infrastructure/ y domain/ (fuera de E1) + E1 + E2. Límite explícito: @app/<bc>/shared/** y @api/** no los revisa ESLint; no son exención y la regla no afirma que cumplan.
4. Ciclo de vida mínimo: índices generados, fixture del hook afectado y las 5 rutas del espejo del packager. Sin punteros en otras 3 reglas, sin traducir la 001, sin tareas extra.
5. Medida de base: la variante A (shared/ + @api/) da 20 hallazgos (16 DTO generados + 4 manuales). Quedan fuera de alcance y se reportan tal cual, sin falsear verde.
Prosa nueva de la regla en inglés; claves de metadata y encabezados en español.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia (2026-09-13, rama task/T-19, base a5f144971):
- AC1: HR-BRIDGES-001 derogada con `### Derogación` (motivo: dos afirmaciones falsas frente al código — relaciones cruzadas de persistencia fuera de @bridges sin gobierno, y enforcement por linter que solo cubría application/ e infrastructure/). Sustituta: HR-BRIDGES-002.
- AC2: `aurora-drizzle-schema.ts` queda como excepción E2 con nombre en HR-BRIDGES-002, en `paths` del frontmatter y en `### Implementa`; ESLint lo revisa (sonda P5b DISALLOW, P5a allow).
- AC3: el párrafo "Enforcement mecánico" coincide con el bloque boundaries de backend/eslint.config.mjs y el "Declared limit" nombra lo no revisado (shared/, @api/**, @bridges/**, otros @config/, destinos @api/@bridges, especificadores no literales). Dos revisiones en contexto fresco; la segunda confirmó los 5 hallazgos resueltos y sus 2 cláusulas restantes se corrigieron.
- Sondas antes: solo P1 DISALLOW. Después: P1, P2, P4, P5b, P8 (re-export), P9 (import dinámico) DISALLOW; P3, P5a, P6, P7, P10, P11 allow; src limpio.
- Lint completo con la config real: 2072 ficheros, 0 hallazgos boundaries, 0 fatal.
- Fuera de alcance, sin arreglar ni ocultar: la variante que revisa shared/ y @api/** da 20 hallazgos (16 DTO generados en @api/**/dto + 4 manuales).
- pnpm test:catalog 112/112; hr:validate exit 0; audit exit 2 igual que la base (sin avisos nuevos; HR-BRIDGES-001 sale de zombis); inject-prompt-context.test.ts 33/33; Prettier OK en backend/eslint.config.mjs; hr:lint-barrels no aplica (diff sin .ts gobernados); espejo: 5 rutas idénticas salvo generatedAt, monorepo-mirror-artifacts.test.mjs 25/25.

PR abierta: https://github.com/avvale/aurora-catalyst/pull/172 (commit 7cd99eb74). La tarea sigue In Progress hasta el merge; el merge y la limpieza del worktree quedan pendientes de confirmación humana.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-13 15:12
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Cerrada tras el merge de la PR #172 (merge 222b5ec15 en main, head 7cd99eb74, 3 checks en verde).
- HR-BRIDGES-001 derogada; HR-BRIDGES-002 activa en blueprint/harness-rules/bridges.md, con E1 (field-schemas), E2 (aurora-drizzle-schema.ts) y el enforcement de ESLint alineado con un límite declarado (shared/, @api/**, @bridges/**, otros @config/).
- Índices, fixture del hook y espejo del packager integrados en origin/main (espejo idéntico salvo generatedAt).
- OpenSpec, archive y spec sync: no aplican (path:direct, sin change). Business-rules promote: no aplica.
- Fuera de alcance, sin tarea por decisión del supervisor: 20 imports cruzados en shared/ y @api/** (16 DTO generados + 4 manuales).
- Limpieza: worktree retirado sin --force tras guardar fuera un parche de los 2 ficheros dist regenerados por el prepare de pnpm install (sha256 82d30f2e…); rama remota borrada por GitHub y rama local borrada tras verificar 0 commits fuera de origin/main.
<!-- SECTION:FINAL_SUMMARY:END -->
