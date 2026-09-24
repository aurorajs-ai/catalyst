---
id: T-186
title: Retirar el modo de desarrollo Framework/Solution del harness
status: In Progress
assignee: []
created_date: '2026-09-24 14:56'
updated_date: '2026-09-24 15:11'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:harness'
dependencies: []
priority: low
type: chore
ordinal: 62001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el conmutador `/catalyst-dev-mode` y el fichero `.catalyst-dev-mode` no deciden nada. Solo los leen el hook de SessionStart, que inyecta un texto de mentalidad, y la barra de estado. Ninguna guarda, el despachador, el CI ni `architecture-checkpoint.ts` lo leen. Sus reglas ya las cubren las reglas de oro y la puerta de artefactos. Mantenerlo cuesta lectura en `CLAUDE.md`, una HR y referencias en varias skills.

Evidencia: medición del 2026-09-24. Seis sesiones `claude -p` con la misma petición ambigua (elementos NULL en `iam_account.d_tenants`), dos por condición: Framework, Solution y sin modo (sin hook y sin la sección de `CLAUDE.md`). Las seis decidieron lo mismo, citando las reglas de oro 2 y 3, y ninguna mencionó el modo. Memoria: `project_dev_mode_measured_redundant.md`.

Hecho cuando: ningún fichero del harness menciona el modo de desarrollo, y lo que aportaba de verdad (Framework mode posee `packages/cli/` y `packages/core-*` son supervisados) queda donde ya se aplica.

Test command: pnpm test:hooks

Files to touch:
- CLAUDE.md
- README.md
- .gitignore
- openspec/config.yaml
- openspec/specs/harness-rules-catalog/spec.md
- .claude/commands/catalyst-dev-mode.md
- .claude/scripts/catalyst-dev-mode.sh
- .claude/scripts/status-line.sh
- .claude/settings.json
- .claude/hooks/architecture-checkpoint.ts
- .claude/hooks/architecture-checkpoint.test.ts
- .claude/rules/route-eta.md
- .claude/rules/scope-cli.md
- .claude/skills/REGISTRY.md
- .claude/skills/catalyst-cli/SKILL.md
- .claude/skills/catalyst-langs/SKILL.md
- .claude/skills/catalyst-update-skill-registry/SKILL.md
- .claude/skills/harness-rules-guard/SKILL.md
- .claude/skills/harness-rules-guard/references/enforcement.md
- .claude/skills/harness-rules-guard/references/format.md
- cliter/harness-rules/dev-modes.md
- cliter/harness-rules/modules.md
- cliter/harness-rules/types-acl.md
- cliter/harness-rules-index.json
- docs/harness-rules/INDEX.md
- frontend/.claude/skills/catalyst-component-catalog/SKILL.md
- frontend/.claude/skills/catalyst-component-story-composer/SKILL.md
- frontend/.claude/skills/catalyst-project-structure/SKILL.md
- packages/cli/src/templates/monorepo/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los ficheros del comando /catalyst-dev-mode y del script catalyst-dev-mode.sh no existen, y settings.json ya no registra el hook de SessionStart que lo inyectaba
- [ ] #2 La barra de estado ya no muestra el modo
- [ ] #3 CLAUDE.md no tiene la sección Development Modes, y las dos restricciones que sí aplicaban (packages/cli es del generador y packages/core-* son supervisados) siguen escritas donde se aplican
- [ ] #4 HR-MODES-001 queda derogada según el procedimiento de harness-rules-guard, y hr:generate y hr:check pasan
- [ ] #5 Ningún fichero fuera de openspec/changes y .backlog menciona Framework mode, Solution mode ni catalyst-dev-mode, comprobado con rg
- [ ] #6 El espejo del packager está regenerado y la puerta Check mirror del CI pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
