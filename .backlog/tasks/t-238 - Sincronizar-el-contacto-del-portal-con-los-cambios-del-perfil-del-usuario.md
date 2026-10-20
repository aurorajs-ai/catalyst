---
id: T-238
title: Sincronizar el contacto del portal con los cambios del perfil del usuario
status: Done
assignee: []
created_date: '2026-10-03 07:22'
updated_date: '2026-10-20 17:21'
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
- [x] #1 Un cambio de email desde el perfil actualiza el email del contacto vinculado
- [x] #2 Un cambio de nombre o apellidos desde el perfil actualiza firstName y lastName del contacto vinculado
- [x] #3 La actualización del contacto no vuelve a sincronizar la cuenta (sin bucle de eventos)
- [x] #4 Una cuenta sin contacto vinculado no produce ningún cambio en el portal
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
Evidencia de los criterios (PR #497):
- #1 `business-partner-portal-partner-contact-account-updated.listener.spec.ts`: 'writes the new email to the contact'.
- #2 mismo spec: 'writes the new first name and last name to the contact'.
- #3 la escritura va por `BusinessPartnerPortalUpdatePartnerContactByIdService` (sin `syncAccount` ni eventos); spec: 'does not write when the payload equals the stored contact' y 'subscribes to the exact `iam.account.updated` event name' (bus real).
- #4 mismo spec: 'does not write when no contact is linked to the account'.
- DoD: `pnpm --filter aurora-back test src/@app/business-partner-portal/` 1862/1862; Prettier sin cambios; `hr:lint-barrels` sin hallazgos en el diff (16 previos en main); regla nueva BR-BPP-006.

## Registro de ejecución

- **Modo:** supervisada — el usuario la trabajó en sesión interactiva con `/task`
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #497
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 17:21
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
