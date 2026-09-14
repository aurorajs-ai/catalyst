---
id: T-67
title: >-
  Definir el bloque de cierre «Registro de ejecución» en la skill
  catalyst-backlog
status: Done
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 07:07'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies: []
documentation:
  - .backlog/docs/doc-6 - PRD-—-Agente-supervisor-aurora-supervisor.md
priority: high
type: docs
ordinal: 66000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al cerrar una tarea nadie registra cómo fue la ejecución (modo elegido, reintentos, correcciones, intervenciones humanas, fallos de entorno). Sin ese dato, la decisión headless/supervisada del futuro supervisor sería tan ambigua como hoy.

Evidencia: PRD doc-6 §6 (fase 0). El despachador deja `.backlog/.dispatch/<id>/intento-N` y el cuerpo de la PR; una tarea supervisada en conversación no deja nada estructurado.

Hecho cuando: la skill `catalyst-backlog` define el bloque «Registro de ejecución» con campos fijos y su plantilla está copiada en el PRD.

Modo: supervisada. Toca `.claude/`, que ningún carril del despachador puede escribir.

Artefactos nuevos permitidos: la convención «Registro de ejecución» dentro de la skill `catalyst-backlog` (sección nueva); ningún fichero ni categoría nueva.

Test command: pnpm test:skills-index

Files to touch:
- .claude/skills/catalyst-backlog/SKILL.md
- .claude/skills/REGISTRY.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La skill define el bloque con estos campos fijos: modo y motivo, resultado del intento 1, rondas de corrección y revisor, arreglos posteriores al merge, intervenciones humanas y tipo, fallos de entorno separados de la idoneidad, tiempo de ciclo, fuente
- [x] #2 El bloque es idéntico para headless y supervisada, se añade con --append-notes al pasar a Done, y un campo sin dato se escribe como desconocido
- [x] #3 REGISTRY.md regenerado con catalyst-update-skill-registry
- [x] #4 El PRD doc-6 §6 contiene la plantilla final, idéntica a la de la skill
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
## Evidencia de los criterios de aceptación

- AC#1 — `.claude/skills/catalyst-backlog/SKILL.md` §12.1: los ocho campos, en el orden del PRD.
- AC#2 — §12 (tabla de autores: idéntico en headless y supervisada), §12.3 (`--append-notes` al pasar a `Done`), §12.2 regla 3 (campo sin dato = `desconocido`).
- AC#3 — `REGISTRY.md`: 40 `SKILL.md` en disco frente a 40 entradas en el registro; sin deriva.
- AC#4 — plantilla de la skill y plantilla del PRD comparadas con `diff`: sin diferencias.

Verificación: `pnpm test:skills-index` — 21 pruebas, 0 fallos.

PR: https://github.com/avvale/aurora-catalyst/pull/185

## Definition of Done — evidencia (2026-09-14)

- DoD#1 — `pnpm test:skills-index` en el worktree `task+T-67`, cabecera `998504b1d`: 21 pruebas, 21 pasan, 0 fallos.
- DoD#2 — Prettier no cubre `.claude/**/*.md`: el script raíz `format` solo ejecuta `aurora-back` y `aurora-front`. Sin barrels en el diff. No aplica.
- DoD#3 — Los cuatro AC marcados con su evidencia en la nota anterior; plantilla de la skill y del PRD comparadas con `diff`: idénticas.
- DoD#4 — PR #185 abierta a `main`. CI en verde en `998504b1d`: `check` (deriva del espejo) y `test` pasan.

## Corrección de la PR

- Fallo inicial: `Check mirror <-> source drift`. La skill y el registro cambiaron en `.claude/` sin regenerar la copia de `packages/cli/src/templates/monorepo/.claude/`.
- Arreglo: `node scripts/packager/publish.mjs` en el worktree; commit `998504b1d` con los tres ficheros del espejo.

## Registro de ejecución

- **Modo:** supervisada — toca `.claude/`, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #185
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 07:07
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
