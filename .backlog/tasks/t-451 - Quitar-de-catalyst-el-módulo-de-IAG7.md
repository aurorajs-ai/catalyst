---
id: T-451
title: Quitar de catalyst el módulo de IAG7
status: In Progress
assignee: []
created_date: '2026-11-25T14:15:42Z'
updated_date: '2026-11-25T16:52:26Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:iag7
  - bc:business-partner-portal
milestone: m-20
dependencies: []
priority: medium
type: chore
ordinal: 325001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el código propio del cliente IAG7 (`@app/iag7`, `@bridges/iag7`, `blueprint/iag7`) se programa en catalyst y se copia a mano al repo de IAG7. Hay dos copias que se pueden desincronizar.

Evidencia: `diff -rq` entre catalyst y `iag7-business-partner-portal` no da diferencias (2026-11-25); último cambio en catalyst `3ee3d712ae` (2026-11-24).

Hecho cuando: catalyst solo contiene el portal (puertos y adaptador vacío); el código de IAG7 vive solo en su repo. Change OpenSpec `remove-iag7-module`.

Test command: pnpm --filter aurora-back test src/@config/business-partner-portal/

Files to touch:
- backend/src/@app/iag7/
- backend/src/@bridges/iag7/
- blueprint/iag7/
- backend/src/@config/business-partner-portal/
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
- scripts/packager/
- scripts/harness-rules/lint-barrels.test.ts
- packages/cli/src/templates/monorepo/scripts/harness-rules/lint-barrels.test.ts
- openspec/changes/remove-iag7-module/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 No existen `backend/src/@app/iag7/`, `backend/src/@bridges/iag7/` ni `blueprint/iag7/` en catalyst
- [ ] #2 Ningún fichero de catalyst importa ni simula un módulo `@app/iag7` o `@bridges/iag7`
- [ ] #3 Las reglas de negocio activas no citan como evidencia ficheros que no existen; `pnpm br:validate` pasa sin avisos
- [ ] #4 Las specs principales no describen el comportamiento del cliente IAG7 tras archivar el change
- [ ] #5 Los tests del backend, del packager y del harness pasan
- [ ] #6 Procesos y reglas de negocio de `iag7` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #9 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
