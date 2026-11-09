---
id: T-382
title: >-
  Probar la conexión con el secreto sin guardar en almacenamiento y buzones de
  correo
status: In Progress
assignee: []
created_date: '2026-11-09T21:55:00Z'
updated_date: '2026-11-09T21:55:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
dependencies: []
priority: medium
type: feature
ordinal: 254001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el secreto no se vuelve a ver tras guardarlo, y la prueba de conexión solo usa el secreto guardado. Para saber si unos datos funcionan hay que guardarlos primero; en modo creación no hay prueba.

Evidencia: la prueba recibe solo el id (tools-file-storage-connection.graphql:8-13, tools-mailbox-connection.graphql:13-29); el botón del detalle solo existe en modo edición y se desactiva con cambios sin guardar (file-storage-detail.component.ts:54-73, mailbox-detail.component.ts:54-98).

Hecho cuando: con el textarea editado, «Probar conexión» prueba su contenido sin guardar (también en modo creación); sin editarlo en modo edición, prueba lo guardado. Decisiones de /opsx:explore 2026-11-09: mutation nueva sin estado por prueba, permiso create o update, el estado tras guardar sigue en CONFIGURED.

Test command: pnpm --filter aurora-back test src/@app/tools/

Files to touch:
- backend/src/@app/tools/file-storage/
- backend/src/@api/tools/file-storage/
- backend/src/@app/tools/mailbox/
- backend/src/@api/tools/mailbox/
- frontend/src/app/domains/admin/apps/tools/file-storage/
- frontend/src/app/domains/admin/apps/tools/mailbox/
- cliter/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Almacenamiento: con el textarea editado, Probar conexión prueba el secreto sin guardar, también en modo creación, y no escribe el registro
- [ ] #2 Buzones: las pruebas de entrada y de salida aceptan el secreto sin guardar de su dirección, también en modo creación, y no escriben el registro
- [ ] #3 Sin editar el textarea, en modo edición, la prueba usa el secreto guardado como hoy
- [ ] #4 Las pruebas sin estado exigen el permiso create o update del módulo
- [ ] #5 Ninguna respuesta ni error de una prueba sin estado cita el secreto
- [ ] #6 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
