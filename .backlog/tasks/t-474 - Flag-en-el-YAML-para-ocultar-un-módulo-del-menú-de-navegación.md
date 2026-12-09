---
id: T-474
title: Flag en el YAML para ocultar un módulo del menú de navegación
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-03T19:49:47Z'
updated_date: '2026-12-05T15:21:20Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
milestone: m-11
dependencies: []
priority: medium
type: feature
ordinal: 347001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el CLI añade al menú lateral una entrada por cada módulo generado, sin excepción. Los módulos que son relaciones de otro módulo y se gestionan desde el detalle del padre aparecen en el menú, aunque no deben tener acceso propio.

Evidencia: `generateFrontNavigation` (packages/cli/src/generator/engine/code-writer/code-writer.ts:947) añade la entrada sin condición; solo recibe `front.outlineIcon` (packages/cli/src/generator/handlers/front.handler.ts:483). Ejemplo: `automation/rules-engine-condition` y `rules-engine-action` son hijos de la regla, generan embed y salen en el menú.

Hecho cuando: un módulo con `front.hideFromNavigation: true` en su YAML no recibe entrada en `{bc}.navigation.ts` al regenerar. Es opcional y su valor por defecto es `false`. Si la entrada ya existe, el CLI no la borra: el fichero de navegación es editable a mano.

Va supervisada: el JSON Schema del YAML vive fuera de este repositorio (`../schema/aurora-2.0.json`) y un worker del despachador no puede tocarlo.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/generator/domain/model.ts
- packages/cli/src/generator/handlers/front.handler.ts
- packages/cli/src/generator/engine/code-writer/code-writer.ts
- packages/cli/test/codegen/frontend/generate-front-navigation.test.ts
- packages/cli/src/templates/monorepo/.claude/skills/catalyst-cli/SKILL.md
- .claude/skills/catalyst-schema/SKILL.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un módulo con `front.hideFromNavigation: true` no recibe entrada en `{bc}.navigation.ts` al ejecutar `catalyst generate`
- [x] #2 Un módulo sin el flag, o con `false`, mantiene el comportamiento actual (entrada añadida y backfill de permisos)
- [x] #3 Una entrada que ya existe en `{bc}.navigation.ts` no se borra al activar el flag
- [x] #4 El JSON Schema del YAML (`../schema/aurora-2.0.json`) acepta `front.hideFromNavigation` como boolean opcional
- [x] #5 Test en `generate-front-navigation.test.ts` que falla si se elimina la condición del flag
- [x] #6 La skill `catalyst-schema` documenta el flag
- [x] #7 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de criterios (commit 49b6ad98b, rama task/T-474):
- #1 y #3: code-writer.ts:957 `if (hideFromNavigation) return;` antes de leer o escribir el fichero; front.handler.ts:489 pasa `schema.front?.hideFromNavigation`.
- #2: sin el flag o con false sigue el flujo actual; test generate-front-navigation.test.ts:399-411.
- #4: aurora-2.0.json (repo schema, rama feat/front-hide-from-navigation, commit 1d813b1): `hideFromNavigation` boolean, default false, no requerido.
- #5: bloque (10) de generate-front-navigation.test.ts:365-388; con la condición eliminada fallan 2 tests (comprobado).
- #6: catalyst-schema/SKILL.md:230-232 y front-presentation.md:81-92; también catalyst-cli/SKILL.md:74 y :360.
- #7: sin cambios — no existe blueprint/cli (sin processes.yaml ni reglas de negocio).
- Tests: pnpm --dir packages/cli test → 5418 passing, 0 failing; lint exit 0.
- Revisión: judgment-day (un juez) sin hallazgos graves; conformidad 1-6 presente.
- #8 pendiente por decisión del usuario: la PR de docs se hace tras la fusión (modo B de catalyst-docs-from-spec); la guía afectada es configure-a-frontend-module.md.

PR: aurorajs-ai/catalyst#827; JSON Schema: aurorajs-ai/schema#18. DoD #2: Prettier no está instalado en packages/cli y los cuatro ficheros TS ya divergían de Prettier en main (cientos de líneas); el diff no se reformateó.

#8 actualizada: aurorajs-ai/docs#32 (guía configure-a-frontend-module paso 9 y enlace en embed-mode, EN y ES; pnpm build y check:links en verde).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #827
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-05T15:21:20Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
