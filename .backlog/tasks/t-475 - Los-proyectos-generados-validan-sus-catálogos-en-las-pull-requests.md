---
id: T-475
title: Los proyectos generados validan sus catálogos en las pull requests
status: To Do
assignee: []
created_date: '2026-12-03T20:16:03Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
references:
  - https://github.com/syscover/tradichem-pp-aurora/pull/38
  - https://github.com/syscover/tradichem-pp-aurora/pull/41
  - .github/workflows/business-rules-check.yml
priority: high
type: enhancement
ordinal: 348001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un proyecto generado por el CLI no valida sus catálogos (reglas de negocio, procesos, manual) en CI. La plantilla del monorepo solo trae backlog-graph.yml (push a main) y la del pipeline solo deploy.yml (push a environments/**); ninguna se ejecuta en pull_request. La única protección es el pre-commit de Husky, que no ejecuta processes:validate ni manual:compile y no bloquea con avisos.
Evidencia: tradichem (syscover/tradichem-pp-aurora), 2026-12-03. La PR #38 quitó dos rutas de production-planning.navigation.ts y actions.yaml seguía apuntando a ellas; nada lo comprobó. El build del backend de v0.3.2 en environments/quality falló en manual:compile («action "create-equipment-format" declares route ... which no navigation item has»): el frontend se desplegó y el backend no. Corregido en la PR #41. El paso manual:compile de .github/workflows/business-rules-check.yml de Catalyst lo habría parado en la PR #38. Además, br:validate termina con código 2 en tradichem por un aviso (BR-PROD-EVENT-004 cita una migración que no existe en ese repo).
Medido: la plantilla monorepo/package.json tiene br:validate, br:generate, br:validate:citations, processes:validate y manual:compile; las dos plantillas de workflow usan Node 26; un fichero en monorepo/.github/workflows/ llega a un proyecto instalado por catalyst upgrade (aurora/scaffold de tradichem ya trae backlog-graph.yml). No es una parte de un workflow existente: ninguno corre en pull_request.
Hecho cuando: una PR de un proyecto generado o actualizado con catalyst upgrade ejecuta las validaciones de catálogo de Catalyst y falla en el caso de la PR #38, y los proyectos con avisos previos tienen un camino decidido a verde.
Artefactos nuevos permitidos: un workflow en packages/cli/src/templates/monorepo/.github/workflows/, solo tras el consentimiento explícito de la puerta de artefactos (explore: copia vs generalización de business-rules-check.yml).

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/monorepo/.github/workflows/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La plantilla del monorepo incluye un workflow que en cada pull_request ejecuta br:validate, processes:validate, manual:compile, la comprobación de sincronía del índice (br:generate + diff sin marcas de tiempo) y br:validate:citations solo informativo
- [ ] #2 Los paths del workflow cubren los ficheros que alimentan cada validación, incluidos los *.navigation.ts: reproducido el caso de la PR #38 de tradichem (acción guiada con ruta sin entrada de navegación), el workflow falla en la PR
- [ ] #3 El workflow usa la misma versión de Node que el resto de plantillas de workflow del scaffold (26)
- [ ] #4 Un proyecto instalado recibe el workflow con catalyst upgrade por la rama aurora/scaffold, verificado sobre un proyecto real o un fixture
- [ ] #5 Decidido y documentado cómo llega a verde un proyecto con avisos previos de br:validate (código 2), con tradichem y BR-PROD-EVENT-004 como caso medido
- [ ] #6 Consentimiento explícito del artefacto registrado en el explore antes de crear el workflow, con la evaluación copia vs generalización de business-rules-check.yml
- [ ] #7 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
