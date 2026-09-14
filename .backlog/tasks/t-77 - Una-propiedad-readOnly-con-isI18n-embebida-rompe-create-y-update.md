---
id: T-77
title: Una propiedad readOnly con isI18n embebida rompe create y update
status: In Progress
assignee: []
created_date: '2026-09-13 23:33'
updated_date: '2026-09-14 21:44'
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
ordinal: 79000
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
- [x] #1 Un esquema con una propiedad readOnly e isI18n bajo la estrategia embebida falla al cargar, con un mensaje que nombra el agregado, la propiedad y el motivo
- [x] #2 El rechazo alcanza tambien las propiedades de un pivot many-to-many, por la misma recursion que ya usa el rechazo de createOnly
- [x] #3 Existe un test que falla si se quita el rechazo
- [x] #4 Esta decidido y escrito que pasa bajo i18nStrategy table, medido sobre la plantilla del service de update-by-id y no por deduccion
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
Añadir en schema-loader.ts un rechazo de carga simétrico al ya existente para isI18n+createOnly (T-27), esta vez para isI18n+readOnly bajo estrategia embedded: isAllowProperty sale temprano en la rama i18n embebida (property-mappers.ts:460) antes de llegar a la comprobación de readOnly (linea 473), asi que la propiedad se queda en el input de create, los dos de update y los tres DTO, mientras el field-schema (linea 707) y sanitizeRecord la rechazan en toda escritura. Antes de fijar el alcance del rechazo (incondicional como createOnly, o solo bajo embedded), medir con la infraestructura typecheck-rendered.ts existente (ya usada en i18n-table-typecheck.test.ts) que ocurre bajo i18nStrategy: table -- hipotesis a verificar: el mecanismo de ensanchado readonly-payload-types.ts ya incluye cualquier propiedad readOnly (sin filtrar isI18n), asi que bajo table el campo SI viaja en el payload interno y la desestructuracion de i18nFieldNames en el service de update-by-id compila, a diferencia de createOnly (que no tiene ensanchado). Extender el rechazo al recorrido de propiedades de un pivot many-to-many (misma recursion ya usada). TDD: tests en schema-loader.test.ts que fallen sin el fix, en espejo de los existentes para isI18n+createOnly. Verificar con pnpm cli:test. Revision en contexto fresco con checklist de conformidad contra los 4 criterios de aceptacion.
<!-- SECTION:PLAN:END -->
