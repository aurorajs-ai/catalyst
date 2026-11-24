---
id: T-213
title: >-
  Sembrar el catálogo fiscal por defecto: España, Portugal e Italia con sus
  territorios
status: Done
assignee: []
created_date: '2026-09-28 16:49'
updated_date: '2026-09-28 20:58'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:fiscal'
milestone: m-13
dependencies:
  - T-124
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 85001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una instalación nueva arranca con el catálogo fiscal vacío. Decisión del propietario (2026-09-28, sesión de T-124): el BC fiscal trae un catálogo por defecto de España, Portugal e Italia, compras y ventas, con sus territorios fiscales.
Evidencia del patrón: backend/src/@app/common/shared/services/common-lang.seeder.ts carga los idiomas al arrancar buscando cada fila y creándola solo si falta, sin upsert (el módulo lo excluye, igual que los módulos fiscales). Se registra a mano en common.module.ts con el comentario «re-apply after regen».
Hecho cuando: un FiscalCatalogSeeder, al arrancar, crea los grupos, las posiciones, los impuestos y las filas del pivote que falten, buscando por code, y nunca modifica una fila existente: los tipos, el externalId de SAP y el isActive que cambie una instalación se conservan.

Datos (propuesta de la sesión de T-124; los tipos marcados ⚠ se validan con un asesor fiscal antes del merge; externalId queda vacío):
- Grupos: VAT (IVA), VAT_RE (Recargo de equivalencia), IGIC, IPSI, WITHHOLDING (Retenciones), OTHER (Otros).
- Posiciones: NATIONAL_COMPANY, NATIONAL_COMPANY_REVERSE_CHARGE, INTRA_COMMUNITY_COMPANY, EXTRA_COMMUNITY_COMPANY, PROFESSIONAL_WITH_WITHHOLDING, LANDLORD_WITH_WITHHOLDING, NATIONAL_CONSUMER, EXTRA_COMMUNITY_CONSUMER, RETAILER_EQUIVALENCE_SURCHARGE.
- Pivote por categoría, igual en todos los países: empresa nacional → STANDARD_VAT, EXEMPT_VAT, PASS_THROUGH; con ISP → REVERSE_CHARGE, PASS_THROUGH; intracomunitaria → INTRA_COMMUNITY, PASS_THROUGH; extracomunitaria → IMPORT_SERVICES (compras), EXPORT (ventas), PASS_THROUGH; profesional con retención → STANDARD_VAT, EXEMPT_VAT, WITHHOLDING, PASS_THROUGH; arrendador → STANDARD_VAT, RENTAL_WITHHOLDING; consumidor nacional → STANDARD_VAT, EXEMPT_VAT; consumidor extracomunitario → EXPORT; minorista en recargo → STANDARD_VAT, EQUIVALENCE_SURCHARGE.
- España: IVA 21, 10, 4; exento; intracomunitario; ISP; exportación (ventas); importación de servicios (compras); recargo 5,2 / 1,4 / 0,5 (ventas); IRPF 15, 7, 1, 2 (compras); alquiler 19.
- Canarias (ES-CN, grupo IGIC): 7, 3, 0 (tipo cero), 9,5 ⚠, 15 ⚠, 20 ⚠; exento; ISP.
- Ceuta (ES-CE) y Melilla (ES-ML), grupo IPSI: solo si los tipos vigentes se confirman ⚠; si no, se omiten.
- Portugal continente: IVA 23, 13, 6; exento; intracomunitario; autoliquidação; exportación; importación de servicios; retención IRS categoría B 23 ⚠ (antes 25); rentas 25.
- Madeira (PT-MA): 22, 12, 5 ⚠ (el reducido pudo pasar al 4). Azores (PT-AC): 16, 9, 4. Exento en cada uno.
- Italia: IVA 22, 10, 5, 4; esente; intracomunitaria; inversione contabile; non imponibile (exportación); importación de servicios; ritenuta 20.
- Suplido (OTHER, PASS_THROUGH) en los tres países.
- Ámbito C+V son dos filas (sufijos _P y _S); code con país, territorio y lado (p. ej. ES_VAT_21_P, ES_CN_IGIC_7_S).
Fuera: OSS (ventas a consumidores de la UE), importación de bienes con DUA, intracomunitaria sin VIES, separación intracomunitaria bienes/servicios (se añade si el SAP de IAG7 tiene dos indicadores; ver T-158).

Test command: pnpm --filter aurora-back test fiscal

Files to touch:
- backend/src/@app/fiscal/shared/
- backend/src/@api/fiscal/fiscal.module.ts
- blueprint/fiscal/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un FiscalCatalogSeeder en backend/src/@app/fiscal/shared/ se ejecuta al arrancar y está registrado a mano en fiscal.module.ts con el comentario de re-aplicar tras regenerar, como CommonLangSeeder
- [x] #2 Busca cada grupo, posición e impuesto por code y la relación del pivote por (taxId, positionId), y crea solo lo que falta; nunca modifica una fila existente
- [x] #3 Las regiones se resuelven por su code ISO 3166-2 (ES-CN, ES-CE, ES-ML, PT-MA, PT-AC) y los países por iso3166Alpha2; si una región o un país no existe, el arranque falla con un mensaje que lo nombra
- [x] #4 El pivote se genera con la regla por categoría; ninguna posición admite dos impuestos del mismo país, territorio, ámbito y porcentaje, salvo los casos conocidos documentados (tipo cero frente a exento del IGIC)
- [x] #5 Tests (TDD): primer arranque crea todo; segundo arranque no crea ni cambia nada; una fila editada (porcentaje, externalId, isActive) se conserva; una fila borrada se vuelve a crear
- [x] #6 Los tipos marcados ⚠ están validados por el propietario o un asesor fiscal antes del merge, o se retiran del seed
- [x] #7 blueprint/fiscal/CONTEXT.md describe el catálogo por defecto, qué incluye y qué deja fuera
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
Decision del propietario 2026-09-28: los tipos marcados como no validados se retiran del seed. Fuera: IGIC 9,5 15 y 20; todo el IPSI de Ceuta y Melilla; retencion IRS categoria B de Portugal; tipo reducido de Madeira. Una instalacion los crea desde la interfaz cuando un asesor los confirme.

Decision del propietario 2026-09-28, tras la revision: el seed solo siembra cuando el catalogo esta vacio (ningun grupo fiscal). Sustituye la ultima clausula del criterio 5: una fila borrada ya no vuelve a crearse; un borrado, un renombrado o un vinculo quitado por la instalacion se conserva. Coste aceptado: una ampliacion futura del catalogo por defecto no llega a instalaciones con datos.

Evidencia de los criterios (2026-09-28):
- #1: FiscalCatalogSeeder en backend/src/@app/fiscal/shared/services/fiscal-catalog.seeder.ts; registrado a mano en backend/src/@api/fiscal/fiscal.module.ts con el comentario de re-aplicar tras regenerar.
- #2: por decision del propietario (nota anterior), el seed corre solo con el catalogo vacio (ningun FiscalTaxGroup) y en una transaccion; nunca modifica ni recrea una fila. Arranque real contra la base dev: primer arranque 5/9/84/279, segundo arranque sin cambios.
- #3: paises por iso3166Alpha2 y regiones por code a traves del puerto cross-BC FISCAL_GEOGRAPHY_READER (@bridges/fiscal/geography, adaptador en @bridges/common/geography); se resuelven antes de escribir y un fallo nombra el codigo. Tests en fiscal-catalog.seeder.spec.ts.
- #4: tabla categoria-posiciones en fiscal-catalog-seed.data.ts, fijada literalmente en fiscal-catalog-seed.data.spec.ts; test de invariante con la unica excepcion IGIC tipo cero frente a exento.
- #5: tests de primer arranque (totales literales), catalogo no vacio no crea nada, rollback si falla una escritura, y ids uuidv5 recalculados (98). La clausula de fila borrada recreada queda sustituida por la decision del propietario.
- #6: tipos no validados retirados del seed; su ausencia la fija un test.
- #7: seccion Catalogo por defecto en blueprint/fiscal/CONTEXT.md, con la precondicion de la geografia (T-215).
Comando declarado: pnpm --filter aurora-back test fiscal, 18 tests en verde. test:packager 264/0 tras excluir los puentes fiscal y common de la plantilla.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; tipos fiscales a validar por el propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 5 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #344
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-28 20:58
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
