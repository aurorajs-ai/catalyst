---
id: T-215
title: Sembrar en el arranque los países y las regiones del BC common
status: In Progress
assignee: []
created_date: '2026-09-28 19:24'
updated_date: '2026-09-28 21:00'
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
- cliter/fiscal/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un seeder en backend/src/@app/common/shared/ crea al arrancar los países y las regiones de common.seed.ts que falten, y nunca modifica una fila existente
- [ ] #2 En una base vacía, el arranque completo termina sin error y FiscalCatalogSeeder encuentra ES, PT, IT, ES-CN, PT-MA y PT-AC
- [ ] #3 Tests (TDD): primer arranque crea todo; segundo arranque no crea ni cambia nada; una fila editada se conserva
- [ ] #4 Se elimina de cliter/fiscal/CONTEXT.md la precondición de cargar la geografía a mano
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
Decision del propietario 2026-09-28: common siembra paises y regiones solo cuando su tabla esta vacia (common_country para paises, common_administrative_area_level_1 para regiones), en una transaccion, igual que el seed fiscal de T-213. Sustituye el buscar cada fila y crear la que falte del criterio 1: una fila borrada no vuelve. Motivo: unas 3580 consultas en cada arranque y el mismo problema de borrados que T-213. Medido: common.seed.ts tiene 248 paises (1240 filas en 5 idiomas) y 3332 regiones de nivel 1 con ids literales; la base dev tiene esos mismos ids. El nivel 2 (1177 filas) queda fuera del alcance.
<!-- SECTION:NOTES:END -->
