---
id: T-357
title: >-
  Impedir que una relación de vuelta desde customFieldValues saque campos
  enmascarados sin @Format
status: Done
assignee: []
created_date: '2026-11-03T09:36:00Z'
updated_date: '2026-11-03T13:35:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-25
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/624
priority: medium
type: bug
ordinal: 228001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el FieldSchema que genera el CLI para los valores de campos personalizados (*CustomFieldValueFieldSchema) no declara la relación de vuelta a su padre, pero el registro de Drizzle sí la declara y la acepta. Una lectura REST puede encadenar customFieldValues → <padre> → … y @Format y el guard de propiedades enmascaradas dejan de recorrer ese subárbol: un campo secret, password o encrypted sale tal como está en la base.

Evidencia: /security-review de T-354 (PLAUSIBLE, sin ejecutar). Ejemplo: POST /business-partner-portal/legal-entities/paginate con relations customFieldValues.legalEntity.businessPartners.partnerPaymentMethods devolvería el texto cifrado de iban, accountNumber, routingNumber y swiftCode. Límite: format-record.functions.ts:52-82 y assertRelationsBlockSafe en masked-property-query.guard.ts solo siguen relaciones declaradas en el FieldSchema; la plantilla packages/cli/src/templates/codegen/backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta no emite la relación de vuelta. GraphQL no está afectado.

Hecho cuando: ninguna relación que Drizzle acepte en una lectura salta @Format ni el guard de propiedades enmascaradas.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta
- packages/cli/src/generator/domain/custom-field-value.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una prueba e2e reproduce primero la fuga por REST (customFieldValues → padre → relación con un campo enmascarado) y falla antes del arreglo
- [x] #2 Tras el arreglo, esa lectura no devuelve el campo enmascarado y un where/order sobre él se rechaza
- [x] #3 Los módulos regenerados con hasCustomFields: true del monorepo quedan actualizados y el espejo del packager sincronizado
- [x] #4 /security-review ejecutado sobre el diff, sin hallazgos confirmados abiertos
- [x] #5 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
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
## Registro de ejecución

- **Modo:** supervisada — mode:supervised y toca packages/core-back, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: corrección de triaje
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #634
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-03T10:28:00Z

---

2026-11-03: el propietario ordena seguir doc-14 (vía directa con plan) en lugar de SDD. path:sdd -> path:direct. Tarea de framework (bc:cli), fuera del alcance de soluciones de doc-14.

---

created: 2026-11-03T10:28:00Z

---

2026-11-03: el propietario rectifica. Es tarea de framework: sigue SDD (path:sdd). Se anula el comentario #1 y la nota de doc-14.

---

created: 2026-11-03T13:06:00Z

---

Evidencia de los criterios (2026-11-03, rama task/T-357, change OpenSpec reject-relations-undeclared-in-field-schema):
#1 backend/test/acceptance/fixture/relation-query-guard.e2e-spec.ts (commit a04d475f9) falló en rojo antes del arreglo: status 200 y el texto cifrado de valueEncrypted en la respuesta (expected [ Array(1) ] to deeply equal []).
#2 La misma e2e pasa 7/7: la lectura por relations, por constraint, un where y un order que atraviesan customFieldValues.customFieldParent responden 400 Errors.RelationNotQueryable sin texto cifrado; GraphQL lleva statusCode 400 y la clave en extensions.originalError. Comprobación en core-back: assertRelationsDeclaredInFieldSchema en translateStatement.
#3 Regenerados common/country y fixture/custom-field-parent (relación a la companion i18n); los cuatro módulos con hasCustomFields no cambian su FieldSchema. Espejo del packager sincronizado: una segunda ejecución de publish.mjs deja packages/cli/src/templates limpio; test:packager 509/509.
#4 /security-review sobre el diff: sin hallazgos.
#5 /processes:check: sin cambios (cli, common, fixture, o-auth). /business-rules:check: actualizados BR-TOOLS-CUSTOM-FIELD-007 (solo evidencia en Implementa y Tests; el enunciado no cambia). br:validate y processes:validate en verde.
DoD: core-back 1244+ tests, pnpm cli:test 5035 passing, test:contracts 136/136, backend unitarios 7431, e2e completa 929 passed tras integrar origin/main. Prettier limpio en el diff; hr:lint-barrels sin violaciones en ficheros de la rama (las 9 existentes son de main).
Verificación: conformidad de spec (3 puntos corregidos), judgment-day con dos jueces APPROVED (1 SUGGESTION de spec corregida), /code-review high (1 hallazgo verificado y corregido, re-juicio APPROVED).

---

created: 2026-11-03T13:35:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
