---
id: T-164
title: Abrir la escritura programática de campos personalizados por un puerto
status: Done
assignee: []
created_date: '2026-09-18 21:12'
updated_date: '2026-10-09 08:16'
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
- [x] #1 El puerto guarda valores por entidad, elemento y key de definición, y rechaza una key desconocida o un valor de tipo incorrecto
- [x] #2 El puerto lee los valores de un elemento como pares key y valor tipado
- [x] #3 La validación es la misma del camino del formulario: un solo validador, con test que lo prueba
- [x] #4 La escritura acepta la transacción del llamador
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (rama task/T-164):
- AC1: `saveByKey` en `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-value-store.adapter.ts:45`; key desconocida → 404 `customFieldDefinitionKeyNotFound` (`tools-custom-field-definition-resolver.service.ts:75`); tipo incorrecto → 400 `customFieldValueInvalidType`. e2e `custom-field-capability.e2e-spec.ts:2551` (404) y `:2569` (400, nada escrito).
- AC2: `readByKey` (`tools-custom-field-value-store.adapter.ts:81`) devuelve key → valor tipado. e2e `:2532` (NUMBER, DATE, MULTISELECT, ENCRYPTED cifrado).
- AC3: un solo validador, `ToolsCustomFieldValueValidatorService.buildWritePlan`, para el formulario (`saveByDefinitionId`) y la key (`saveByKey`). Test: `tools-custom-field-value-store.adapter.spec.ts:124-174` (mismo error desde las dos entradas, nada escrito).
- AC4: transacción del llamador en todas las lecturas y escrituras (`tools-custom-field-value-store.adapter.ts:125-131`); sin ella, la escritura abre una propia. Tests: spec `:234-306`; e2e `:2587` (rollback de la transacción del llamador).
- Verificación: 138 tests unitarios acotados; e2e de la capacidad 73/73 y sonda de arranque contra la BD; judgment-day con dos jueces APROBADO; /security-review sin hallazgos; /code-review medium aplicado.
- Fuera de alcance, ya roto en main: `src/@config/drizzle/aurora-field-schemas.spec.ts` (97 frente a 96).
- Diseño A aprobado por el propietario: validador único en tools y almacén por entidad registrado con el registrador; incluye cambios en las plantillas del CLI.
- BR-TOOLS-CUSTOM-FIELD-006: enunciado corregido con aprobación del propietario (rechazo dentro de la transacción, que se revierte entera). Citas de BR-004, BR-006 y BR-007 actualizadas.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #427
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-09 08:16
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
