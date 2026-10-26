---
id: T-317
title: Declarar en el YAML las capas que excluye una additionalApi
status: In Progress
assignee: []
created_date: '2026-10-26 11:13'
updated_date: '2026-10-26 11:13'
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
- cliter/iam/user.aurora.yaml
- backend/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md
- .claude/skills/catalyst-schema/types-reference.md
- openspec/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 aurora-2.0.json define las capas como una definición reutilizable (array, minItems 1, uniqueItems, enum api|rest|graphql|app|ui); excludedOperations[].layers y additionalApis[].excludedLayers la referencian, con fixtures positivos y negativos
- [ ] #2 El CLI omite el controlador, el resolver, el handler, sus entradas en los barrels, el campo del SDL y el documento GraphQL del frontend de cada capa declarada en excludedLayers, con tests
- [ ] #3 La guarda de colisión de nombres de operación del frontend ignora las additionalApis que excluyen la capa ui, con tests
- [ ] #4 Una capa desconocida en excludedLayers es un error de generación que nombra el módulo y la entrada, con tests
- [ ] #5 iam/user declara forgot-password y reset-password con excludedLayers [graphql, ui] y sus resolvers salen de excludedFiles; una regeneración no propone ningún trozo de GraphQL para ellos
- [ ] #6 additional-apis-workflow.md (y su copia del espejo) y types-reference.md documentan excludedLayers; la guía exclude-generated-apis de aurora-catalyst-docs también, en inglés y en español
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
