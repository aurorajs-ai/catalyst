---
id: T-231
title: Login por magic link activable por configuración
status: To Do
assignee: []
created_date: '2026-10-01T09:47:00Z'
updated_date: '2026-12-28T11:41:14Z'
field_updated_at:
  labels: '2026-12-28T11:41:14.121Z'
labels:
  - tier:complex
  - path:sdd
  - mode:supervised
  - bc:o-auth
milestone: m-25
dependencies:
  - T-228
priority: low
type: feature
ordinal: 103001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: no existe un login sin contraseña por enlace de un solo uso (magic link), y debe poder activarse o desactivarse por instalación.

Evidencia: decidido 2026-10-01. MagicLinkService de @nestjs/authentication no es reutilizable: consume() llama a SignInService y emite su propia cookie (magic-link.service.js:171). Se usa solo como diseño de referencia (enlace ligado al navegador, hash del token, un solo uso).

Hecho cuando: con la variable del .env del backend activada, el usuario recibe un enlace por email y entra con él; el flujo termina creando hub_session en el punto único que define T-228. Con la variable desactivada, el endpoint no existe y la SPA no muestra la opción. El backend es la única fuente del flag: la SPA lo lee del backend, no de su environment.

Test command: pnpm --filter aurora-back test src/@app/o-auth/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una variable del .env del backend activa o desactiva el magic link
- [ ] #2 Con el magic link activo, el usuario recibe un enlace de un solo uso y caducidad corta, y entra con él
- [ ] #3 El enlace solo funciona en el navegador que lo pidió; uno usado o caducado se rechaza con error i18n
- [ ] #4 La respuesta a la solicitud es idéntica exista o no el email
- [ ] #5 Con el magic link desactivado, el endpoint responde como inexistente y la SPA no muestra la opción
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
