---
id: T-540
title: >-
  El titular confirma el cambio de email que hace otra persona, y una regla de
  iam dice quién gestiona las cuentas (F-011)
status: Blocked
assignee:
  - '@carlos'
created_date: '2026-12-29T21:24:08Z'
updated_date: '2026-12-31T08:41:44Z'
field_updated_at:
  status: '2026-12-31T08:41:44.432Z'
  assignee: '2026-12-30T08:38:11.888Z'
  content: '2026-12-31T08:41:44.432Z'
labels:
  - tier:complex
  - path:sdd
  - mode:supervised
  - bc:iam
milestone: m-25
dependencies: []
references:
  - T-239
priority: low
type: enhancement
ordinal: 411001
workflow_history:
  - at: '2026-12-29T21:24:08Z'
    status: To Do
  - at: '2026-12-30T08:38:11Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T08:41:44Z'
    from: In Progress
    status: Blocked
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: ninguna regla de negocio dice a quién se puede dar acceso a `iam/account`, y el titular de una cuenta no interviene cuando otra persona le cambia el email.
Evidencia: hallazgo F-011 del pentest de 2026-12-25 (bajo, 3.8). El detalle está en el informe, que es privado.
Hecho cuando: la regla está activa y un email cambiado por otra persona no tiene efecto hasta que el titular lo confirma.

Test command: pnpm --filter aurora-back test src/@app/iam/

Files to touch:
- blueprint/iam/
- backend/src/@app/iam/
- backend/src/@api/iam/
- frontend/src/app/domains/admin/apps/iam/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una regla de iam recoge el criterio: con varios tenants, SUDO e iam/account son solo para administradores de la plataforma, y cada tenant usa pantallas y API propias; con un solo tenant, otros perfiles pueden tener acceso
- [ ] #2 El cambio de email hecho por otra persona queda pendiente hasta que el titular lo confirma desde su email anterior; mientras tanto, el nuevo no sirve para recuperar la contraseña
- [ ] #3 El propietario decide qué ocurre si el titular ya no tiene acceso a su email anterior
- [ ] #4 Procesos y reglas de negocio de iam revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #5 Manual de iam revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-31T08:41:44Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-540/, y con updated_date de hace 24.0h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---
<!-- COMMENTS:END -->
