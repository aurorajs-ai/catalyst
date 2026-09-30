---
id: T-225
title: >-
  Crear una aplicación limpia con catalyst new que aprovisiona IAM, migra desde
  cero y arranca
status: To Do
assignee: []
created_date: '2026-09-30 21:51'
updated_date: '2026-09-30 21:51'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:infra'
milestone: m-21
dependencies:
  - T-176
references:
  - T-170
documentation:
  - PRD del portal
priority: medium
type: chore
ordinal: 97001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la aplicación de ACME parte de una instancia creada con catalyst new. Antes de instalar en ella los contextos de producto, la instancia limpia tiene que arrancar sola. T-176 solo exige que el andamiaje compile, no que la aplicación aprovisione IAM, migre y arranque.
Evidencia: PRD ACME sección 5.2, Setup del proyecto (new + provision + IAM base). Se separa de T-170 el 2026-09-30 a petición del propietario.
Hecho cuando: una aplicación recién creada con catalyst new aprovisiona IAM base, migra la base de datos desde cero y arranca, sin pasos manuales no documentados.

Test command: pnpm cli:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 catalyst new crea la aplicación, backend y frontend, sin pasos manuales no documentados
- [ ] #2 La aplicación aprovisiona IAM base, migra la base de datos desde cero y arranca
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
