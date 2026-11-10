---
id: T-380
title: El fichero de cada módulo se llama <módulo>.module.yaml
status: In Progress
assignee: []
created_date: '2026-11-08T18:10:00Z'
updated_date: '2026-11-10T00:11:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:framework
dependencies:
  - T-376
priority: low
type: chore
ordinal: 252001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el fichero que define cada módulo se llama <módulo>.aurora.yaml, casi igual que el aurora.yaml de la raíz (configuración del proyecto), y su nombre dice qué herramienta lo lee, no qué contiene. Contiene el módulo completo: modelo (aggregateProperties), alcance (hasTenant, hasAuditing, hasOAuth), API (additionalApis) y presentación (front:).

Decisión del usuario (exploración de T-371, 2026-11-08): renombrar a <módulo>.module.yaml. El aurora.yaml de la raíz y aurora.lock.yaml NO cambian (convención de configuración de herramienta en la raíz).

Evidencia del alcance: unos 10 700 ficheros citan aurora.yaml, casi todos en la cabecera @source de los generados (4112 backend, 980 frontend, 5384 packages/cli), que se arreglan regenerando; además el código de la CLI que localiza los ficheros (comandos backup, sheets, upgrade, deploy, provision y handlers del generador), skills, rules de enrutado, hooks y 26 specs. Los proyectos instalados necesitan una migración en catalyst upgrade.

Hecho cuando: los 115 ficheros de cliter/ se llaman *.module.yaml, la CLI solo lee ese nombre, catalyst upgrade migra un proyecto instalado, y ninguna referencia viva (fuera de changes archivados) usa *.aurora.yaml. Hacerlo pronto abarata la migración de los proyectos instalados.

Test command: pnpm cli:test

Files to touch:
- cliter/
- packages/cli/src/
- packages/cli/src/templates/
- backend/src/
- frontend/src/
- .claude/
- openspec/specs/
- CLAUDE.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los ficheros de módulo de cliter/ se llaman <módulo>.module.yaml y la CLI solo lee ese nombre
- [ ] #2 catalyst upgrade renombra los ficheros de un proyecto instalado
- [ ] #3 Ninguna referencia viva fuera de changes archivados usa *.aurora.yaml; aurora.yaml de la raíz y aurora.lock.yaml no cambian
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
Change OpenSpec: rename-module-files-to-module-yaml (rama task/T-380). Decisiones de la exploración (2026-11-10): migración en catalyst upgrade antes del merge (renombra, reescribe @source, recalcula el lock solo si coincidía), commit propio, árbol sucio = parada; upgrade no toca docs del desarrollador.
<!-- SECTION:NOTES:END -->
