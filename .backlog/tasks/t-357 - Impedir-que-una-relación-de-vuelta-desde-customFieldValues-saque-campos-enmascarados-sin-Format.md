---
id: T-357
title: >-
  Impedir que una relación de vuelta desde customFieldValues saque campos
  enmascarados sin @Format
status: In Progress
assignee: []
created_date: '2026-11-03T09:36:00Z'
updated_date: '2026-11-03T10:28:00Z'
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
- [ ] #1 Una prueba e2e reproduce primero la fuga por REST (customFieldValues → padre → relación con un campo enmascarado) y falla antes del arreglo
- [ ] #2 Tras el arreglo, esa lectura no devuelve el campo enmascarado y un where/order sobre él se rechaza
- [ ] #3 Los módulos regenerados con hasCustomFields: true del monorepo quedan actualizados y el espejo del packager sincronizado
- [ ] #4 /security-review ejecutado sobre el diff, sin hallazgos confirmados abiertos
- [ ] #5 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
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
created: 2026-11-03T10:28:00Z

---

2026-11-03: el propietario ordena seguir doc-14 (vía directa con plan) en lugar de SDD. path:sdd -> path:direct. Tarea de framework (bc:cli), fuera del alcance de soluciones de doc-14.

---

created: 2026-11-03T10:28:00Z

---

2026-11-03: el propietario rectifica. Es tarea de framework: sigue SDD (path:sdd). Se anula el comentario #1 y la nota de doc-14.

---
<!-- COMMENTS:END -->
