---
id: T-338
title: Asistente sobre el manual de usuario (fase 3b)
status: In Progress
assignee: []
created_date: '2026-10-29T12:54:00Z'
updated_date: '2026-10-29T23:34:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies:
  - T-327
  - T-339
documentation:
  - openspec/changes/add-in-app-user-manual/proposal.md
  - openspec/changes/add-in-app-user-manual/design.md
priority: low
type: feature
ordinal: 199501
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El usuario necesita preguntar en lenguaje natural sin saber de antemano qué pantalla tiene la respuesta. Esta fase añade un asistente en el panel de ayuda que responde solo desde secciones del manual elegidas por id, con citas, a través de un puerto neutro con un adaptador por proveedor, interruptor, tope mensual y clave cifrada en key-value. Junto a cada cita, el panel ofrece el recorrido guiado de la pantalla citada, siguiendo lo declarado (sección, capítulo, ruta, recorrido) y nunca una elección del modelo. Depende de los recorridos (T-327) y del modo del panel sin capítulo que abre la ayuda global (T-339).

Cambio OpenSpec: openspec/changes/add-in-app-user-manual (grupo 8 de tasks.md, salvo la 8.4, que hace T-339).

Test command: pnpm --filter aurora-back test src/@aurora/modules/manual/

Files to touch:
- backend/src/@aurora/modules/manual/
- backend/src/@config/manual/
- backend/src/@bridges/tools/
- backend/test/acceptance/manual/
- frontend/src/@aurora/modules/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El asistente rechaza contexto en texto libre y descarta ids de secciones sin permiso
- [ ] #2 Cada respuesta cita las secciones usadas y el panel enlaza cada cita
- [ ] #3 Junto a cada cita cuya pantalla declara un recorrido, el panel ofrece abrir la pantalla y arrancar su recorrido; el modelo no elige el recorrido
- [ ] #4 Con el interruptor apagado o el tope alcanzado no se llama al proveedor; la clave nunca sale del backend
- [ ] #5 Cada adaptador pasa la batería de contrato compartida
- [ ] #6 Pasan /security-review y judgment-day
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
