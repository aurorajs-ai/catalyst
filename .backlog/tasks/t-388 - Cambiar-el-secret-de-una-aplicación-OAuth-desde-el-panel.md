---
id: T-388
title: Cambiar el secret de una aplicación OAuth desde el panel
status: In Progress
assignee: []
created_date: '2026-11-11T11:08:00Z'
updated_date: '2026-11-11T11:51:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:o-auth
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/686
priority: medium
type: bug
ordinal: 260001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un administrador que pierde el secret de una aplicación CLIENT_SECRET_BASIC (por ejemplo, la integración de SAP) no puede poner uno nuevo desde el panel. El formulario muestra el campo solo en el modo «nueva» y, al guardar, siempre quita el secret del envío; parece que tampoco se puede crear una aplicación CLIENT_SECRET_BASIC desde el panel.

Evidencia: frontend/src/app/domains/admin/apps/o-auth/application/features/application-form.component.ts:121 (campo solo en `new`) y :231 (descarta `secret` en el submit). El backend ya acepta un secret nuevo en el update y conserva el guardado si no llega (backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts:37) y rechaza crear una aplicación confidencial sin secret (create/o-auth-create-application.handler.ts:29).

Hecho cuando: desde el panel se crea una aplicación CLIENT_SECRET_BASIC con su secret y se reemplaza el secret de una existente, sin mostrar nunca el guardado.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/
- packages/cli/test/codegen/frontend/
- cliter/o-auth/application.module.yaml
- cliter/o-auth/.locks/front/application.lock.json
- frontend/src/app/domains/admin/apps/o-auth/application/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Crear una aplicación CLIENT_SECRET_BASIC desde el panel envía el secret y la aplicación se guarda
- [ ] #2 En el modo de edición, un administrador puede escribir un secret nuevo y el update lo envía
- [ ] #3 En el modo de edición, si el campo del secret queda vacío, el update no envía secret y el backend conserva el guardado
- [ ] #4 Ninguna pantalla muestra el secret guardado (la API lo devuelve vacío)
- [ ] #5 /security-review pasado sobre el diff, sin hallazgos confirmados abiertos
- [ ] #6 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
