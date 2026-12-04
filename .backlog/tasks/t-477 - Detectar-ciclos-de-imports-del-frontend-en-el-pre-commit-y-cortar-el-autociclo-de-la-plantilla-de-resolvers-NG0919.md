---
id: T-477
title: >-
  Detectar ciclos de imports del frontend en el pre-commit y cortar el autociclo
  de la plantilla de resolvers (NG0919)
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-04T10:12:24Z'
updated_date: '2026-12-04T10:12:30Z'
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
- [ ] #1 La plantilla de resolvers importa el _LIST_CONFIG de una relación del módulo consigo mismo desde './<módulo>.list-config', con un test de la plantilla que falla sin el cambio
- [ ] #2 dpdm sobre frontend/src del monorepo, las plantillas de paquetes y una app nueva con identity no encuentra ningún ciclo
- [ ] #3 dpdm entra como devDependency de versión exacta en frontend/package.json del monorepo y del scaffold, y en el lockfile
- [ ] #4 El pre-commit compartido (monorepo y plantilla, idénticos) bloquea un commit que deja un ciclo en frontend/src, probado con un ciclo provocado
- [ ] #5 La doc de HR-BARRELS-005 indica que los ciclos los detecta dpdm y cómo ejecutarlo
- [ ] #6 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
