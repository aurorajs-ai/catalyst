---
id: T-475
title: Los proyectos generados validan sus catálogos en las pull requests
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-03T20:16:03Z'
updated_date: '2026-12-05T09:22:16Z'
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
  - T-477
priority: high
type: enhancement
ordinal: 348001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un proyecto generado por el CLI no valida sus catálogos (reglas de negocio, procesos, manual) en CI. La plantilla del monorepo solo trae backlog-graph.yml (push a main) y la del pipeline solo deploy.yml (push a environments/**); ninguna se ejecuta en pull_request. El pre-commit de Husky de la plantilla (tras T-477) valida br y hr solo cuando el commit cambia sus .md y busca ciclos con dpdm; no ejecuta processes:validate ni manual:compile, y --no-verify lo salta entero.
Evidencia: tradichem (syscover/tradichem-pp-aurora), 2026-12-03. La PR #38 quitó dos rutas de production-planning.navigation.ts y actions.yaml seguía apuntando a ellas; nada lo comprobó. El build del backend de v0.3.2 en environments/quality falló en manual:compile («action "create-equipment-format" declares route ... which no navigation item has»): el frontend se desplegó y el backend no. Corregido en la PR #41. El paso manual:compile de .github/workflows/business-rules-check.yml de Catalyst lo habría parado en la PR #38.
Medido (2026-12-04): la plantilla monorepo/package.json tiene br:validate, br:generate, br:validate:citations, processes:validate y manual:compile; las dos plantillas de workflow usan Node 26; un fichero en monorepo/.github/workflows/ llega a un proyecto instalado por catalyst upgrade (aurora/scaffold de tradichem ya trae backlog-graph.yml). tradichem da 0 errores y 0 avisos en br:validate (BR-PROD-EVENT-004 derogada en 41ebb7ea). Los paths de business-rules-check.yml de Catalyst no incluyen blueprint/*/actions.yaml, que manual:compile lee: una PR que solo cambia actions.yaml no dispara el workflow.
Hecho cuando: una PR de un proyecto generado o actualizado con catalyst upgrade ejecuta las validaciones de catálogo de Catalyst y falla en el caso de la PR #38, también si la PR solo cambia actions.yaml.
Artefactos nuevos permitidos: un workflow en packages/cli/src/templates/monorepo/.github/workflows/, solo tras el consentimiento explícito de la puerta de artefactos (explore: copia vs generalización de business-rules-check.yml).

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/monorepo/.github/workflows/
- .github/workflows/business-rules-check.yml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La plantilla del monorepo incluye un workflow que en cada pull_request ejecuta br:validate, processes:validate, manual:compile, la comprobación de sincronía del índice (br:generate + diff sin marcas de tiempo) y br:validate:citations solo informativo
- [x] #2 Los paths del workflow de la plantilla y de business-rules-check.yml de Catalyst cubren los ficheros que alimentan cada validación, incluidos los *.navigation.ts y blueprint/*/actions.yaml: reproducido el caso de la PR #38 de tradichem, el workflow falla en la PR, también si solo cambia actions.yaml
- [x] #3 El workflow usa la misma versión de Node que el resto de plantillas de workflow del scaffold (26)
- [x] #4 Un proyecto instalado recibe el workflow con catalyst upgrade por la rama aurora/scaffold, verificado sobre un proyecto real o un fixture
- [x] #5 Decidido y documentado si el workflow ejecuta también pnpm --filter aurora-front cycles (dpdm, T-477) para cubrir los commits hechos con --no-verify
- [x] #6 Consentimiento explícito del artefacto registrado en el explore antes de crear el workflow, con la evaluación copia vs generalización de business-rules-check.yml
- [x] #7 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-04 · Puerta de artefactos (explore): consentimiento explícito del humano para el workflow de catálogo en la plantilla del monorepo. Decisión: ni copia a mano ni plantilla generalizada; se añade .github/workflows/business-rules-check.yml a la lista del espejo de scripts/packager/monorepo.mjs (la plantilla es espejo y cli-template-drift-check.yml impide que diverjan). El fichero de Catalyst se mantiene genérico (quitar la cita a openspec/changes/add-business-rules-system/design.md) y sus paths añaden blueprint/*/actions.yaml, docs/manual/** y frontend/public/i18n/**.

Cambio OpenSpec: openspec/changes/ship-catalog-check-workflow-to-scaffold (rama task/T-475). Criterio #5 decidido: el workflow no ejecuta cycles (sin incidente; el pre-commit que lo ejecuta viaja idéntico a la plantilla). schema-drift-check.yml queda fuera, en T-478.

Evidencia 3.1 (2026-12-04, worktree task/T-475): pnpm manual:compile sale con 0 (730 secciones). Con la ruta de la acción create-state-transition de blueprint/automation/actions.yaml cambiada a /automation/removed-route: 'action "create-state-transition" declares route "/automation/removed-route", which no navigation item has', exit 1. Fichero restaurado.

Evidencia 3.3 (2026-12-04): clon desechable de tradichem-production-planning (main f3dbfb15, aurora.lock.yaml cliVersion 5.3.1: identity, reporting, tools). node <worktree>/packages/cli/bin/run.js upgrade sale con 0; el commit a0169d6f 'chore(scaffold): catalyst-cli 5.3.2' de aurora/scaffold añade .github/workflows/business-rules-check.yml (94 líneas), idéntico byte a byte al de Catalyst tras el merge. En el clon: br:validate 0 (catálogo válido), processes:validate 0 (4 ficheros), manual:compile 0 (456 secciones), br:generate solo cambia generatedAt y la línea Generado (sincronía OK).

3.2 (PR de prueba en borrador #823, base task/T-475, solo cambia blueprint/automation/actions.yaml): 'Business rules — structural check' se ejecutó y falló en manual:compile con «action "create-state-transition" declares route "/automation/removed-route", which no navigation item has». Ejecución: https://github.com/aurorajs-ai/catalyst/actions/runs/47499483758. PR cerrada y rama borrada.

4.1 (verificador nuevo, solo lectura): R1, R2 y todos los escenarios IMPLEMENTED; R3 PARTIAL por dos entradas fuera de paths (frontend/src/app/project.composition.ts, que manual:compile y processes:validate leen vía projectNavigation, y scripts/_catalog-runtime/**, que importan los validadores). Añadidas en 535880b42 junto a la spec; test:packager 527/527.

4.2 judgment-day (un juez, criterios 1-6 de T-475): JUDGMENT APPROVED. 0 BLOCKER/CRITICAL/WARNING real. 1 WARNING (theoretical) en INFO: un proyecto sin blueprint/business-rules-index.json versionado fallaría processes:validate con ENOENT; sin incidente (tradichem lo tiene versionado, evidencia 3.3).

Criterios: #1 business-rules-check.yml (br:validate, processes:validate, manual:compile, sincronía del índice, citations con || true). #2 paths de business-rules-check.yml, PR de prueba #823 (run 47499483758) y evidencia 3.1. #3 NODE_VERSION 26. #4 evidencia 3.3 (clon de tradichem, commit a0169d6f en aurora/scaffold). #5 sin cycles, en design.md y en la spec. #6 consentimiento en notas y design.md. #7 cli: /processes:check sin cambios (processes:validate y manual:compile en verde, sin ficheros de BC en el diff); /business-rules:check sin cambios (0 reglas impactadas). Prettier y lint de barrels: no aplican (el diff no toca backend/, frontend/ ni ficheros .ts).

#8 documentación técnica actualizada: aurorajs-ai/docs#30 (business-rules-architecture, EN y ES). PR de la tarea: #824.

## Registro de ejecución

- **Modo:** supervisada — mode:supervised en el triaje; cambio en la plantilla del CLI con consentimiento de artefacto
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #824

Archivo: openspec/changes/archive/2026-12-05-ship-catalog-check-workflow-to-scaffold, specs sincronizadas en scaffold-harness-runtime (PR #825). business-rules:promote: sin cambios (el cambio no declara reglas). Docs: aurorajs-ai/docs#30.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-05T09:22:16Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
