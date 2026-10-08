---
id: T-164
title: Abrir la escritura programática de campos personalizados por un puerto
status: In Progress
assignee: []
created_date: '2026-09-18 21:12'
updated_date: '2026-10-08 18:43'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:tools'
milestone: m-23
dependencies:
  - T-163
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 42001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los valores del localizador y del código de reparto los escribe un manejador del backend tras el OCR, no una persona en un formulario. La capacidad solo prevé la escritura desde el formulario de la entidad.
Evidencia: @bridges/tools/custom-field/ expone solo lectura de definiciones: resolveDefinition, listRequiredDefinitions, listActiveOptionIds.
Hecho cuando: otro contexto guarda y lee valores de campos personalizados de una entidad por un puerto, con la misma validación que el formulario.

Test command: pnpm --filter aurora-back test custom-field

Files to touch:
- backend/src/@bridges/tools/custom-field/
- backend/src/@app/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El puerto guarda valores por entidad, elemento y key de definición, y rechaza una key desconocida o un valor de tipo incorrecto
- [ ] #2 El puerto lee los valores de un elemento como pares key y valor tipado
- [ ] #3 La validación es la misma del camino del formulario: un solo validador, con test que lo prueba
- [ ] #4 La escritura acepta la transacción del llamador
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
