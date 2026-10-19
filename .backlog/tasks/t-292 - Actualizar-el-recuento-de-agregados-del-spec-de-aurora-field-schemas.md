---
id: T-292
title: Actualizar el recuento de agregados del spec de aurora-field-schemas
status: Done
assignee: []
created_date: '2026-10-18 22:02'
updated_date: '2026-10-19 10:41'
labels:
  - 'tier:minor'
  - 'lane:local'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
references:
  - T-290
  - T-274
  - T-275
priority: medium
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `aurora-field-schemas.spec.ts` está en rojo en `main`: espera 98 agregados y el mapa registra 102. La suite completa del backend falla por este test.
Evidencia: medido en T-290 (2026-10-18). T-274 (`f785151c1`) añadió `BusinessPartnerPortalExtractionFieldFieldSchema` y T-275 (`c16e0cdf4`) añadió `ExtractionTemplateField`, `LegalEntityExtractionField` y `PartnerExtractionField` a `aurora-field-schemas.ts` sin actualizar el número ni el comentario del spec.
Hecho cuando: el spec espera 102 y su comentario nombra los 4 agregados nuevos.

Test command: pnpm --filter aurora-back test src/@config/drizzle/aurora-field-schemas.spec.ts

Files to touch:
- backend/src/@config/drizzle/aurora-field-schemas.spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El spec espera 102 agregados y pasa
- [x] #2 El comentario del recuento nombra los 4 agregados de extracción añadidos por T-274 y T-275
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Update spec: change expected count 98 to 102, add 4 extraction aggregates (BusinessPartnerPortalExtractionField, BusinessPartnerPortalExtractionTemplateField, BusinessPartnerPortalLegalEntityExtractionField, BusinessPartnerPortalPartnerExtractionField) to the inventory comment. Both changes in aurora-field-schemas.spec.ts only.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1: toHaveLength(98) -> toHaveLength(102) at line 60; scoped test green (1 file, 8 tests passed). AC2: inventory comment now names all 4 extraction aggregates (BusinessPartnerPortalExtractionField, BusinessPartnerPortalExtractionTemplateField, BusinessPartnerPortalLegalEntityExtractionField, BusinessPartnerPortalPartnerExtractionField) with T-274/T-275 reference. Only aurora-field-schemas.spec.ts modified.

Rescate de rama (sesión supervisada, 2026-10-19): los commits WIP del despachador se unieron en uno solo (2d4eb1aa5) sin los dos ficheros de caché de hooks (`packages/cli/src/templates/monorepo/.claude/.cache/*`). Revisión independiente con Opus: CHANGES REQUIRED por dos hallazgos verificados y corregidos: cuerpo del commit de 101 caracteres (commitlint exige ≤ 100) y total acumulado del comentario obsoleto (decía 82; ahora dice 102 sin suma). Test acotado 8/8 en verde; Prettier y hr:lint-barrels sin avisos en el fichero. PR #480.

## Registro de ejecución

- **Modo:** headless — Minor de un solo fichero, apto para el carril local
- **Resultado del intento 1:** Blocked (LM Studio con contexto cargado de 8192 tokens)
- **Rondas de corrección:** 1 — revisor: supervisor
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: rescate de rama
- **Fallos de entorno:** LM Studio
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #480
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-18 22:08
---
Bloqueado: servidor local sin el modelo qwen/qwen3.8-27b cargado en http://localhost:1234. Cárgalo en LM Studio y vuelve a poner la tarea en Queued.
---

created: 2026-10-19 07:05
---
Bloqueado: servidor local sin el modelo qwen/qwen3.8-27b cargado en http://localhost:1234. Cárgalo en LM Studio y vuelve a poner la tarea en Queued.
---

created: 2026-10-19 07:16
---
unnamed-failure
Rama: task/T-292
Log: .backlog/.dispatch/T-292/intento-1/run.log
Rutas prohibidas que el intento dejó en el slot (el reintento las restaura; revísalas a mano): packages/cli/src/templates/monorepo/.claude/.cache/architecture-checkpoint.txt, packages/cli/src/templates/monorepo/.claude/.cache/br-injected.json
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-10-19 08:08
---
unnamed-failure
Rama: task/T-292
Log: .backlog/.dispatch/T-292/intento-2/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-10-19 10:41
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
