---
id: T-542
title: >-
  Regenerar migration y procedure de tools para que su código coincida con el
  blueprint (F-020)
status: To Do
assignee: []
created_date: '2026-12-29T21:59:26Z'
labels:
  - tier:medium
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-25
dependencies: []
references:
  - T-541
priority: high
type: bug
ordinal: 413001
workflow_history:
  - at: '2026-12-29T21:59:26Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los esquemas de `tools/migration` y `tools/procedure` se generaron antes de que el generador escribiera `readOnly`, y no recogen todo lo que declara su blueprint.
Evidencia: hallazgo F-020 del pentest de 2026-12-25 (alto, 7.2), confirmado por el propietario el 2026-12-29. El detalle está en el informe, que es privado.
Hecho cuando: los dos módulos están regenerados, la API cumple lo que declara el blueprint y se han revisado los demás módulos con la misma diferencia.

Test command: pnpm --filter aurora-back test src/@app/tools/

Files to touch:
- backend/src/@app/tools/migration/
- backend/src/@app/tools/procedure/
- backend/src/@api/tools/migration/
- backend/src/@api/tools/procedure/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los esquemas de tools/migration y tools/procedure llevan readOnly: true en todos los campos que su blueprint declara de solo lectura
- [ ] #2 Una prueba por módulo comprueba que la API, también por REST, rechaza un cambio en esos campos y no guarda nada
- [ ] #3 La carga de migraciones y procedimientos desde los ficheros del proyecto, y su instalación desde la pantalla, siguen funcionando
- [ ] #4 Se compara el readOnly del blueprint con el del esquema en todos los módulos, y cada diferencia queda corregida o justificada en las notas
- [ ] #5 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #6 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
