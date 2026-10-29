---
id: T-334
title: Decidir el marcador de vídeo de «Editar una clave-valor»
status: To Do
assignee: []
created_date: '2026-10-29T10:56:00Z'
labels:
  - tier:minor
  - lane:local
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/567
priority: low
type: docs
ordinal: 206001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el capítulo piloto de key-value tiene un marcador de vídeo en la sección «Editar una clave-valor». Editar repite casi todos los pasos de «Crear», que ya tiene su propio vídeo, así que un segundo vídeo puede no aportar nada.

Evidencia: cliter/tools/manual/es/key-value.md:76 (<!-- video: editar-una-clave-valor -->). En la revisión del piloto de T-325 se propuso quitarlo, pero el dueño no lo confirmó.

Hecho cuando: el dueño decide si se conserva o se quita el marcador, y el capítulo refleja esa decisión.

Test command: pnpm test:manual

Files to touch:
- cliter/tools/manual/es/key-value.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El dueño decide si se conserva o se quita el marcador de vídeo de la sección «Editar una clave-valor»
- [ ] #2 cliter/tools/manual/es/key-value.md refleja esa decisión y pnpm test:manual pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
