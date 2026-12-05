---
id: T-478
title: >-
  Los proyectos generados comprueban en las pull requests que el esquema de
  Drizzle tiene su migración
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-04T21:27:26Z'
updated_date: '2026-12-05T09:23:02Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies:
  - T-475
references:
  - T-475
  - workflows/schema-drift-check.yml
priority: medium
type: enhancement
ordinal: 351001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un proyecto generado por el CLI no comprueba en las pull requests que cada cambio de un *.schema.ts de Drizzle lleve su migración. Catalyst lo comprueba con .github/workflows/schema-drift-check.yml (pnpm db:check), pero el espejo del packager (scripts/packager/monorepo.mjs) no copia ese workflow a la plantilla del monorepo. Un esquema sin migración compila y pasa los tests, y falla en la base de datos del despliegue.
Evidencia: medido 2026-12-04 durante T-475. La plantilla monorepo/.github/workflows/ solo trae backlog-graph.yml. La plantilla ya trae el resto: db:check en monorepo/package.json (pnpm --filter aurora-back db:check) y backend/application/scripts/db/check.ts. Sin incidente en un proyecto: el propietario decidió la paridad de mecanismos con Catalyst ("los proyectos generados deberían tener todos los mecanismos como si fuera Catalyst").
Hecho cuando: una PR de un proyecto generado o actualizado con catalyst upgrade que cambia un *.schema.ts sin su migración falla en CI.

Test command: pnpm test:packager

Files to touch:
- scripts/packager/monorepo.mjs
- .github/workflows/schema-drift-check.yml
- packages/cli/src/templates/monorepo/.github/workflows/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El espejo del packager copia schema-drift-check.yml a la plantilla del monorepo, y el fichero no cita documentos que solo existen en Catalyst
- [ ] #2 En un proyecto generado o un fixture, una PR que cambia un *.schema.ts sin su migración hace fallar el workflow, y una PR con su migración lo pasa
- [ ] #3 Un proyecto instalado recibe el workflow con catalyst upgrade por la rama aurora/scaffold
- [ ] #4 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #5 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
