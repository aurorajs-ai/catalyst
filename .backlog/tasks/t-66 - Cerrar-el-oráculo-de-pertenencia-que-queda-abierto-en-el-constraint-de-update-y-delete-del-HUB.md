---
id: T-66
title: >-
  Cerrar el oráculo de pertenencia que queda abierto en el constraint de update
  y delete del HUB
status: In Progress
assignee: []
created_date: '2026-09-13 17:29'
updated_date: '2026-09-13 20:30'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:hub'
milestone: m-1
dependencies: []
references:
  - openspec/changes/close-hub-accounts-query-oracle/design.md
  - .backlog/docs/PRD-RELACIONES-CRUZADAS.md
priority: medium
type: bug
ordinal: 65000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
**Problema:** `hubUpdateAppById` y `hubDeleteAppById` aceptan un `constraint` del cliente, se lo pasan a `findByIdService` y ramifican entre 404 y 200 antes de mutar nada. Quien tenga `hub.app.update` o `hub.app.delete` puede enviar `constraint: { where: { accounts: { email: { eq: '…' } } } }` con un payload sin delta y leer la pertenencia por la diferencia de respuesta. Es la misma sonda EXISTS que T-22 cerró en las cuatro lecturas, solo que al precio de un permiso de administración en vez del universal `hub.launchpad.access`.

**Evidencia:** `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.ts:50` y `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:105` llaman a `findByIdService.main(payload.id, safeConstraint, …)` y lanzan `NotFoundException` en las líneas siguientes. Lo midieron de forma independiente las dos revisiones en contexto fresco de T-22 (conformidad y seguridad, 2026-09-13); el `design.md` del cambio `close-hub-accounts-query-oracle` lo declara Non-Goal y ya recoge la razón corregida.

**Hecho cuando:** los dos handlers rechazan con 403 cualquier referencia a `accounts` en el `constraint`, igual que las cuatro lecturas.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@app/hub/app/application/update/
- backend/src/@app/hub/app/application/delete/
- packages/cli/src/templates/backend/packages/hub/src/@app/hub/app/application/update/
- packages/cli/src/templates/backend/packages/hub/src/@app/hub/app/application/delete/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 hubUpdateAppById rechaza con 403 un constraint que referencia accounts en where, order o aggregation, antes de leer nada
- [ ] #2 hubDeleteAppById rechaza con 403 en las mismas condiciones
- [ ] #3 El rechazo reutiliza hubAssertNoAccountsReference; no se duplica la logica de recorrido
- [ ] #4 Un test por handler demuestra que el servicio de lectura NO se invoca cuando el constraint referencia accounts
- [ ] #5 El espejo del CLI queda regenerado y byte a byte identico a las fuentes de backend
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
