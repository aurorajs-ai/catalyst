---
id: T-489
title: Los proyectos instalados asignan puertos propios a cada worktree
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-11T20:18:13Z'
updated_date: '2026-12-11T20:49:27Z'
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
- [x] #1 dev-ports.ts lee la base de puertos de frontend/angular.json; en catalyst el resultado sigue siendo 9080/4200 y con 8280/4290 un worktree recibe 8280+N/4290+N
- [x] #2 El packager envía scripts/dev.ts y scripts/dev-ports.ts y emite dev = worktree-link + manual:compile + tsx scripts/dev.ts, y dev:wt
- [x] #3 dev.ts no lanza el panel core:dev en un proyecto que no declara ese script
- [x] #4 El espejo de la plantilla está regenerado y el CLAUDE.md enviado describe lo que el proyecto tiene
- [x] #5 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #6 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Criterios con evidencia:
1. readBasePorts (scripts/dev-ports.ts) lee AURORA_BACKEND_PORT de build.configurations.local y el puerto de serve (local > options > 4200). Medido: catalyst 9080/4200, tradichem 8280/4290; tests de dev-ports.test.ts.
2. monorepo.mjs copia scripts/dev.ts y scripts/dev-ports.ts; la plantilla emite dev = worktree-link + manual:compile + tsx scripts/dev.ts y dev:wt (monorepo.test.mjs, monorepo-mirror-artifacts.test.mjs).
3. buildDevPanes añade core solo si package.json declara core:dev; 3 tests que fallan si la puerta se rompe.
4. Espejo regenerado (cmp idéntico dev.ts, dev-ports.ts, CLAUDE.md); el párrafo del Worktree Gate ya no cita 9080/4200, tres procesos ni :4200.
5. bc:cli no tiene catálogo de procesos ni de reglas (no existe blueprint/cli): sin cambios.
6. Docs: pendiente; modo B de catalyst-docs-from-spec tras la fusión.
Gates: test:dev-ports 21/21, test:packager 533/533; judgment-day 1 juez (ronda 1: 1 WARNING real corregido + hueco de test cubierto; ronda 2: APPROVED); /code-review medium: 1 hallazgo (JSONC en angular.json) refutado por YAGNI, sin incidente.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #846

Docs: actualizada en aurorajs-ai/docs#37 (guía onboard-developer, EN y ES).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-11T20:48:55Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
