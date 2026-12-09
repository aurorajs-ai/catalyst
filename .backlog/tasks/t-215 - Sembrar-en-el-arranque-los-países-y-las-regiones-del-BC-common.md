---
id: T-215
title: Sembrar en el arranque los países y las regiones del BC common
status: Done
assignee: []
created_date: '2026-09-28 19:24'
updated_date: '2026-09-28 22:23'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:common'
milestone: m-13
dependencies: []
references:
  - T-213
priority: high
type: feature
ordinal: 87001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en una instalación nueva, ningún código carga los países ni las regiones de common. Desde T-213, el seed fiscal hace fallar el arranque si faltan ES, PT, IT, ES-CN, PT-MA o PT-AC, así que una instalación nueva no arranca.
Evidencia: las migraciones de common_country y common_administrative_area_level_1 solo crean las tablas; backend/src/@app/common/common.seed.ts tiene los arrays countries y administrativeAreasLevel1, pero CommonSeeder solo usa boundedContexts y permissions. La base de desarrollo tiene los datos porque se cargaron fuera del código (medido en la sesión de T-213, 2026-09-28).
Hecho cuando: un seeder de common crea al arrancar los países y las regiones que falten, buscando cada fila, sin modificar una fila existente, y se ejecuta antes que FiscalCatalogSeeder.

Test command: pnpm --filter aurora-back test src/@app/common/shared/

Files to touch:
- backend/src/@app/common/shared/
- backend/src/@api/common/common.module.ts
- blueprint/fiscal/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un seeder en backend/src/@app/common/shared/ crea al arrancar los países y las regiones de common.seed.ts que falten, y nunca modifica una fila existente
- [x] #2 En una base vacía, el arranque completo termina sin error y FiscalCatalogSeeder encuentra ES, PT, IT, ES-CN, PT-MA y PT-AC
- [x] #3 Tests (TDD): primer arranque crea todo; segundo arranque no crea ni cambia nada; una fila editada se conserva
- [x] #4 Se elimina de blueprint/fiscal/CONTEXT.md la precondición de cargar la geografía a mano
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
Decision del propietario 2026-09-28: common siembra paises y regiones solo cuando su tabla esta vacia (common_country para paises, common_administrative_area_level_1 para regiones), en una transaccion, igual que el seed fiscal de T-213. Sustituye el buscar cada fila y crear la que falte del criterio 1: una fila borrada no vuelve. Motivo: unas 3580 consultas en cada arranque y el mismo problema de borrados que T-213. Medido: common.seed.ts tiene 248 paises (1240 filas en 5 idiomas) y 3332 regiones de nivel 1 con ids literales; la base dev tiene esos mismos ids. El nivel 2 (1177 filas) queda fuera del alcance.

Evidencia de los criterios (2026-09-28):
- #1: CommonGeographySeeder en backend/src/@app/common/shared/services/common-geography.seeder.ts, registrado a mano en common.module.ts. Por decision del propietario (nota anterior) siembra solo con la tabla vacia, dos puertas independientes, una transaccion cada una; nunca modifica una fila.
- #2: arranque real sobre una base sin filas de negocio (esquema copiado de la base dev; una base virgen no arranca por la limitacion documentada de la migracion baseline): 248 paises, 1240 traducciones, 3332 regiones y catalogo fiscal 5/9/84/279. Segundo arranque sin cambios. Base temporal borrada.
- #3: common-geography.seeder.spec.ts con totales literales (5 llamadas de 248 filas, idioma fijado por el nombre de Espana en cada idioma, 1 llamada de 3332 regiones), tabla con datos no crea nada, puertas independientes, error que se propaga para el rollback.
- #4: blueprint/fiscal/CONTEXT.md sin la precondicion manual; blueprint/common/CONTEXT.md con la seccion Geography seed.
Comando declarado: pnpm --filter aurora-back test src/@app/common/shared/, 11 tests en verde. test:packager 264/0.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; escribe miles de filas en la base al arrancar
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #345
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-28 22:23
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
