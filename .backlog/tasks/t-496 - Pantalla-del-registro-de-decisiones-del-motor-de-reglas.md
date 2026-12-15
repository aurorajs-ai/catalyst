---
id: T-496
title: Pantalla del registro de decisiones del motor de reglas
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-14T18:31:05Z'
updated_date: '2026-12-15T07:58:54Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:automation
milestone: m-17
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/854
  - https://github.com/aurorajs-ai/docs/pull/42
documentation:
  - >-
    openspec/changes/archive/2026-12-14-add-rules-engine-decision-record/proposal.md
priority: medium
type: feature
ordinal: 369001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el registro de decisiones del motor (T-494) solo se ve en la línea de tiempo de la factura de BPP. Para cualquier otra entidad, o para buscar entre todas las decisiones, hay que usar la API o la base de datos: no hay pantalla en `automation`.
Evidencia: blueprint/automation/rules-engine-decision.module.yaml excluye la operación `ui` (excludedOperations); frontend/src/app/domains/admin/apps/automation/ no tiene carpeta rules-engine-decision. Precedente de la misma forma: state-machine-history (solo lectura, con pantalla). La documentación técnica (docs PR #42) dice hoy «no browse screen».
Hecho cuando: un usuario con permiso abre en `automation` la lista de decisiones, la filtra por entidad e item, y en el detalle lee los hechos y el «por qué» de cada regla y sus acciones.

Al diseñar: la línea de tiempo de BPP ya pinta reglas, condiciones y acciones de una decisión; decidir si se extrae a un componente compartido (posible artefacto nuevo, Architectural Artifact Gate) o se pinta aparte.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/automation/rules-engine-decision/**/*.spec.ts --watch=false

Files to touch:
- blueprint/automation/rules-engine-decision.module.yaml
- blueprint/automation/manual/
- frontend/src/app/domains/admin/apps/automation/rules-engine-decision/
- frontend/src/app/domains/admin/apps/automation/automation.routes.ts
- frontend/src/app/domains/admin/apps/automation/automation.navigation.ts
- frontend/src/app/domains/admin/apps/automation/automation.types.ts
- frontend/public/i18n/automation/en.json
- frontend/public/i18n/automation/es.json
- openspec/changes/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La lista de decisiones en `automation` muestra fecha, entidad, item, cuenta y reglas cumplidas, y se filtra por entidad e item
- [x] #2 El detalle de una decisión muestra los hechos del paso y cada regla evaluada (cumplida o no) con sus condiciones (operando, hecho, resultado) y sus acciones (estado, error)
- [x] #3 La pantalla es solo de lectura; la navegación exige `automation.rulesEngineDecision.access` y los datos exigen `automation.rulesEngineDecision.get` en el backend
- [x] #4 Procesos y reglas de negocio de `automation` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios
- [x] #5 Manual de `automation` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — actualizado rules-engine-decision (en, es)
- [x] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — actualizada en PR de docs posterior a la fusión (concepts/backend/rules-engine.md, en y es)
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
Evidencia de los criterios (rama task/T-496, cambio OpenSpec add-rules-engine-decision-screen):
- #1: rules-engine-decision.columns.ts (fecha, entidad, item, cuenta, reglas cumplidas); filtro de entidad por relación y filtro exacto de item en rules-engine-decision.derive.ts (restrictItemIdFilterToExactMatch). Tests: columns.spec, derive.spec, list.spec. Comprobado en el navegador con 3 decisiones reales.
- #2: rules-engine-decision-detail.component.ts + projectFacts/projectRules. Tests: detail.component.spec (hechos, reglas cumplidas y no cumplidas, condiciones, acciones con estado y error, marca de parada).
- #3: entrada de navegación con automation.rulesEngineDecision.access; backend con @Auth('automation.rulesEngineDecision.get') sin cambios; el detail.spec comprueba que no hay botones ni formularios. Texto del criterio reformulado en explore (decisión del humano).
- #4: /processes:check y /business-rules:check — sin cambios (BR-AUTOMATION-RULES-ENGINE-035 se mantiene).
- #5: capítulo blueprint/automation/manual/{en,es}/rules-engine-decision.md, revisado contra el código; pnpm manual:compile verde.
- #6: única frase afectada en el repo docs: src/content/docs/{en,es}/concepts/backend/rules-engine.md:101 («no screen»). Se actualiza en una PR de docs después de fusionar esta.
- Verificación: conformidad con la spec (6 requisitos, 16 escenarios) y judgment-day con un juez: APROBADO sin hallazgos. 63 tests del módulo y 553 del packager en verde. Después del juicio: miga de pan del detalle traducida al recargar (TDD) y maquetación del detalle alineada con listContainerClass.

PR: https://github.com/aurorajs-ai/catalyst/pull/858

Tras archivar add-rules-engine-decision-screen: /business-rules:promote — sin cambios (la propuesta solo declara «mantiene» BR-AUTOMATION-RULES-ENGINE-035). PR #858 fusionada el 2026-12-14.

Documentación técnica (AC #6): PR aurorajs-ai/docs#45.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #858

Verificado por el humano en el navegador: sin automation.rulesEngineDecision.access, la entrada «Decisiones» no aparece en el menú.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-14T23:24:02Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
