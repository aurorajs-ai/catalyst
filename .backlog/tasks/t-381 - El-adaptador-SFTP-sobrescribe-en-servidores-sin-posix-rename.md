---
id: T-381
title: El adaptador SFTP sobrescribe en servidores sin posix-rename
status: In Progress
assignee: []
created_date: '2026-11-09T11:45:00Z'
updated_date: '2026-11-09T11:45:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-32
dependencies: []
priority: high
type: bug
ordinal: 253001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: con onConflict OVERWRITE el adaptador SFTP renombra el temporal con posix-rename@openssh.com. Un servidor que no es OpenSSH no lo admite, así que la prueba de conexión y cada factura archivada de IAG7 fallan aunque las credenciales son correctas.

Evidencia: medido 2026-11-09 contra el SFTP de IAG7 (FTP IAG7 A84523505): conexión, huella, login, mkdir y put OK; posixRename falla con 'Server does not support this extended request'; rename normal OK. El servidor no anuncia extensiones. sftp-write.ts:95; consumidor iag7-purchase-invoice-archiver.adapter.ts:83 usa OVERWRITE.

Hecho cuando: sin posix-rename, OVERWRITE renombra con rename normal si el destino no existe y, si existe, aparta el destino a un nombre de reserva, renombra el temporal y borra la reserva, restaurándola si el renombrado falla; con posix-rename el camino atómico no cambia.

Test command: pnpm --filter aurora-back test src/@aurora/modules/file-storage/sftp/

Files to touch:
- backend/src/@aurora/modules/file-storage/sftp/sftp-write.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con un servidor sin posix-rename y sin fichero en el destino, OVERWRITE escribe con rename normal
- [ ] #2 Con un servidor sin posix-rename y fichero en el destino, OVERWRITE aparta el destino a una reserva, renombra el temporal y borra la reserva
- [ ] #3 Si el renombrado del temporal falla tras apartar el destino, la reserva vuelve al nombre final y el temporal se borra
- [ ] #4 Con un servidor con posix-rename el camino atómico actual no cambia
- [ ] #5 La prueba de conexión contra el SFTP de IAG7 da éxito
- [ ] #6 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
