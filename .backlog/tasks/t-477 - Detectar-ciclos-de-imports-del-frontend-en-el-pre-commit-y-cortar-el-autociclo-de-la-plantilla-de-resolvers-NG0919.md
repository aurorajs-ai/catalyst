---
id: T-477
title: >-
  Detectar ciclos de imports del frontend en el pre-commit y cortar el autociclo
  de la plantilla de resolvers (NG0919)
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-04T10:12:24Z'
updated_date: '2026-12-04T19:37:13Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
references:
  - T-473
  - https://github.com/aurorajs-ai/catalyst/pull/820
  - https://github.com/aurorajs-ai/catalyst/pull/821
  - https://github.com/aurorajs-ai/docs/pull/28
priority: high
type: bug
ordinal: 350001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un ciclo de imports en el frontend rompe una pantalla en ejecución con NG0919 («Cannot read @Component metadata»). tsc y los tests no lo ven. Ni Catalyst ni los proyectos generados tienen una comprobación de ciclos.

Evidencia:
- T-473 (d05854c02): `dpdm` sobre `d05854c02^` encuentra los 4 ciclos de business-partner que rompían.
- Tradichem (2026-12-04): NG0919 por un import escrito a mano; ninguna comprobación lo habría parado.
- Medición 2026-12-04: queda 1 ciclo de Catalyst, latente, en frontend/src, en las plantillas de paquetes y en una app nueva (`catalyst new` + identity): `tenant/data-access/index.ts` -> `tenant.resolvers.ts`. Origen: `__module_name__.resolvers.ts.eta`, que importa el _LIST_CONFIG de una relación consigo mismo desde `../../<módulo>/data-access`, su propio barrel.

Hecho cuando: la plantilla ya no emite el autociclo y `dpdm` (fijado como devDependency) bloquea en el pre-commit compartido todo commit que deje un ciclo en frontend/src, en el monorepo y en el scaffold.

Experimento: vía SDD (cambia el harness y la doc técnica). Consentimiento del artefacto dado en sesión el 2026-12-04.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta
- packages/cli/test/codegen/frontend/resolver-list-config-import-path.test.ts
- frontend/src/app/domains/admin/apps/iam/tenant/data-access/tenant.resolvers.ts
- packages/cli/src/templates/frontend/packages/identity/src/app/domains/admin/apps/iam/tenant/data-access/tenant.resolvers.ts
- .husky/pre-commit
- packages/cli/src/templates/monorepo/.husky/pre-commit
- frontend/package.json
- packages/cli/src/templates/frontend/application/package.json
- pnpm-lock.yaml
- blueprint/harness-rules/barrels.md
- openspec/changes/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La plantilla de resolvers importa el _LIST_CONFIG de una relación del módulo consigo mismo desde './<módulo>.list-config', con un test de la plantilla que falla sin el cambio
- [x] #2 dpdm sobre frontend/src del monorepo, las plantillas de paquetes y una app nueva con identity no encuentra ningún ciclo
- [x] #3 dpdm entra como devDependency de versión exacta en frontend/package.json del monorepo y del scaffold, y en el lockfile
- [x] #4 El pre-commit compartido (monorepo y plantilla, idénticos) bloquea un commit que deja un ciclo en frontend/src, probado con un ciclo provocado
- [x] #5 La doc de HR-BARRELS-005 indica que los ciclos los detecta dpdm y cómo ejecutarlo
- [x] #6 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
## Evidencia de los criterios

- #1: `resolver-list-config-import-path.test.ts` (fixture `self-parent`) falla con la plantilla de `origin/main` («expected 2 to have a length of 1») y pasa con el cambio. Suite del CLI: 5404 en verde.
- #2: `dpdm` da 0 ciclos en `frontend/src` (2084 ficheros), en `packages/cli/src/templates/frontend/packages` y en una app nueva (`catalyst new` + `catalyst add identity`, CLI de la rama).
- #3: `dpdm: 4.3.0` en `frontend/package.json` y en `templates/frontend/application/package.json`; `pnpm-lock.yaml` registra `dpdm@4.3.0`.
- #4: `sh .husky/pre-commit` con un ciclo provocado da exit 1; con `import type` da exit 0; sin `.ts` del frontend no ejecuta `cycles`. El hook del scaffold es idéntico.
- #5: párrafo en la sección HR-BARRELS-005 de `blueprint/harness-rules/barrels.md`; `hr:validate` en verde.

## Verificación

- Conformidad con las specs: todos los requisitos y escenarios implementados.
- judgment-day (un juez) y /code-review medium: 0 hallazgos verificados que bloqueen.
- Riesgos aceptados, sin incidente (regla YAGNI): (1) `dpdm` analiza el árbol de trabajo y no el índice, igual que `hr:lint-barrels`; (2) dos módulos que se apuntan entre sí cerrarían un ciclo a través de sus barrels `data-access`; hoy no existe ese caso en el monorepo, en IAG7 ni en una app nueva; (3) el mensaje del hook dice «ciclo» también si falta `dpdm`; (4) un cambio que solo toca `frontend/tsconfig.json` no dispara la comprobación.
- IAG7 hoy: 1 ciclo, el mismo del tenant, que se corta con `catalyst upgrade`.

## Registro de ejecución

- **Modo:** supervisada — toca `.husky/`, `package.json` y el lockfile, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #820

## Cierre tras el merge

- Cambio de OpenSpec archivado en `openspec/changes/archive/2026-12-04-detect-frontend-import-cycles/`, con las specs sincronizadas: nueva `frontend-import-cycle-guard` y un requisito añadido a `frontend-module-generator` (PR #821).
- Reglas de negocio: `sin cambios` (la propuesta declara None).
- Documentación técnica (#6): actualizada en aurorajs-ai/docs#28, sección «Import cycles» de `concepts/frontend/aurora-import-surface` (EN y ES).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-04T17:12:48Z

---

PR mergeado: tarea completada.

---

created: 2026-12-04T17:23:13Z

---

Done escrito a mano revertido a In Progress: la rama task/T-477 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-12-04T19:32:38Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
