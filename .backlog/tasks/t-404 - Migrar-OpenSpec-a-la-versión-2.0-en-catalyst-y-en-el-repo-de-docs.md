---
id: T-404
title: Migrar OpenSpec a la versión 2.0 en catalyst y en el repo de docs
status: Done
assignee: []
created_date: '2026-11-15T10:39:00Z'
updated_date: '2026-11-16T07:38:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies: []
priority: medium
type: chore
ordinal: 276001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: OpenSpec 2.0.0 (11-11-2026) elimina los comandos /opsx:* y mueve las skills a .agents/skills/ con enlaces en .claude/skills/. Seguimos en 1.11.0, y el harness, la plantilla de scaffolds y el repo de docs nombran /opsx:* en sus reglas.
Evidencia: notas de v2.0.0 (gh release view v2.0.0 -R Fission-AI/OpenSpec). Prueba con 2.0 sobre una copia: config.yaml se lee igual (rules.tasks incluido), validate verde en 223 specs, archive y formato de specs sin cambios; openspec update --dry-run borra los 5 .claude/commands/opsx/*.md. Riesgos sin medir: (1) la guía de tareas de 2.0 («sin grupo final de tests/docs», «## Workflow follow-up») frente a nuestras reglas de verificación final y de documentación post-archive; (2) el packager copia .claude/** pero no .agents/, posibles enlaces rotos en scaffolds.
Hecho cuando: catalyst y docs están en 2.0, ninguna regla ni página nombra /opsx:*, y los dos riesgos están medidos y resueltos.

Test command: pnpm test:packager

Files to touch:
- .agents/skills/
- .claude/commands/opsx/
- .claude/skills/
- CLAUDE.md
- openspec/config.yaml
- .claude/hooks/check-required-setup.ts
- scripts/backlog/prompt.ts
- scripts/packager/
- packages/cli/src/templates/monorepo/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 OpenSpec 2.0 instalado en global y openspec update aplicado en catalyst y en el repo de docs
- [x] #2 Medido con un change real cómo encaja la guía de tareas de 2.0 con nuestras reglas de verificación final y de documentación post-archive; el resultado queda en config.yaml
- [x] #3 Medido el packager tras el update: los scaffolds reciben skills válidas, sin enlaces rotos
- [x] #4 Ningún CLAUDE.md, skill, hook, script ni plantilla de scaffold nombra /opsx:*
- [x] #5 Repo de docs: catalyst-docs-from-spec, README, CLAUDE.md y las 6 páginas (ES y EN) sin /opsx:*
- [x] #6 REGISTRY.md regenerado con catalyst-update-skill-registry
- [x] #7 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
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
Paquete (5.3): hipótesis D6 confirmada, packager sin cambios (skills como ficheros regulares, sin enlaces simbólicos ni .agents/ en el espejo; commands/opsx eliminado; test:packager 513/0).

Revisión de procesos y reglas (7.1): /processes:check → sin cambios; /business-rules:check → sin cambios (0 reglas impactadas; el diff no toca ningún BC).

Evidencia de los criterios de aceptación (rama task/T-404):
- #1: openspec --version = 2.0.0 en global; openspec update aplicado en catalyst (7cb3e11de) y en docs (73b6885); .claude/skills/openspec-* son enlaces a .agents/skills/; .claude/commands/opsx/ eliminado en ambos.
- #2: medido con migrate-openspec-to-v2: SPEC CONFORMITY y verificación final son comprobaciones de integración, permitidas en el último grupo; comentario en presente sobre la regla en openspec/config.yaml. Las reglas post-archive pasan de rules.tasks a operations.archive.guidance (resultado en la tarea de Backlog).
- #3: packager sin cambios (5.3): el espejo recibe SKILL.md regulares, sin enlaces ni .agents/; test:packager 514/0. Drift check de CI vigila .agents/**.
- #4: grep de opsx en el árbol: solo exclusiones del diseño (.agents generados, specs principales que cambian al archivar, comentario histórico del handler de hub, etiqueta de prueba path:opsx); 0 'opsx:' en packages/cli/src/templates/monorepo.
- #5: docs sin /opsx fuera del archivo y de .agents; pnpm verify OK (300 enlaces). PR de docs: https://github.com/avvale/aurora-catalyst-docs/pull/9
- #6: REGISTRY.md regenerado con catalyst-update-skill-registry en ambos repos, tras arreglar el generador del índice (enlaces simbólicos) y añadir find -L a la skill.
- #7: /processes:check → sin cambios; /business-rules:check → sin cambios.
Verificación: test:backlog 1565/0, test:hooks 223/0, test:contracts 136/0, test:packager 514/0, test:skills-index 22/0, openspec validate 231/0; judgment-day (un juez) + /code-review high → 6 hallazgos verificados y corregidos, ronda 2 aprobada. Prettier OK en packages/cli; hr:lint-barrels sin violaciones en ficheros del diff (las 9 existentes son previas, backend/frontend).

PR de catalyst: https://github.com/avvale/aurora-catalyst/pull/724

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #724

Archive: change archivado como 2026-11-16-migrate-openspec-to-v2, specs sincronizadas (PR https://github.com/avvale/aurora-catalyst/pull/725).
Business rules (guía del archive): /business-rules:promote → sin cambios (la propuesta declara None).

Documentación técnica (guía del archive): catalyst-docs-from-spec → sin cambios (las páginas ya quedaron al día en el PR de docs #9; pnpm verify OK).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-16T07:11:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
