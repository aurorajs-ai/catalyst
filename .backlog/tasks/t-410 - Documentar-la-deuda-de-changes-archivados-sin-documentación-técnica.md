---
id: T-410
title: Documentar la deuda de changes archivados sin documentación técnica
status: In Progress
assignee: []
created_date: '2026-11-16T08:39:00Z'
updated_date: '2026-11-16T08:41:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:docs
dependencies: []
priority: low
type: docs
ordinal: 282001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los changes archivados antes del paso de documentación técnica (05-08-2026 a 13-11-2026) nunca pasaron por catalyst-docs-from-spec. El sitio de docs solo recibió contenido en 8 días de ese periodo, así que puede describir un framework que ya no existe.
Evidencia: 120 changes archivados en el periodo; unos 110 técnicos (medición del 14-11-2026, criterio: tocan packages/, @aurora, .claude/, scripts/, CLAUDE.md u openspec/config.yaml). Docs con commits en 8 días distintos desde el 05-08-2026.
Hecho cuando: cada change del periodo tiene su resultado registrado (sin cambios | PR de docs), las páginas desfasadas están corregidas, y las notas evalúan el proceso (tiempo por change, falsos positivos del criterio técnico, fallos de la skill).

Test command: pnpm test

Files to touch:
- (repo aurora-catalyst-docs) src/content/docs/en/
- (repo aurora-catalyst-docs) src/content/docs/es/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Lista medida de los changes archivados del 05-08-2026 al 13-11-2026, cada uno clasificado como técnico o de BC con su motivo
- [ ] #2 Cada change técnico pasó por catalyst-docs-from-spec (modo A) con resultado registrado: sin cambios | PR de docs
- [ ] #3 Las páginas EN y ES que describían un comportamiento retirado están corregidas o eliminadas
- [ ] #4 pnpm test y pnpm verify del repo de docs en verde
- [ ] #5 Notas con la evaluación del proceso: tiempo medio por change, changes mal clasificados por el criterio técnico y fallos o huecos de la skill
- [ ] #6 Procesos y reglas de negocio de `docs` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
