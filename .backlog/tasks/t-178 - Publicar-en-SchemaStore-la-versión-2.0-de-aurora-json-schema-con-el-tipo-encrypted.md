---
id: T-178
title: >-
  Publicar en SchemaStore la versión 2.0 de aurora-json-schema con el tipo
  encrypted
status: In Progress
assignee: []
created_date: '2026-09-21 13:30'
updated_date: '2026-10-01 10:10'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:framework'
milestone: m-14
dependencies: []
references:
  - T-177
priority: low
type: chore
ordinal: 55001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la gramática aurora-2.0.json ya admite el tipo encrypted (PR avvale/aurora-json-schema#5, en main), pero SchemaStore sigue sirviendo la versión anterior. Los editores no reconocen type: encrypted hasta que se publique.
Evidencia: npm run publish:schemastore -- --version=2.0 falló el 2026-09-21 en la comprobación de SchemaStore (node cli.js check): los 17 fixtures de negative_test/aurora-2.0/ no tenían la línea # yaml-language-server en la primera línea. Hay una PR en aurora-json-schema que la añade. El propietario decidió el 2026-09-21 no publicar todavía.
Hecho cuando: SchemaStore sirve una aurora-2.0.json que contiene encrypted.

Se trabaja en /Users/carlos/Projects/aurora/aurora-json-schema, no en este repositorio. Viene del criterio 6 de T-177.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La PR que añade la línea pragma a los fixtures negativos de aurora-2.0 está en main de aurora-json-schema
- [ ] #2 npm run publish:schemastore -- --version=2.0 pasa la comprobación de SchemaStore y la PR de SchemaStore está abierta con la aprobación del propietario
- [ ] #3 curl de https://www.schemastore.org/aurora-2.0.json devuelve al menos una coincidencia de encrypted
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
PR de la línea pragma en los 17 fixtures negativos: https://github.com/avvale/aurora-json-schema/pull/6. Validada con ajv: los 17 negativos siguen fallando por su motivo y los 8 positivos pasan. Su merge cumple el criterio 1.
<!-- SECTION:NOTES:END -->
