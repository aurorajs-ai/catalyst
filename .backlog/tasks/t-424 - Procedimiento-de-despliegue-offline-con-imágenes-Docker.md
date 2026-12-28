---
id: T-424
title: Procedimiento de despliegue offline con imágenes Docker
status: To Do
assignee: []
created_date: '2026-11-19T09:50:00Z'
updated_date: '2026-12-28T11:41:14Z'
field_updated_at:
  labels: '2026-12-28T11:41:14.539Z'
labels:
  - tier:medium
  - path:direct
  - mode:supervised
  - bc:deploy
milestone: m-33
dependencies: []
references:
  - T-414
priority: medium
type: spike
ordinal: 296001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las fábricas con red interna sin internet no pueden recibir una actualización por el camino normal. El `upgrade` y el merge ocurren en la oficina; a la fábrica solo llegan las imágenes (`docker save` -> medio físico -> `docker load`).

Evidencia: decisión del responsable registrada en T-414 (2026-11-17). Sin medir: si las migraciones se aplican al arrancar el backend o en un paso del pipeline, y si el backend llama a alguna dirección externa al arrancar.

Hecho cuando: el procedimiento de despliegue offline está medido de principio a fin y documentado.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Procedimiento de despliegue offline medido: imágenes con docker save/load, momento en que se aplican las migraciones y dependencias externas del backend al arrancar (traído del criterio 7 de T-414)
- [ ] #2 Procesos y reglas de negocio de deploy revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #3 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
