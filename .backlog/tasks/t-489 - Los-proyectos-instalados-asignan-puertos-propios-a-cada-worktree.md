---
id: T-489
title: Los proyectos instalados asignan puertos propios a cada worktree
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-11T20:18:13Z'
updated_date: '2026-12-11T20:18:27Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
priority: medium
type: enhancement
ordinal: 362001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El CLAUDE.md que la plantilla de la CLI envía a los proyectos (tradichem, IAG7) cita scripts/dev-ports.ts, pnpm dev:wt y el enlace de worktree-link.sh en pnpm dev, pero el packager no envía dev.ts ni dev-ports.ts y reescribe dev con la forma antigua. Un worktree de un proyecto instalado arranca en los puertos del checkout principal y choca con él. El motivo original para no enviarlos (maquinaria propia del repo, como worktree-link.sh) caducó: worktree-link.sh se envía desde la CLI 5.1.1.

dev-ports.ts deja de fijar la base 9080/4200 en el código: la lee de frontend/angular.json (define.AURORA_BACKEND_PORT de la configuración local y serve.port, por defecto 4200). tradichem declara 8280/4290; con la base fija, un worktree con N=90 caería en 4290.

Test command: pnpm test:dev-ports

Files to touch:
- scripts/dev-ports.ts
- scripts/dev.ts
- scripts/packager/monorepo.mjs
- package.json
- CLAUDE.md
- packages/cli/src/templates/monorepo/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 dev-ports.ts lee la base de puertos de frontend/angular.json; en catalyst el resultado sigue siendo 9080/4200 y con 8280/4290 un worktree recibe 8280+N/4290+N
- [ ] #2 El packager envía scripts/dev.ts y scripts/dev-ports.ts y emite dev = worktree-link + manual:compile + tsx scripts/dev.ts, y dev:wt
- [ ] #3 dev.ts no lanza el panel core:dev en un proyecto que no declara ese script
- [ ] #4 El espejo de la plantilla está regenerado y el CLAUDE.md enviado describe lo que el proyecto tiene
- [ ] #5 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #6 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
