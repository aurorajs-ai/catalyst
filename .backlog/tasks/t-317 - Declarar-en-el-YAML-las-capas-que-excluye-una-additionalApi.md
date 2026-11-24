---
id: T-317
title: Declarar en el YAML las capas que excluye una additionalApi
status: Done
assignee: []
created_date: '2026-10-26 11:13'
updated_date: '2026-10-26 18:07'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-19
dependencies: []
references:
  - >-
    .backlog/tasks/t-280 -
    Servir-el-PDF-de-una-factura-enviada-a-la-app-de-BTP-de-ACME.md
  - 'https://github.com/avvale/aurora-catalyst/pull/539'
  - 'https://github.com/avvale/aurora-json-schema/pull/15'
  - 'https://github.com/avvale/aurora-catalyst-docs/pull/5'
priority: high
type: feature
ordinal: 192001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una entrada de additionalApis siempre genera REST, GraphQL (resolver y campo del SDL) y el documento GraphQL del frontend. Una API que solo debe existir por REST (un PDF, un flujo público) no se puede declarar; hay que recortarla a mano y cada regen vuelve a proponer el recorte en .origin.
Evidencia: iam/user forgot-password y reset-password recortados a mano en f07c4f554; las plantillas del SDL (graphql.eta:351-359, 419-427) y del frontend (graphql.ts.eta:383-431) ignoran excludedFiles. T-280 necesita un endpoint solo REST. Aplazado como «J» el 2026-10-04 (T-230).
Hecho cuando: additionalApis[].excludedLayers excluye las capas declaradas en cada punto de emisión, con la misma definición de capas que excludedOperations[].layers en aurora-2.0.json (repo aurora-json-schema, publicada en SchemaStore).

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/
- packages/cli/test/
- blueprint/iam/user.aurora.yaml
- backend/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md
- .claude/skills/catalyst-schema/types-reference.md
- openspec/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 aurora-2.0.json define las capas como una definición reutilizable (array, minItems 1, uniqueItems, enum api|rest|graphql|app|ui); excludedOperations[].layers y additionalApis[].excludedLayers la referencian, con fixtures positivos y negativos
- [x] #2 El CLI omite el controlador, el resolver, el handler, sus entradas en los barrels, el campo del SDL y el documento GraphQL del frontend de cada capa declarada en excludedLayers, con tests
- [x] #3 La guarda de colisión de nombres de operación del frontend ignora las additionalApis que excluyen la capa ui, con tests
- [x] #4 Una capa desconocida en excludedLayers es un error de generación que nombra el módulo y la entrada, con tests
- [x] #5 iam/user declara forgot-password y reset-password con excludedLayers [graphql, ui] y sus resolvers salen de excludedFiles; una regeneración no propone ningún trozo de GraphQL para ellos
- [x] #6 additional-apis-workflow.md (y su copia del espejo) y types-reference.md documentan excludedLayers; la guía exclude-generated-apis de aurora-catalyst-docs también, en inglés y en español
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
Evidencia de los criterios (PR #539, avvale/aurora-json-schema#15, avvale/aurora-catalyst-docs#5):
- #1 aurora-2.0.json: layersDefinition referenciada desde excludedOperations[].layers y additionalApis[].excludedLayers; 1 fixture positivo y 3 negativos; Ajv estricto clasifica bien los 43 fixtures.
- #2 Filtro por capa en file-manager.ts (escritura), barrels @api/@app, SDL y graphql.ts del frontend; tests additional-api-excluded-layers*.test.ts y graphql-fragment-emission.test.ts.
- #3 front.handler.ts usa getAdditionalApi*(…, 'ui') en la guarda; front-handler-operation-name-collision.test.ts:202-222.
- #4 resolveAdditionalApiExcludedLayers lanza el error con módulo y entrada; excluded-operations.test.ts y schema-loader.test.ts:1381-1399.
- #5 blueprint/iam/user.aurora.yaml declara [graphql, ui]; regeneración en sandbox sin resolver ni trozo GraphQL para forgot/reset-password (security-review y conformidad).
- #6 additional-apis-workflow.md y su espejo idénticos; types-reference.md; guía exclude-generated-apis en/es en aurora-catalyst-docs#5.
Verificación: cli:test 4971/0, test:packager 363/363, espejo sin diferencias; conformidad, /security-review, judgment-day (2 jueces + re-juicio) y /code-review high.
Pendiente del dueño: tarea 8.5 (publicar en SchemaStore tras el merge de aurora-json-schema#15).

## Registro de ejecución

- **Modo:** supervisada — tier:complex con cambio del contrato de generación en packages/cli
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** ninguna — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #539
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-26 16:37
---
PR mergeado: tarea completada.
---

created: 2026-10-26 16:49
---
Done escrito a mano revertido a In Progress: la rama task/T-317 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).
---

created: 2026-10-26 18:07
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
