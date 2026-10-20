---
id: T-298
title: >-
  Añadir el tipo BOOLEAN al motor de reglas, con su control sí/no y los
  operadores limitados por tipo
status: In Progress
assignee: []
created_date: '2026-10-20 09:43'
updated_date: '2026-10-20 12:10'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:automation'
milestone: m-17
dependencies: []
references:
  - T-277
priority: medium
type: feature
ordinal: 169001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el motor solo tiene los tipos TEXT, NUMBER, OPTIONS y REFERENCE. Un dato sí/no se publica como TEXT y quien escribe la regla teclea true a mano, o se usa el truco true/null con EXISTS. Además, el editor ofrece los mismos operadores para cualquier tipo de campo.
Evidencia: AutomationRulesEngineValueType en backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-declaration.dto.ts:7; los campos personalizados BOOLEAN se publican como TEXT (registro de facturas); conditionControlKind en frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts elige el control por tipo, pero no hay filtro de operadores. Sale de la exploración de T-277 (2026-10-20); T-277 usa OPTIONS Sí/No mientras tanto.
Hecho cuando: un campo puede declararse BOOLEAN, el editor muestra un control sí/no para él, y cada tipo ofrece solo los operadores que tienen sentido para ese tipo.

Test command: pnpm --filter aurora-back test src/@app/automation/

Files to touch:
- cliter/automation/
- backend/src/@app/automation/
- backend/src/@bridges/automation/rules-engine/
- frontend/src/app/domains/admin/apps/automation/
- frontend/public/i18n/automation/en.json
- frontend/public/i18n/automation/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un campo del motor puede declararse con el tipo BOOLEAN y su resolver devuelve true o false, con tests
- [ ] #2 El editor de la tabla de decisión muestra un control sí/no para un campo BOOLEAN
- [ ] #3 Cada tipo de campo ofrece solo sus operadores; para BOOLEAN, EQUALS y NOT_EQUALS; el guardado rechaza un operador que no corresponde al tipo, con tests
- [ ] #4 Los campos personalizados BOOLEAN de cabecera y de línea y las discrepancias de T-277 se publican como BOOLEAN, y las reglas existentes dan el mismo resultado, con tests
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 11:50
---
Alcance ajustado con el propietario el 2026-10-20: la conversión a BOOLEAN de las discrepancias y de los campos personalizados de línea de T-277 pasa a T-277, que espera a esta tarea. Motivo: con esa parte aquí, T-298 y T-277 se esperaban la una a la otra. El criterio #4 queda solo para los campos personalizados de la cabecera; la regla derogada es BR-BPP-PURCHASE-INVOICE-HEADER-025.
---

created: 2026-10-20 12:10
---
Alcance restaurado el 2026-10-20: T-277 ya está en main (PR #486), así que la conversión a BOOLEAN de sus discrepancias y campos personalizados de línea vuelve a esta tarea; la regla a derogar pasa a ser BR-BPP-PURCHASE-INVOICE-HEADER-032, sucesora de la 025.
---
<!-- COMMENTS:END -->
