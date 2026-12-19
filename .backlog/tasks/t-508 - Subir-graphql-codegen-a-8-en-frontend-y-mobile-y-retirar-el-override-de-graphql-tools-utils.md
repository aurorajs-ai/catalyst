---
id: T-508
title: >-
  Subir @graphql-codegen a 8 en frontend y mobile y retirar el override de
  @graphql-tools/utils
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-19T09:53:02Z'
updated_date: '2026-12-19T16:16:42Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:frontend
dependencies:
  - T-504
references:
  - https://github.com/aurorajs-ai/catalyst/pull/901
  - https://github.com/aurorajs-ai/catalyst/pull/908
priority: medium
type: chore
ordinal: 380001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: frontend y mobile usan @graphql-codegen 6 (cli) y 5 (plugins typescript), que resuelven @graphql-tools/utils 11, con dos alertas altas. T-504 las tapó con un override en pnpm-workspace.yaml; el override debe desaparecer con la migración.

Evidencia: medido en T-504 (PR #901) al subir a cli ^8.0.0, typescript ^7.0.2 y typescript-operations ^7.0.5: en frontend, graphql:types falla con «Syntax Error: Expected Name, found "}"» al cargar src/**/*.{graphql,widgets}.ts; en mobile genera, pero aurora.types.ts cambia de forma (Exact deja de exportarse y aparecen tipos de input nuevos).

Hecho cuando: los dos proyectos generan con codegen 8, compilan, y el override ya no existe.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/package.json
- mobile/package.json
- pnpm-lock.yaml
- pnpm-workspace.yaml
- frontend/codegen.ts
- mobile/codegen.ts
- frontend/src/app/aurora.types.ts
- mobile/src/app/aurora.types.ts
- scripts/packager/monorepo.test.mjs
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 pnpm graphql:types genera sin errores en frontend y en mobile con @graphql-codegen 8
- [x] #2 El diff de aurora.types.ts está revisado y frontend y mobile compilan
- [x] #3 El override @graphql-tools/utils@<12.0.2 y su comentario ya no están en pnpm-workspace.yaml, y el test del packager no lo espera
- [x] #4 pnpm audit --audit-level high sigue saliendo con 0 en la raíz
- [x] #5 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia (rama task/T-508, PR #908, fusionada el 2026-12-19):
- AC1: pnpm graphql:types genera sin errores en frontend y mobile con @graphql-codegen/cli 8.0.0, typescript 7.0.2 y typescript-operations 7.0.5. Causa del fallo medido en T-504: queue.graphql.ts interpolaba texto dentro de las selecciones; codegen 8 activa noSilentErrors y codegen 6 lo ignoraba en silencio. Ahora usa fragmentos GraphQL reales.
- AC2: diff revisado por nombres exportados. Frontend: solo desaparecen Exact, MakeOptional, MakeMaybe y MakeEmpty (sin usos); 36 tipos nuevos, todos de QueueManager. Los tipos de las operaciones pasan a aurora.operations.ts (decisión del owner: typescript-operations 7 duplicaba enums e inputs junto al plugin typescript); aurora.types.ts lo reexporta. Mobile: solo typescript-operations con enumType native. tsc app y spec sin errores en frontend; tsc app sin errores en mobile; ng build del frontend correcto.
- AC3: override y comentario retirados de pnpm-workspace.yaml y de las dos plantillas del CLI; monorepo.test.mjs ya no lo espera (617 tests ok).
- AC4: pnpm audit --audit-level high en la raíz = exit 0.
- AC5: pendiente tras el merge (catalyst-docs-from-spec).
- Verificación: frontend 4849, mobile 350, CLI 5784, packager 617, peer-singleton ok; judgment-day (1 juez, 2 rondas) APPROVED; /code-review medium: 1 hallazgo verificado y corregido.

## Registro de ejecución

- **Modo:** supervisada — cambia package.json y pnpm-lock.yaml, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #908

- AC5: documentación actualizada — https://github.com/aurorajs-ai/docs/pull/54 (guía de procesos de mobile, en y es: documentos GraphQL válidos con fragmentos reales y entrada de solución de problemas). Revisadas sin cambios: tutorial de acceso a datos GraphQL, concepto de scaffolding de módulos y guía de exclusión de APIs. Verificación: pnpm build (250 páginas), check:links y pnpm test (13) en verde.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-19T16:16:42Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
