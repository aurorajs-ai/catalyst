---
id: T-186
title: Retirar el modo de desarrollo Framework/Solution del harness
status: Done
assignee: []
created_date: '2026-09-24 14:56'
updated_date: '2026-09-24 16:04'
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
- blueprint/harness-rules/dev-modes.md
- blueprint/harness-rules/modules.md
- blueprint/harness-rules/types-acl.md
- blueprint/harness-rules-index.json
- docs/harness-rules/INDEX.md
- frontend/.claude/skills/catalyst-component-catalog/SKILL.md
- frontend/.claude/skills/catalyst-component-story-composer/SKILL.md
- frontend/.claude/skills/catalyst-project-structure/SKILL.md
- packages/cli/src/templates/monorepo/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los ficheros del comando /catalyst-dev-mode y del script catalyst-dev-mode.sh no existen, y settings.json ya no registra el hook de SessionStart que lo inyectaba
- [x] #2 La barra de estado ya no muestra el modo
- [x] #3 CLAUDE.md no tiene la sección Development Modes, y las dos restricciones que sí aplicaban (packages/cli es del generador y packages/core-* son supervisados) siguen escritas donde se aplican
- [x] #4 HR-MODES-001 queda derogada según el procedimiento de harness-rules-guard, y hr:generate y hr:check pasan
- [x] #5 Ningún fichero fuera de openspec/changes y .backlog menciona Framework mode, Solution mode ni catalyst-dev-mode, comprobado con rg
- [x] #6 El espejo del packager está regenerado y la puerta Check mirror del CI pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (commit 77bd1cba2, rama task/T-186):
- AC1: borrados .claude/commands/catalyst-dev-mode.md y .claude/scripts/catalyst-dev-mode.sh; .claude/settings.json ya no registra ese hook de SessionStart.
- AC2: .claude/scripts/status-line.sh ya no lee el fichero ni pinta el segmento del modo.
- AC3: CLAUDE.md sustituye «Development Modes» por «Framework packages and the generator»: packages/core-* supervisados (SUPERVISED_ONLY_PATHS) y packages/cli marcado para revisión humana al despachar (HUMAN_REVIEW_PATHS, scripts/backlog/guards.ts:213).
- AC4: HR-MODES-001 derogada en blueprint/harness-rules/dev-modes.md con su sección Derogación; pnpm hr:generate (16 reglas, 4 derogadas) y pnpm hr:check (exit 0).
- AC5: rg sin menciones que sean instrucciones. Quedan solo la regla derogada (se conserva por el procedimiento de derogación), su índice generado y una nota fechada de packages/cli/notes/.
- Tests: pnpm test:hooks 214/214.
- Revisión: judgment-day un juez + /code-review medium. Ronda 1: 3 WARNING reales verificados (claim erróneo sobre packages/cli, narrativa antes/ahora, .catalyst-dev-mode sobrante) + 2 sugerencias; arreglados. Ronda 2: APPROVED, 1 WARNING teórico (el espejo y .claude/ dentro de packages/cli siguen rechazados al despachar; fallo ruidoso).
- Ficheros fuera de Files to touch, todos por el AC5: frontend/CLAUDE.md, packages/core-front/CLAUDE.md, openspec/specs/core-front-workspace-package/spec.md, .claude/skills/catalyst-cli/references/origin-conciliation.md, backend/src/database/migrations/drizzle/README.md y dos comentarios de código en northwind (northwind.routes.ts, shipment-list.component.ts).
- Pendiente tras el merge: borrar el .catalyst-dev-mode sobrante del checkout principal.

## Registro de ejecución

- **Modo:** supervisada — toca rutas con segmento `.claude/`, que el despachador rechaza en los dos carriles
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #303

AC6: node scripts/packager/publish.mjs regeneró el espejo, y en la PR #303 pasan todas las comprobaciones, incluida check (Check mirror <-> source drift).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-24 16:04
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
