---
id: T-309
title: El andamiaje instala una versión de @types/mjml que existe
status: In Progress
assignee: []
created_date: '2026-10-22 10:54'
updated_date: '2026-10-22 11:02'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:packager'
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/514'
  - 'https://github.com/avvale/aurora-catalyst/actions/runs/39752286272'
priority: high
type: bug
ordinal: 180001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el job Scaffold build check falla en todas las PR desde el 2026-10-22. catalyst new instala sin lockfile y resuelve @types/mjml@4.18.0, que pide @types/mjml-core ~4.18, una versión que no existe. La app recién generada no instala.

Evidencia: PR #514, run 39752286272: ERR_PNPM_NO_MATCHING_VERSION @types/mjml-core@~4.18. Cadena: @nestjs-modules/mailer@2.3.7 declara opcional @types/mjml ^4.7.4; @types/mjml@4.18.0 se publicó el 2026-10-21 06:06 UTC y pasó la espera de 24 h de minimumReleaseAge el 2026-10-22 06:06 UTC. @types/mjml@5.4.0 pide @types/mjml-core ~5.4, que tampoco existe (última: 5.1.0). El monorepo no falla porque su lockfile fija @types/mjml@4.7.4.

Hecho cuando: un proyecto nuevo instala @types/mjml@4.7.4 y Scaffold build check vuelve a verde.

Test command: pnpm test:packager

Files to touch:
- pnpm-workspace.yaml
- pnpm-lock.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm-workspace.yaml fija @types/mjml a 4.7.4 en overrides, con una línea que explica el porqué
- [ ] #2 El espejo del packager (packages/cli/src/templates/monorepo/pnpm-workspace.yaml) lleva la misma fijación, regenerado con node scripts/packager/publish.mjs
- [ ] #3 El job Scaffold build check pasa en la PR (catalyst new + pnpm install sin ERR_PNPM_NO_MATCHING_VERSION)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
