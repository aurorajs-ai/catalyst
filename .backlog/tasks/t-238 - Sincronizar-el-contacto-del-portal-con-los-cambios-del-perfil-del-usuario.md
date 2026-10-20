---
id: T-238
title: Sincronizar el contacto del portal con los cambios del perfil del usuario
status: In Progress
assignee: []
created_date: '2026-10-03 07:22'
updated_date: '2026-10-20 15:20'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-25
dependencies:
  - T-229
references:
  - T-229
priority: medium
type: feature
ordinal: 109001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: desde el perfil (T-229) el titular de una cuenta gestionada por el portal cambia su email, nombre o apellidos, pero el contacto del business partner conserva el valor antiguo. La siguiente edición del contacto en el portal sincroniza contacto -> cuenta y deshace el cambio del perfil.

Evidencia: business-partner-portal-iam-provisioning.service.ts:424-470 sincroniza email, firstName y lastName solo en la dirección contacto -> cuenta. IAM emite iam.account.updated y hoy ningún módulo lo escucha (comentario del mismo servicio).

Hecho cuando: un cambio de email, nombre o apellidos hecho desde el perfil actualiza el contacto vinculado, sin bucle de sincronización.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un cambio de email desde el perfil actualiza el email del contacto vinculado
- [ ] #2 Un cambio de nombre o apellidos desde el perfil actualiza firstName y lastName del contacto vinculado
- [ ] #3 La actualización del contacto no vuelve a sincronizar la cuenta (sin bucle de eventos)
- [ ] #4 Una cuenta sin contacto vinculado no produce ningún cambio en el portal
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
