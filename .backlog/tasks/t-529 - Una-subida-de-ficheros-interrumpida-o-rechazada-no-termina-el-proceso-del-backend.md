---
id: T-529
title: >-
  Una subida de ficheros interrumpida o rechazada no termina el proceso del
  backend
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-23T20:22:49Z'
updated_date: '2026-12-24T09:20:33Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:storage-account
  - bc:business-partner-portal
  - bc:framework
milestone: m-25
dependencies: []
references:
  - T-527
priority: high
type: bug
ordinal: 401001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un usuario con permiso de subida puede terminar el proceso de backend y dejar sin servicio a todos. El código abre el stream del fichero antes de validar los datos o de recibir los demás ficheros. Si la subida falla en ese intervalo, nadie escucha el error del stream y Node termina el proceso.

Evidencia: revisión de seguridad de T-527 (2026-12-23), que lo reprodujo con el resolver real de storage-account: la ruta se rechaza y después el cliente corta la conexión o supera el tamaño máximo. Con la misma forma de código en un servidor de prueba, una subida múltiple cuyo primer fichero supera el máximo termina Node con código 1. Leído en el código, sin ejecutar: business-partner-portal (lo usan proveedores externos) y fixture tienen el mismo patrón.

Hecho cuando: una subida cortada, rechazada o demasiado grande devuelve un error a quien la envía y el proceso sigue activo.

A tener en cuenta: si solo se escucha el error al crear el stream, Fs.storageStream puede quedarse esperando para siempre con un stream que ya falló. Supervisada: toca packages/core-back/. Pasa /security-review. Exige publicar core-back y subir su versión mínima en la plantilla del CLI.

Test command: pnpm --filter aurora-back test:e2e test/acceptance/storage-account/

Files to touch:
- backend/src/@api/storage-account/file-manager/shared/functions/
- backend/src/@api/business-partner-portal/supplier-document/shared/functions/
- backend/src/@api/fixture/stateful-item/resolvers/fixture-resolve-stateful-item.resolver.ts
- packages/core-back/src/domain/shared/fs.ts
- backend/test/acceptance/storage-account/
- backend/test/acceptance/business-partner-portal/
- backend/test/acceptance/fixture/stateful-item-resolve.e2e-spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una prueba escrita antes del arreglo reproduce la caída con el código actual y pasa con el nuevo
- [ ] #2 En una subida múltiple, un fichero que supera el tamaño máximo sin ser el último devuelve un error y no deja ninguna excepción sin capturar
- [ ] #3 Si los datos se rechazan y el cliente corta la conexión o supera el tamaño máximo, no queda ninguna excepción sin capturar
- [ ] #4 Una subida cuyo stream falla antes de escribirse termina con error: no se queda esperando ni deja un fichero parcial
- [ ] #5 Los casos anteriores se comprueban también en la subida de documentos del portal de proveedores
- [ ] #6 Una subida correcta, de uno o de varios ficheros, sigue funcionando
- [ ] #7 Procesos y reglas de negocio de storage-account revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #8 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #9 Procesos y reglas de negocio de framework revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #10 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #11 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
