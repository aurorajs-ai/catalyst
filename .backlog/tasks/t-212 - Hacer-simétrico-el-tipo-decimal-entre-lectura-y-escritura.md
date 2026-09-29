---
id: T-212
title: Hacer simétrico el tipo decimal entre lectura y escritura
status: Done
assignee: []
created_date: '2026-09-28 16:21'
updated_date: '2026-09-29 06:51'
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
- [x] #1 Un campo decimal leído y reenviado sin cambios se guarda sin error, con un test de regresión que reproduce el caso de fiscalUpdateTaxById
- [x] #2 El contrato del tipo decimal es el mismo al leer y al escribir, y está documentado en la skill catalyst-field-schema
- [x] #3 Los módulos existentes con decimal se comprueban o se regeneran, y la lista queda en el PR
- [x] #4 El CLI rechaza con un error claro una declaración decimals de más de 15 dígitos de precisión, y latitude/longitude se declaran de nuevo como [9,7]/[10,7] con su migración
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
Decisión de explore (2026-09-28): opción A. El decimal es number en JS con un límite de 15 dígitos de precisión: DecimalTypeHandler.format convierte el texto de pg a number al leer, y el CLI rechaza una precisión mayor. latitude [16,14] -> [9,7] y longitude [17,14] -> [10,7] (estándar OSM, 1,1 cm; la semilla tiene como máximo 6 decimales). Descartado varchar para coordenadas (rompe el cálculo geoespacial y los índices de rango) y descartado el decimal como texto de extremo a extremo (ningún campo necesita más de 15 dígitos). Cambio OpenSpec: make-decimal-type-symmetric.

Evidencia de los criterios (2026-09-29, commit b2de80eb5 en task/T-212):
- #1: test de regresión decimal.type-handler.spec.ts (percentage [5,2], "21.00" → 21, sanitizeRecord no lanza); prueba real en el panel: Andorra guardada sin tocar las coordenadas (updated_at 2026-09-29 00:35:10, latitude/longitude sin cambios). Hizo falta además el step del formulario desde la escala (number-field.eta, getNumberInputStep).
- #2: DecimalTypeHandler.format + validate, number en lectura y escritura; documentado en catalyst-field-schema/SKILL.md y TYPE-HANDLERS.md.
- #3: 4 módulos de common regenerados, 7 comprobados (bpp facturas y supplier-document, fixture custom-field), partner-address redeclarado; lista en openspec/changes/make-decimal-type-symmetric/pr-module-list.md.
- #4: validatePropertyTypes rechaza precision > 15 (prueba real: common/country.latitude [16,14] → exit 1); coordenadas [9,7]/[10,7]; migración 20260928202212_narrow-coordinate-precision aplicada, 44 países idénticos a la semilla.
Tests: core-back decimal 31/31, type-handlers 318/318, cli 3436/3436, e2e custom-field 69/69, front data-table 100 y capture-form 80. judgment-day APROBADO + /code-review high.

PR abierto: https://github.com/avvale/aurora-catalyst/pull/348 (rama task/T-212).

CI (db:check) falló por migraciones no conmutativas: main recibió 20260928180901 y 20260928210730 después de crear la rama. Rebase sobre origin/main y migración regenerada como 20260929055941_narrow-coordinate-precision (mismas 8 ALTER). Commit e3e47bf6c. La BD de desarrollo conserva la fila huérfana 20260928202212 con las columnas ya en 9,7/10,7; tras el merge, 20260929055941 ejecuta un ALTER sin efecto.

## Registro de ejecución

- **Modo:** supervisada — cambia core-back y el contrato de generación del CLI (mode:supervised)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra (ampliación de alcance: step del formulario, step de quantity y ramas de valueNumber; inicio de sesión en el panel)
- **Fallos de entorno:** otro — un sub-agente se detuvo por el watchdog de stream (600 s) y se reanudó
- **Tiempo de ciclo:** 13h 57m (In Progress 2026-09-28 16:54 → Done 2026-09-29 06:51 UTC; no pasó por Queued)
- **Fuente:** PR #348
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-29 06:51
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
