---
id: T-327
title: Recorridos guiados sobre el manual de usuario (fase 3a)
status: In Progress
assignee: []
created_date: '2026-10-28T21:50:00Z'
updated_date: '2026-10-29T22:06:00Z'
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
Esta fase añade recorridos guiados por pantalla con driver.js sobre atributos data-tour emitidos por el generador, con el estado de vistos en meta.tours del usuario mediante una mutación de autoservicio acotada. Va antes del asistente (fase 3b), porque el asistente ofrece el recorrido de la pantalla de cada sección que cita.

Cambio OpenSpec: openspec/changes/add-in-app-user-manual (grupo 9 de tasks.md).

Test command: pnpm --filter aurora-back test src/@api/iam/account/

Files to touch:
- backend/src/@api/iam/account/
- backend/src/@app/iam/account/
- backend/test/acceptance/iam/
- packages/cli/src/templates/codegen/partials/
- frontend/src/@aurora/modules/manual/
- frontend/src/app/domains/admin/apps/iam/account/
- frontend/package.json
- pnpm-lock.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 iamAddMeMetaItems e iamRemoveMeMetaItems escriben solo la lista de su clave en meta de la cuenta del token, rechazan claves fuera del catálogo de iam y elementos inválidos, y son idempotentes
- [ ] #2 Las pantallas generadas llevan data-tour=<bc>.<module>.<role> en sus elementos estables
- [ ] #3 Un recorrido arranca una vez por usuario, en cualquier dispositivo, y se puede repetir desde la ayuda
- [ ] #4 Pasan /security-review y judgment-day con /code-review high
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
