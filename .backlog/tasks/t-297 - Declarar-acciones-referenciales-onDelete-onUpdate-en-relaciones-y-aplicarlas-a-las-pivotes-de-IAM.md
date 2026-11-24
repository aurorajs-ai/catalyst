---
id: T-297
title: >-
  Declarar acciones referenciales (onDelete/onUpdate) en relaciones y aplicarlas
  a las pivotes de IAM
status: Done
assignee: []
created_date: '2026-10-20 07:33'
updated_date: '2026-10-20 12:09'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-12
dependencies:
  - T-296
priority: medium
type: feature
ordinal: 168001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: borrar un permiso desde el listado deja sus filas en iam_permission_role (no hay FK). Las columnas de toda tabla pivote declaran avoidConstraint: true y el YAML no permite declarar una acción referencial (ON DELETE / ON UPDATE).

Evidencia: BD de desarrollo 2026-10-20 — 25 de 996 filas huérfanas en iam_permission_role y 1 de 30 en iam_tenant_account; ninguna FK en las pivotes (pg_constraint). Plantilla .schema.ts.eta emite .references() sin onDelete.

Hecho cuando: el YAML admite onDelete/onUpdate en una relationship many-to-one, el generador los emite, y permission-role y tenant-account tienen FK con cascada y cero huérfanas.

Cambio OpenSpec: openspec/changes/add-relationship-referential-actions/. JSON Schema: repo aurora-json-schema (aurora-2.0.json), PR aparte.

Test command: pnpm --dir packages/cli test test/codegen/backend/drizzle-schema-template.test.ts

Files to touch:
- packages/cli/src/templates/codegen/backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.schema.ts.eta
- packages/cli/src/generator/domain/model.ts
- packages/cli/test/codegen/backend/drizzle-schema-template.test.ts
- packages/cli/test/codegen/backend/__fixtures__/
- blueprint/iam/permission.aurora.yaml
- blueprint/iam/role.aurora.yaml
- blueprint/iam/account.aurora.yaml
- blueprint/iam/tenant.aurora.yaml
- backend/src/@app/iam/permission-role/infrastructure/drizzle/iam-drizzle-permission-role.schema.ts
- backend/src/@app/iam/tenant-account/infrastructure/drizzle/iam-drizzle-tenant-account.schema.ts
- backend/src/database/migrations/drizzle/
- backend/src/@app/iam/role/application/create/iam-create-role.handler.ts
- packages/cli/src/templates/backend/packages/iam/
- openspec/changes/add-relationship-referential-actions/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una relationship many-to-one admite onDelete y onUpdate con los valores cascade, restrict, no-action, set-null y set-default, documentados en aurora-2.0.json
- [x] #2 Con avoidConstraint: false, el schema generado emite .references() con las acciones declaradas; sin declararlas, la salida no cambia
- [x] #3 Con avoidConstraint: true, onDelete/onUpdate no producen salida
- [x] #4 Las columnas de permission-role y tenant-account (ambas copias de cada pivote) declaran avoidConstraint: false, onDelete: cascade y onUpdate: cascade
- [x] #5 Una migración purga las filas huérfanas y crea las FK; tras aplicarla, la BD de desarrollo tiene cero huérfanas en ambas pivotes
- [x] #6 Borrar un permiso con roles elimina sus filas de iam_permission_role
- [x] #7 El espejo del packager está regenerado y el comentario obsoleto de iam-create-role.handler.ts corregido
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
## Registro de ejecución

- **Modo:** supervisada — toca el espejo del packager, migra la BD compartida y abre PR en otro repo
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 6 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #487
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 12:09
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
