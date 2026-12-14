---
id: T-478
title: >-
  Los proyectos generados comprueban en las pull requests que el esquema de
  Drizzle tiene su migración
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-04T21:27:26Z'
updated_date: '2026-12-05T15:12:19Z'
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
- [x] #1 El espejo del packager copia schema-drift-check.yml a la plantilla del monorepo, y el fichero no cita documentos que solo existen en Catalyst
- [x] #2 En un proyecto generado o un fixture, una PR que cambia un *.schema.ts sin su migración hace fallar el workflow, y una PR con su migración lo pasa
- [x] #3 Un proyecto instalado recibe el workflow con catalyst upgrade por la rama aurora/scaffold
- [x] #4 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Vía directa (decisión del propietario, 2026-12-05). Rama task/T-478, commits d8b349ea9 y 4d388931a.

#1 scripts/packager/monorepo.mjs copia .github/workflows/schema-drift-check.yml; la plantilla lo trae byte a byte (test nuevo en monorepo-mirror-artifacts.test.mjs; test:packager 528/528). La cabecera ya no cita el design.md de harden-drizzle-migration-workflow, que solo existe en Catalyst, y avisa de que el fichero debe quedar genérico. Ruta añadida a cli-template-drift-check.yml y al README del packager.

#2 Proyecto de `catalyst new` con el CLI de la rama (scratchpad), esquema de prueba en backend/src/@app/demo/thing/infrastructure/drizzle/: sin migración → db:check exit 1; tras db:generate --name init → exit 0; columna nueva sin migración → exit 1; tras db:generate --name add_code → exit 0. db:check es el único paso del workflow; todas las rutas de su filtro paths existen en un proyecto generado (verificado por el juez).

#3 Copia desechable de tradichem-production-planning (cliVersion 5.3.1), `catalyst upgrade` con el CLI 5.3.2 de la rama: el render de aurora/scaffold deja .github/workflows/schema-drift-check.yml en el árbol, idéntico byte a byte. El commit del merge se paró en el hook commit-msg por falta de node_modules en la copia (npx --no commitlint), no por el upgrade.

#4 cli no tiene blueprint/cli: sin procesos ni reglas propias. processes:validate 9 ficheros OK; br:validate 0 errores 0 avisos. Sin cambios.

#5 Pendiente: docs/src/content/docs/{en,es}/guides/backend/manage-schema-migrations.md dice que `catalyst new` no trae un workflow para db:check; deja de ser verdad con este cambio.

Verificación: judgment-day (1 juez, opus) APPROVED sin hallazgos, conformidad #1–#3 presente. /code-review medium: 2 nits; aplicado el aviso de genericidad en la cabecera (4d388931a); descartado añadir requisito a scaffold-harness-runtime (vía directa elegida). Prettier y lint de barrels: no aplican (el diff no toca backend/, frontend/ ni .ts).

#5 documentación técnica actualizada: aurorajs-ai/docs#31 (guides/backend/manage-schema-migrations, EN y ES: la sección de CI describe el workflow que trae el proyecto). pnpm build 224 páginas y check:links OK. Revisadas sin cambios: concepts/workflow/business-rules-architecture, concepts/workflow/installable-packages, guides/workflow/onboard-developer, reference/harness.

PR de la tarea: aurorajs-ai/catalyst#826 (base main). Docs: aurorajs-ai/docs#31.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #826
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-05T15:12:18Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
