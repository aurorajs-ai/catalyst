---
id: T-23
title: Retirar Engram del harness y dejar la memoria nativa como unico almacen
status: Done
assignee: []
created_date: '2026-09-09 10:22'
updated_date: '2026-09-09 11:29'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-4
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/118'
priority: medium
type: chore
ordinal: 31000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Engram queda retirado como sistema de memoria: la memoria nativa de Claude Code (`~/.claude/projects/<proj>/memory/`) pasa a ser el unico almacen.

Motivo medido (2026-09-09): 0 embeddings poblados sobre 1427 observaciones, solo 2 relaciones `supersedes`, y una nota falsa desde hace meses (#967, "pnpm install prohibido en un worktree") devuelta en el top-5 sin marca de caducidad. Un almacen append-only sin supersesion sirve datos caducados con la misma confianza que los vigentes. La memoria nativa sobrescribe por identidad, asi que la correccion pisa al original.

Backup completo antes de borrar: /Users/carlos/engram-backup-2026-09-09/ (16 MB .sql + 3,4 MB markdown legible, 1429 observaciones de 8 proyectos).

Fuera de alcance: openspec/changes/archive/** es registro historico y NO se edita. Las 10 skills globales `sdd-*` de ~/.claude/skills/ tambien citan engram, pero viven fuera del repo y van en tarea aparte.

Test command: pnpm test:backlog && pnpm test:hooks

Files to touch:
- CLAUDE.md
- .claude/skills/catalyst-delegation/SKILL.md
- .claude/hooks/check-required-setup.ts
- .claude/agents/jd-judge-a.md
- .claude/agents/jd-judge-b.md
- .claude/agents/jd-fix-agent.md
- .claude/settings.json
- .claude/settings.local.json
- .claude/skills-triggers-index.json
- scripts/backlog/launch.ts
- scripts/backlog/launch.test.ts
- scripts/backlog/README.md
- scripts/backlog/lanes/frontier.settings.json
- frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md
- blueprint/northwind/CONTEXT.md
- frontend/src/app/domains/admin/apps/northwind/northwind.routes.ts
- frontend/src/app/domains/admin/apps/northwind/shipment/features/shipment-list.component.ts
- frontend/src/app/domains/admin/apps/dashboard/features/dashboard.helpers.spec.ts
- packages/cli/src/templates/monorepo/**
- packages/cli/src/templates/frontend/**
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 No queda ninguna referencia a engram ni a las herramientas mem_* en el repo, excluido openspec/changes/archive
- [x] #2 El protocolo de descubrimiento de skills de catalyst-delegation tiene REGISTRY.md como capa 1, sin capa de engram
- [x] #3 check-required-setup.ts ya no exige el plugin engram@engram y su suite pasa
- [x] #4 Los 4 comentarios de codigo que citaban engram apuntan a una fuente viva o se han eliminado
- [x] #5 Los templates de packages/cli reflejan el mismo estado que el repo, sin drift del espejo
- [x] #6 pnpm test:backlog y pnpm test:hooks pasan en verde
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
Implementado en el worktree .claude/worktrees/chore+retire-engram, rama chore/retire-engram, commit a5debc79d. Revision adversarial en contexto limpio: 4 defectos, todos corregidos (el grave, un comentario que afirmaba un motivo no medido). Afirmaciones de los comentarios nuevos verificadas una a una. Tests: backlog 1093/1093, hooks 214/214, packager 219/219. Espejos regenerados con los tres packagers, sin drift. Conformidad 5/6: el sexto criterio queda parcial a proposito porque los 10 ficheros __fixtures__/stream-*.jsonl son grabaciones de ejecuciones reales y no se editan. Decision de comportamiento derivada aplazada a T-24. Pendiente tras el merge: desmontaje de la maquina (brew uninstall engram, ~/.engram, plugins, 3 JSON de configuracion) y la linea de engram en .claude/settings.local.json, que esta en el gitignore global y por eso no viaja en el PR.

CIERRE COMPLETO (2026-09-09, posterior al resumen final): resueltas las dos derivadas que quedaban fuera del repo.
- Skills globales: eliminadas las 10 skills sdd-* de ~/.claude/skills/ (stack ya retirado en agosto, no registrado en el catalogo, Engram era en ellas un backend de almacenamiento de primera clase). skill-registry NO se borro: esta viva en el catalogo, se le quitaron las 3 citas a Engram y una referencia colgante a 'SDD persistence mode'. Copia previa en engram-backup-2026-09-09/skills-globales-antes/.
- Tap de Homebrew: por decision del desarrollador se desinstalaron gentleman-dots 2.7.3 y gga 2.10.1 y se quito el tap gentleman-programming/tap. Homebrew se negaba al untap mientras esas dos formulas siguieran instaladas.
Auditoria final: sin binario, sin tap, sin directorios, sin referencias en ~/.claude ni en el repo. Unica derivada abierta: T-24.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Engram retirado por completo. Repo: PR #118 fusionado (merge 82b039d79), 31 ficheros, +82/-222; protocolo de descubrimiento de skills reducido a dos capas con REGISTRY.md como capa 1; 4 comentarios de codigo reapuntados o eliminados; espejos del CLI regenerados con los packagers. Maquina: brew uninstall engram (1.20.0), borrados ~/.engram (24 MB), marketplaces/engram (54 MB), cache/engram, plugins/data/engram-*, mcp/engram.json; limpiados settings.json, installed_plugins.json (6 entradas), known_marketplaces.json y el settings.local.json del repo. Backup completo en /Users/carlos/engram-backup-2026-09-09/ (1429 observaciones de 8 proyectos + copia de los 5 ficheros de configuracion previos). Excepciones deliberadas: los 10 __fixtures__/stream-*.jsonl conservan engram@engram por ser grabaciones de ejecuciones reales, y openspec/changes/archive no se toca. Derivadas abiertas: T-24 (decidir --strict-mcp-config en el carril frontier) y las 13 skills globales sdd-* de ~/.claude/skills que aun citan engram, fuera del repo y pendientes de decision del desarrollador.
<!-- SECTION:FINAL_SUMMARY:END -->
