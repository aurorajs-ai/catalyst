---
id: T-208
title: >-
  La búsqueda general no debe aplicar ilike a columnas jsonb (listado de tenants
  da 500)
status: In Progress
assignee: []
created_date: '2026-09-27 17:07'
updated_date: '2026-09-27 17:17'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:iam'
dependencies: []
references:
  - T-201
priority: medium
type: bug
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: escribir cualquier texto en el buscador del listado de tenants de IAM devuelve un error 500. La búsqueda general aplica `ilike` a todas las columnas `searchable: true`, y `logo` es `jsonb`: Postgres responde `operator does not exist: jsonb ~~* unknown`.

Evidencia: sesión de T-201 (2026-09-27). `iamPaginateTenants` con el término `asdf` falla en `select count(*) from "iam_tenant" where ... or ("iam_tenant"."logo" ilike $4) ...`. Medido por separado: la condición de `logo` es la única que falla; `name`, `code`, `managed_by` y las relaciones funcionan. `frontend/src/app/domains/admin/apps/iam/tenant/tenant.columns.ts:64-72` declara `logo` con `searchable: true`, igual en `origin/main` (es anterior a T-201). El componente de campos personalizados ya fuerza `searchable: false` por tipo (`@aurora/components/data-table/lib/merge-custom-field-columns.ts:68`), pero las columnas generadas desde el YAML no tienen esa guarda.

Hecho cuando: el generador no emite `searchable: true` para una propiedad cuyo tipo no admite `ilike` (como `jsonb`), la plantilla lo cubre con un test, y el listado de tenants busca sin error. Revisar en el mismo paso si otras columnas generadas del repo tienen el mismo problema.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/
- frontend/src/app/domains/admin/apps/iam/tenant/tenant.columns.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Buscar texto en el listado de tenants de IAM devuelve resultados sin error
- [ ] #2 La plantilla de columnas del CLI no emite searchable true para propiedades jsonb, con un test que falla si vuelve a emitirlo
- [ ] #3 Las columnas ya generadas en el repo con el mismo problema quedan corregidas o listadas en la tarea
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
