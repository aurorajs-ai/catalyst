---
id: T-474
title: Flag en el YAML para ocultar un módulo del menú de navegación
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-03T19:49:47Z'
updated_date: '2026-12-05T09:10:03Z'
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
- [ ] #1 Un módulo con `front.hideFromNavigation: true` no recibe entrada en `{bc}.navigation.ts` al ejecutar `catalyst generate`
- [ ] #2 Un módulo sin el flag, o con `false`, mantiene el comportamiento actual (entrada añadida y backfill de permisos)
- [ ] #3 Una entrada que ya existe en `{bc}.navigation.ts` no se borra al activar el flag
- [ ] #4 El JSON Schema del YAML (`../schema/aurora-2.0.json`) acepta `front.hideFromNavigation` como boolean opcional
- [ ] #5 Test en `generate-front-navigation.test.ts` que falla si se elimina la condición del flag
- [ ] #6 La skill `catalyst-schema` documenta el flag
- [ ] #7 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
