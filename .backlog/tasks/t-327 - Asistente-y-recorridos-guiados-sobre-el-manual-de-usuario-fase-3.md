---
id: T-327
title: Asistente y recorridos guiados sobre el manual de usuario (fase 3)
status: To Do
assignee: []
created_date: '2026-10-28T21:50:00Z'
updated_date: '2026-10-28T21:50:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies:
  - T-326
documentation:
  - openspec/changes/add-in-app-user-manual/proposal.md
  - openspec/changes/add-in-app-user-manual/design.md
priority: low
type: feature
ordinal: 199001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Esta fase añade un asistente que responde solo desde secciones del manual elegidas por id, con citas, a través de un puerto neutro con un adaptador por proveedor, interruptor, tope mensual y clave cifrada en key-value; y recorridos guiados por pantalla con driver.js sobre atributos data-tour emitidos por el generador, con el estado de vistos en meta.tours del usuario mediante una mutación de autoservicio acotada.

Cambio OpenSpec: openspec/changes/add-in-app-user-manual (grupos 8 a 10 de tasks.md).

Test command: pnpm --filter aurora-back test src/@aurora/modules/manual/

Files to touch:
- backend/src/@aurora/modules/manual/
- backend/src/@config/manual/
- backend/src/@api/iam/account/
- backend/test/acceptance/iam/
- frontend/src/@aurora/modules/manual/
- packages/cli/src/templates/codegen/partials/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El asistente rechaza contexto en texto libre y descarta ids de secciones sin permiso
- [ ] #2 Cada respuesta cita las secciones usadas y el panel enlaza cada cita
- [ ] #3 Con el interruptor apagado o el tope alcanzado no se llama al proveedor; la clave nunca sale del backend
- [ ] #4 Cada adaptador pasa la batería de contrato compartida
- [ ] #5 iamUpdateMeTourState escribe solo meta.tours de la cuenta del token, es idempotente y valida el id
- [ ] #6 Las pantallas generadas llevan data-tour=<bc>.<module>.<role> en sus elementos estables
- [ ] #7 Un recorrido arranca una vez por usuario, en cualquier dispositivo, y se puede repetir desde la ayuda
- [ ] #8 Pasan /security-review y judgment-day con /code-review high
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
