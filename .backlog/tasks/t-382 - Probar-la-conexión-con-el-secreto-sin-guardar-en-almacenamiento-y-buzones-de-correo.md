---
id: T-382
title: >-
  Probar la conexión con el secreto sin guardar en almacenamiento y buzones de
  correo
status: Done
assignee: []
created_date: '2026-11-09T21:55:00Z'
updated_date: '2026-11-10T07:23:00Z'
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
- blueprint/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Almacenamiento: con el textarea editado, Probar conexión prueba el secreto sin guardar, también en modo creación, y no escribe el registro
- [x] #2 Buzones: las pruebas de entrada y de salida aceptan el secreto sin guardar de su dirección, también en modo creación, y no escriben el registro
- [x] #3 Sin editar el textarea, en modo edición, la prueba usa el secreto guardado como hoy
- [x] #4 Las pruebas sin estado exigen el permiso create o update del módulo
- [x] #5 Ninguna respuesta ni error de una prueba sin estado cita el secreto
- [x] #6 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Evidencia de los criterios de aceptación (rama task/T-382):
- #1: mutation toolsTestUnsavedConnectionFileStorage; file-storage-detail.component.spec.ts (modo creación y secreto editado); e2e file-storage-unsaved-connection-test (sin fila nueva, registro VERIFIED intacto); comprobado en el navegador.
- #2: mutations toolsTestUnsavedInbound/OutboundConnectionMailbox; mailbox-detail.component.spec.ts (cada dirección decide sola); e2e mailbox-unsaved-connection-test; entrada IMAP en modo creación comprobada en el navegador.
- #3: detail specs «id-based test refreshes the shown status and keeps the unsaved edits»; navegador: IAG7 pasó de CONNECTION_ERROR a VERIFIED y el nombre editado se mantuvo.
- #4: @Auth(<módulo>.create, <módulo>.update) en controllers y resolvers; e2e: create-only y update-only pasan, get-only recibe 403.
- #5: e2e afirman que el secreto no aparece en respuestas 200/400/403; /security-review sin hallazgos confirmados.
- #6: procesos sin cambios (blueprint/tools/processes.yaml no tiene procesos de buzón ni de almacenamiento); reglas: citas de BR-TOOLS-FILE-STORAGE-001 y BR-TOOLS-MAILBOX-001/004 conservadas, br:validate y br:validate:citations sin errores; las dos reglas nuevas se crean con /business-rules:promote tras /opsx:archive.
Gates: spec conformity 25/25 escenarios; judgment-day dos jueces APPROVED tras corregir el 500 por proveedor desconocido; tests backend 627 + e2e 26, frontend 291.

PR: https://github.com/avvale/aurora-catalyst/pull/668

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #668
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-09T23:44:00Z

---

PR mergeado: tarea completada.

---

created: 2026-11-10T06:59:00Z

---

Done escrito a mano revertido a In Progress: la rama task/T-382 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-11-10T07:23:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
