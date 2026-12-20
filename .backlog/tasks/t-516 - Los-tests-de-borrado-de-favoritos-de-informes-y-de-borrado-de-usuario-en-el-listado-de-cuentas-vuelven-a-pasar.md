---
id: T-516
title: >-
  Los tests de borrado de favoritos de informes y de borrado de usuario en el
  listado de cuentas vuelven a pasar
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-20T21:31:45Z'
updated_date: '2026-12-20T21:37:42Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:iam
  - bc:reporting
dependencies: []
priority: medium
type: bug
ordinal: 388001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cuatro tests fallan en main. Medido el 2026-12-20 con la suite completa, antes y después de T-514, con el mismo resultado.

Backend, 1 test:
- reporting-delete-reports-favorites.handler.spec.ts, «scopes the query to currentAccount.id when the client sends no where clause». El handler llama al servicio con {} como segundo argumento; el test espera undefined.

Frontend, 3 tests del bloque «AccountListComponent delete user» de account-list.component.spec.ts:
- TypeError: Cannot read properties of undefined (reading 'pipe') en deriveTranslationsVersionSignal (src/@aurora/lib/translations-version.ts:21), llamado desde useDataTable al crear el componente.
- El componente se regeneró sobre la fachada de tablas en T-512 (dd4004993e); el test no se actualizó.

Valorar además dos avisos que aparecieron al cerrar T-514 (no fallan, pero ensucian cada comprobación):
- backend/src/@api/graphql.ts no cumple Prettier. Lo escribe backend/generate-typings.ts (el generador de tipos de @nestjs/graphql) y ya estaba así antes de T-514. Si se arregla, se arregla en ese script, no a mano en el fichero.
- pnpm hr:lint-barrels sale con código 2 y 99 avisos HR-BARRELS-005, todos en ficheros generados del frontend (36 en business-partner-portal; 42 son imports de ficheros .columns de otro módulo). Los mismos 99 antes y después de T-514. Si se arreglan, se arreglan en la plantilla del CLI que los emite.
Para cada uno: medir el coste de arreglarlo frente al de dejarlo y decidir; un «no se arregla» con su motivo también cierra el criterio.

Antes de tocar nada, decidir en cada caso si el error está en el test o en el código.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/iam/account/features/account-list.component.spec.ts --watch=false

Files to touch:
- backend/src/@app/reporting/report-favorite/application/delete/reporting-delete-reports-favorites.handler.ts
- frontend/src/app/domains/admin/apps/iam/account/features/account-list.component.ts
- backend/generate-typings.ts
- backend/src/@api/graphql.ts
- packages/cli/src/templates/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm --filter aurora-back test src/@app/reporting/report-favorite/ pasa sin fallos
- [ ] #2 El comando de test de la tarea pasa sin fallos
- [ ] #3 Cada arreglo dice en la PR si el error estaba en el test o en el código, con la evidencia
- [ ] #4 Decidido, con medición, si se arregla el formato de backend/src/@api/graphql.ts en su generador
- [ ] #5 Decidido, con medición, si se arreglan en la plantilla del CLI los 99 avisos HR-BARRELS-005 de ficheros generados
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
