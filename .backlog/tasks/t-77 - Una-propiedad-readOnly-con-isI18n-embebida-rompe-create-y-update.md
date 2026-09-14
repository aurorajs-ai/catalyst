---
id: T-77
title: Una propiedad readOnly con isI18n embebida rompe create y update
status: Queued
assignee: []
created_date: '2026-09-13 23:33'
updated_date: '2026-09-14 21:11'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
milestone: m-8
dependencies: []
references:
  - T-27
priority: medium
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en `isAllowProperty`, la rama de i18n embebida sale ANTES de la comprobacion de `readOnly`. Una propiedad con `readOnly: true` e `isI18n: true` bajo la estrategia por defecto se queda en el input de create, en los dos de update y en los tres DTO, mientras el field-schema si emite `readOnly: true`. El runtime devuelve 400 en toda escritura sobre una clave que el contrato publico anuncia como escribible. No hay rechazo al cargar.

Evidencia: los dos jueces de `judgment-day` sobre T-27, ronda 2, ambos marcandolo como PREEXISTENTE (anterior a ese cambio). `property-mappers.ts:460-474` (la salida temprana precede a la puerta de `readOnly` en la linea 473); `property-mappers.ts:707` emite la clave sin mirar i18n ni estrategia; `sanitize-record.function.ts` rechaza `readOnly` en toda operacion, create incluido.

Hecho cuando: la combinacion se rechaza al cargar el esquema, igual que ya se rechaza `isI18n` + `createOnly` tras T-27.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/domain/schema-loader.ts
- packages/cli/src/generator/domain/property-mappers.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un esquema con una propiedad readOnly e isI18n bajo la estrategia embebida falla al cargar, con un mensaje que nombra el agregado, la propiedad y el motivo
- [ ] #2 El rechazo alcanza tambien las propiedades de un pivot many-to-many, por la misma recursion que ya usa el rechazo de createOnly
- [ ] #3 Existe un test que falla si se quita el rechazo
- [ ] #4 Esta decidido y escrito que pasa bajo i18nStrategy table, medido sobre la plantilla del service de update-by-id y no por deduccion
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
