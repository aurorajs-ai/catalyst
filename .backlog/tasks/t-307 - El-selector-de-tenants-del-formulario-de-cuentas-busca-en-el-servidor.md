---
id: T-307
title: El selector de tenants del formulario de cuentas busca en el servidor
status: In Progress
assignee: []
created_date: '2026-10-21 09:49'
updated_date: '2026-10-22 14:11'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:iam'
milestone: m-11
dependencies:
  - T-306
priority: high
type: bug
ordinal: 178001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el formulario de cuentas carga los tenants como opciones con un límite de 1000 y un selector síncrono. Con más tenants, los ya asignados que quedan fuera del límite no se pintan, y si se toca el selector se borran de la cuenta al guardar.

Evidencia: base de datos local, 2026-10-21: 4156 tenants; la cuenta carlos.rodriguez@avvale.com tiene 17 tenants directos y el formulario muestra 1. account.resolvers.ts (optionList$, limit 1000) y account-form.component.ts (au-multiple-search-select para tenantIds).

Hecho cuando: el selector de tenants del formulario de cuentas busca en el servidor y muestra y conserva todos los tenants directos de la cuenta, sea cual sea el número de tenants.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/iam/account/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/iam/account/data-access/account.resolvers.ts
- frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts
- frontend/src/app/domains/admin/apps/iam/account/features/account-detail.component.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El campo tenantIds del formulario usa el selector asíncrono con búsqueda en el servidor
- [ ] #2 Al abrir una cuenta se pintan todos sus tenants directos, aunque haya más tenants que el tamaño de página de la búsqueda
- [ ] #3 Guardar después de añadir o quitar un tenant conserva todos los demás tenants directos de la cuenta
- [ ] #4 El resolver del formulario ya no carga todos los tenants como opciones con limit 1000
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
2026-10-21 (decisión del propietario en la sesión de T-306): el selector asíncrono de tenants pagina de 10 en 10 al llegar al final del scroll. Es el valor por defecto de useAsyncSearchList (DEFAULT_PAGE_SIZE = 10); no pasar pageSize.
<!-- SECTION:NOTES:END -->
