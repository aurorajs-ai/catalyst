---
id: T-212
title: Hacer simétrico el tipo decimal entre lectura y escritura
status: In Progress
assignee: []
created_date: '2026-09-28 16:21'
updated_date: '2026-09-28 18:07'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:core-back'
milestone: m-13
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: bug
ordinal: 84001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: editar un registro con un campo decimal y guardarlo sin tocar ese campo falla con 400 "<campo>: expected number, got string". El framework lee los decimales como texto y exige números al escribir.
Evidencia (2026-09-28, prueba de T-124 en el panel: fiscalUpdateTaxById, campo percentage):
- Drizzle: la columna se genera como numeric(...) sin { mode: 'number' } y devuelve el texto "21.00" (backend/src/@app/fiscal/tax/infrastructure/drizzle/fiscal-drizzle-tax.schema.ts:25; el CLI la emite así para todo decimal).
- GraphQL: GraphQLFloat es un escalar propio sin resolver (backend/src/@aurora/modules/graphql/core.graphql:6), así que deja pasar el texto.
- Frontend: el formulario carga el valor leído (texto) y lo reenvía igual al guardar.
- Backend: DecimalTypeHandler.validate exige typeof === 'number' (packages/core-back/src/modules/type-handlers/handlers/decimal.type-handler.ts:7) y lanza el 400 desde sanitizeRecord.
Crear funciona porque el valor tecleado es un número. El mismo generador y el mismo validador están en todos los módulos con decimal (por ejemplo common/administrative-area-level-*, la línea de factura de business-partner-portal); no se ha reproducido todavía en ellos.
Opciones medidas, con su coste (decidir en el SDD):
1. Columnas numeric con { mode: 'number' } desde la plantilla del CLI: Drizzle devuelve números, pero pierde precisión en decimales largos (la latitud es decimal(17,14), más de 15 dígitos significativos).
2. format en DecimalTypeHandler (texto → número al leer): un solo punto en core-back, la misma pérdida de precisión.
3. Aceptar texto numérico al escribir (validar formato, guardar como texto): el decimal viaja como texto de extremo a extremo y cambia el contrato del tipo; el formulario tiene que tratarlo igual.
Cambia el framework (core-back) y posiblemente la plantilla del CLI: es arquitectónico y solo se trabaja supervisado.

Test command: pnpm --filter @aurorajs.dev/core-back test decimal

Files to touch:
- packages/core-back/src/modules/type-handlers/handlers/decimal.type-handler.ts
- packages/cli/src/templates/
- packages/cli/src/generator/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un campo decimal leído y reenviado sin cambios se guarda sin error, con un test de regresión que reproduce el caso de fiscalUpdateTaxById
- [ ] #2 El contrato del tipo decimal es el mismo al leer y al escribir, y está documentado en la skill catalyst-field-schema
- [ ] #3 Los módulos existentes con decimal se comprueban o se regeneran, y la lista queda en el PR
- [ ] #4 El CLI rechaza con un error claro una declaración decimals de más de 15 dígitos de precisión, y latitude/longitude se declaran de nuevo como [9,7]/[10,7] con su migración
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decisión de explore (2026-09-28): opción A. El decimal es number en JS con un límite de 15 dígitos de precisión: DecimalTypeHandler.format convierte el texto de pg a number al leer, y el CLI rechaza una precisión mayor. latitude [16,14] -> [9,7] y longitude [17,14] -> [10,7] (estándar OSM, 1,1 cm; la semilla tiene como máximo 6 decimales). Descartado varchar para coordenadas (rompe el cálculo geoespacial y los índices de rango) y descartado el decimal como texto de extremo a extremo (ningún campo necesita más de 15 dígitos). Cambio OpenSpec: make-decimal-type-symmetric.
<!-- SECTION:NOTES:END -->
