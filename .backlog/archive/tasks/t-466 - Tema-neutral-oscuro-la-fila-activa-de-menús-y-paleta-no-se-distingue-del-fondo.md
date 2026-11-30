---
id: T-466
title: >-
  Tema neutral oscuro: la fila activa de menús y paleta no se distingue del
  fondo
status: To Do
assignee: []
created_date: '2026-11-30T22:34:53Z'
updated_date: '2026-11-30T22:39:29Z'
labels:
  - tier:minor
  - lane:local
  - path:direct
  - mode:headless
  - bc:framework
milestone: m-11
dependencies: []
references:
  - T-465
priority: medium
type: bug
ordinal: 340001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en el tema neutral en modo oscuro, la fila activa de la paleta de comandos (y de cualquier lista que use bg-muted sobre bg-popover) tiene el mismo color que el fondo. El usuario cree que las flechas no funcionan, porque no ve qué fila está activa.

Evidencia: frontend/src/styles.css, bloque :root.dark .theme-neutral: --popover (línea 138) y --muted (línea 144) valen los dos oklch(0.269 0 0). hlm-command-item usa data-selected:bg-muted (frontend/libs/ui/command/src/lib/hlm-command-item.ts:23). Medido en Chrome durante T-465: la fila activa y la paleta dan los dos oklch(0.269 0 0) en getComputedStyle, aunque aria-selected avanza con las flechas. En shadcn, el tema oscuro neutral tiene --popover oklch(0.205 0 0). Es el único bloque de tema con --popover igual a --muted.

Hecho cuando: en el tema neutral oscuro, la fila activa de la paleta se distingue del fondo, y el resto de menús y diálogos se revisan a ojo.

Test command: pnpm --filter aurora-front test --include=src/@aurora/modules/command-palette/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/styles.css
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 En el tema neutral oscuro, --popover y --muted tienen valores distintos, y la fila activa de la paleta se distingue del fondo a simple vista
- [ ] #2 Revisión visual en modo oscuro de la paleta, un menú desplegable y un diálogo: ninguno pierde contraste
- [ ] #3 Los demás temas y el modo claro no cambian
- [ ] #4 Procesos y reglas de negocio de `framework` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-30T22:39:29Z

---

Ya no hace falta: el commit 80d827fde (T-255), ya en main, cambia --popover a oklch(0.205 0 0) en :root.dark .theme-neutral; --muted sigue en oklch(0.269 0 0), así que la fila activa ya se distingue del fondo.

---
<!-- COMMENTS:END -->
