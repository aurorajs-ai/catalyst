---
id: T-178
title: >-
  Publicar en SchemaStore la versión 2.0 de aurora-json-schema con el tipo
  encrypted
status: Done
assignee: []
created_date: '2026-09-21 13:30'
updated_date: '2026-10-02 09:36'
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
- [x] #2 npm run publish:schemastore -- --version=2.0 pasa la comprobación de SchemaStore y la PR de SchemaStore está abierta con la aprobación del propietario
- [x] #3 El aurora-2.0.json que sirve https://www.schemastore.org/aurora-2.0.json es igual al de main de aurora-json-schema (diff de jq -S vacío)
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
PR de la línea pragma en los 17 fixtures negativos: https://github.com/avvale/aurora-json-schema/pull/6. Validada con ajv: los 17 negativos siguen fallando por su motivo y los 8 positivos pasan. Su merge cumple el criterio 1.

2026-10-01: el criterio 3 original pasaba ya antes de publicar: SchemaStore servía una 2.0 antigua que conservaba encrypted de antes de su retirada (9377d32). Se sustituye por la igualdad con main. Decisión del propietario: una versión nueva solo por un cambio incompatible; lo compatible se acumula en la última versión publicada (SchemaStore admite la actualización en el sitio, precedente PR #6188). Por eso la 2.1 (PR avvale/aurora-json-schema#7) se integra en la 2.0 y desaparece. Limpieza del repositorio de gramáticas pedida por el propietario: fuera aurora-2020-12.json y license-report-config.json (sin referencias), README sustituido por un puntero a CLAUDE.md.

2026-10-01: PR de SchemaStore https://github.com/SchemaStore/schemastore/pull/6439 abierta con aprobación del propietario; node cli.js check --schema-name=aurora-2.0.json pasa en modo estricto (prueba de control: un fixture positivo roto la hace fallar). La 2.0 del repositorio no pasaba el modo estricto: faltaban las correcciones de la PR #6188 de SchemaStore; corregido en avvale/aurora-json-schema#9. El script de publicación tuvo tres defectos en esta ejecución, corregidos a mano en la rama del fork: reordena las claves numéricas de catalog.json (renovate), vuelve a meter la versión en ajvNotStrictMode aunque ya pase el modo estricto, y toma por válido un clon temporal que macOS vació.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #376

2026-10-01: avvale/aurora-json-schema#9 y avvale/aurora-catalyst#376 fusionadas. El aurora-2.0.json de main es igual al de la PR #6439 de SchemaStore (jq -S); sus 4 checks pasan. Pendiente: que SchemaStore la fusione y publique (criterio 3).

2026-10-02: criterio 3 cumplido. El despliegue por push de la PR #6439 (aab158f8) se canceló el 2026-10-01 en una ráfaga de merges (concurrency group 'pages'). Lo publicó el despliegue de 1fe6fe0f (push 22:53 UTC, cron 00:01 UTC del 2026-10-02). Medido a las 09:34 UTC: https://www.schemastore.org/aurora-2.0.json (last-modified 2026-10-02 00:02:28 GMT) es igual al aurora-2.0.json de main de aurora-json-schema; diff de jq -S vacío.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-01 11:06
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
