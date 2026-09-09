---
id: T-23
title: Retirar Engram del harness y dejar la memoria nativa como unico almacen
status: In Progress
assignee: []
created_date: '2026-09-09 10:22'
updated_date: '2026-09-09 10:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-4
dependencies: []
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
- cliter/northwind/CONTEXT.md
- frontend/src/app/domains/admin/apps/northwind/northwind.routes.ts
- frontend/src/app/domains/admin/apps/northwind/shipment/features/shipment-list.component.ts
- frontend/src/app/domains/admin/apps/dashboard/features/dashboard.helpers.spec.ts
- packages/cli/src/templates/monorepo/**
- packages/cli/src/templates/frontend/**
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 No queda ninguna referencia a engram ni a las herramientas mem_* en el repo, excluido openspec/changes/archive
- [ ] #2 El protocolo de descubrimiento de skills de catalyst-delegation tiene REGISTRY.md como capa 1, sin capa de engram
- [ ] #3 check-required-setup.ts ya no exige el plugin engram@engram y su suite pasa
- [ ] #4 Los 4 comentarios de codigo que citaban engram apuntan a una fuente viva o se han eliminado
- [ ] #5 Los templates de packages/cli reflejan el mismo estado que el repo, sin drift del espejo
- [ ] #6 pnpm test:backlog y pnpm test:hooks pasan en verde
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
