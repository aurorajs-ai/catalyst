---
id: T-76
title: La puerta de operation no cubre la recursion por relaciones de sanitizeRecord
status: In Progress
assignee: []
created_date: '2026-09-13 23:33'
updated_date: '2026-09-14 13:24'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
  - 'kind:architecture'
  - 'needs:human-consent'
milestone: m-8
dependencies: []
references:
  - T-27
  - openspec/changes/add-create-only-property-semantics/design.md
priority: medium
type: enhancement
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un agregado sin propiedades `createOnly` propias, pero con una relacion hacia otro agregado que si las tiene, emite sus handlers de update con la forma de array de `@ApplySchema`. Esa forma deja `operation` en su valor por defecto `create`, y `sanitizeRecord` propaga ese mismo valor a la recursion por relaciones. La clave congelada del agregado anidado se acepta en un update a traves del padre, aunque el update propio de ese agregado si la rechaza. La garantia es asimetrica respecto a la recursion que el runtime realmente hace.

Evidencia: los dos jueces de `judgment-day` sobre T-27 (rondas 1 y 2). `property-filters.ts:122` recorre solo `aggregateProperties` del propio agregado; `sanitize-record.function.ts:134-163` pasa `operation` a cada recursion; `graphql.eta:176-177` emite un `Update<Mod>ByIdInput` anidado como parte del contrato publico de update.

Hecho cuando: la puerta que decide si un handler de update declara `operation: 'update'` abarca el mismo alcance que la recursion del runtime.

ATENCION: cambia el ALCANCE de una garantia del contrato de generacion, asi que es un artefacto arquitectonico segun la puerta CUARTA del CLAUDE.md raiz. Quien la trabaje presenta primero los cinco pasos y PARA a esperar respuesta humana.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/domain/property-filters.ts
- packages/cli/src/templates/codegen/backend/@app/__module_name__/application/update/
- packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los cinco pasos de la puerta CUARTA estan presentados y hay consentimiento humano explicito registrado ANTES de tocar codigo
- [ ] #2 Esta escrito si el alcance correcto es recorrer los esquemas relacionados en generacion, o acotar la garantia al agregado propio, con el porque
- [ ] #3 Un agregado cuya relacion declara una propiedad createOnly produce el comportamiento decidido, cubierto por un test que falla si se rompe
- [ ] #4 Esta documentado el alcance de la garantia donde el proximo lector lo busca
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1) Verificar la evidencia del problema en property-filters.ts, las plantillas .eta de update y sanitize-record.function.ts. 2) Preparar los CINCO pasos de la puerta CUARTA (artefacto arquitectonico): motivo con evidencia, conflicto con artefactos existentes, impacto en la arquitectura, documentacion para futuras ejecuciones. 3) PARAR sin tocar codigo: el AC #1 exige consentimiento humano explicito previo y en ejecucion headless no hay persona. Reportar status needs-guidance con la recomendacion de alcance.
<!-- SECTION:PLAN:END -->
