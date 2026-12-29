---
id: T-541
title: >-
  Un usuario pertenece siempre a su cuenta, y cada cuenta tiene como máximo uno
  (F-012)
status: To Do
assignee: []
created_date: '2026-12-29T21:49:05Z'
labels:
  - tier:medium
  - path:direct
  - mode:supervised
  - bc:iam
milestone: m-25
dependencies: []
references:
  - T-540
priority: high
type: bug
ordinal: 412001
workflow_history:
  - at: '2026-12-29T21:49:05Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el blueprint define la relación entre usuario y cuenta como uno a uno, pero ni la API ni la base de datos lo hacen cumplir.
Evidencia: hallazgo F-012 del pentest de 2026-12-25 (alto, 7.2), confirmado por el propietario el 2026-12-29. El detalle está en el informe, que es privado.
Hecho cuando: la API y la base de datos garantizan la relación uno a uno, y ningún proyecto tiene datos que la incumplan.

Test command: pnpm --filter aurora-back test src/@app/iam/

Files to touch:
- blueprint/iam/
- backend/src/@app/iam/
- backend/src/@api/iam/
- backend/src/database/migrations/
- frontend/src/app/domains/admin/apps/iam/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Al crear o editar una cuenta, su usuario pertenece a esa cuenta; una petición que indique otra se rechaza sin guardar nada
- [ ] #2 La base de datos admite como máximo un usuario por cuenta
- [ ] #3 Antes de aplicar la migración se comprueba si hay cuentas con más de un usuario; si las hay, se detiene y las muestra para que una persona las revise
- [ ] #4 Los inputs públicos de cuenta dejan de tener user.accountId, y el formulario de cuentas funciona sin enviarlo
- [ ] #5 Una regla de negocio de iam recoge la relación uno a uno entre usuario y cuenta
- [ ] #6 Procesos y reglas de negocio de iam revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #7 Manual de iam revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
