---
id: T-362
title: Desempatar por nombre el proveedor cuando varios comparten el CIF leído
status: Done
assignee: []
created_date: '2026-11-04T08:41:00Z'
updated_date: '2026-11-04T10:40:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
references:
  - T-341
  - T-142
priority: medium
type: enhancement
ordinal: 233001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Cuando el CIF leído de una factura coincide con varios proveedores, la identificación devuelve `SEVERAL` y la factura va a revisión humana, aunque el nombre leído señale de forma evidente a uno de ellos. Medido en IAG7 (T-341): el CIF `B82597345` coincide con «APARTHOTEL CONVENCION BARAJAS» y «NOVOTEL MADRID CENTER», y Document Intelligence lee «NOVOTEL MADRID CENTER». Cada factura de ese proveedor exige una revisión que el nombre resolvería.

Propuesta: un desempate por nombre que se aplica solo cuando la búsqueda por CIF devuelve 2 candidatos o más, sin límite superior. El CIF leído coincide con todos los candidatos, así que el nombre no corrige ningún dato leído: solo elige entre proveedores válidos.

1. Normalizar el nombre leído (`supplierLegalName`) y el de cada candidato: mayúsculas, sin acentos ni signos, y sin palabras que no distinguen (formas jurídicas como «S.A.» o «S.L.»).
2. Comparar por palabras, no por caracteres: la parte de las palabras del nombre más corto que aparece en el otro. «NOVOTEL MADRID» frente a «NOVOTEL MADRID CENTER» vale 1; frente a «APARTHOTEL CONVENCION BARAJAS» vale 0. Un prefijo como «HOTEL NOVOTEL MADRID CENTER» no penaliza.
3. Asignar solo con ganador claro: la mejor puntuación supera un umbral Y le saca una ventaja mínima a la segunda. Sin ganador claro, o sin nombre leído, el resultado sigue siendo `SEVERAL` y la factura va a revisión, como hoy.
4. Umbral y ventaja como claves key-value del BC (`TOOLS_KEY_VALUE_CONFIG`), sembradas en `business-partner-portal.seed.ts`, como `businessPartnerPortal.documentExtraction.doubtThreshold`.
5. Traza informativa con los candidatos y sus puntuaciones. La traza no decide el flujo.

Aplica a los dos caminos que hoy devuelven `SEVERAL`: el caso 1 (canal portal con CIF que contradice al proveedor del canal) y el caso 3 (búsqueda por CIF).

Alternativa descartada: pedir al modelo del paso 2 que elija. Cuesta en cada factura, no es determinista y solo cubre las facturas que pasan por el paso 2.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-identification/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-supplier-name-match.function.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/index.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/@api/business-partner-portal/shared/types/business-partner-portal.types.ts
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con 2 o más candidatos por CIF y un nombre leído que supera el umbral y la ventaja, se asigna ese proveedor; test con 2 candidatos y con 10
- [x] #2 Sin ganador claro (bajo el umbral, empate o ventaja insuficiente) o sin nombre leído, el resultado sigue siendo SEVERAL y la factura va a revisión; un test por cada salida
- [x] #3 La comparación es por palabras normalizadas: un prefijo o sufijo extra («HOTEL NOVOTEL MADRID CENTER», «NOVOTEL MADRID») no impide la coincidencia; test de la función
- [x] #4 Umbral y ventaja son claves key-value sembradas, leídas en cada identificación
- [x] #5 Una traza informativa registra los candidatos y sus puntuaciones cuando se aplica el desempate
- [x] #6 Se aplica en los caminos que hoy devuelven SEVERAL: caso 1 (canal portal) y caso 3 (búsqueda por CIF)
- [x] #7 BR-BPP-PURCHASE-INVOICE-HEADER-038 actualizada con el desempate y citada con @rule en el código
- [x] #8 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Evidencia de los criterios (commit a5eb2b2e5, rama task/T-362):
- #1: `business-partner-portal-supplier-name-match.function.ts:71` (`businessPartnerPortalChooseSupplierByName`) y `…identification-resolve.service.ts:258` (`resolveByReadTin`). Tests: 'picks the right one among ten candidates', 'assigns the candidate whose name matches the read one and copies its master data', 'assigns the right candidate among ten'.
- #2: un test por salida en los dos specs: bajo el umbral, empate, ventaja insuficiente, sin nombre leído ('stays SEVERAL when …').
- #3: normalización en `…name-match.function.ts:33` y puntuación en `:50`; spec 'does not penalize an extra prefix or suffix', 'drops the legal form %s'.
- #4: claves `businessPartnerPortal.identification.supplierNameMatch.threshold` (0.8) y `.margin` (0.3), sembradas en `business-partner-portal.seed.ts:873-892` con `isCached: true`; se leen con `getKeyValue` en cada identificación con varios candidatos. Test: 'reads both keys on every identification, so a change applies to the next run'.
- #5: traza `SUPPLIER_NAME_TIEBREAK` (nuevo valor del enum en `purchase-invoice-trace.aurora.yaml`, regenerada back y front), escrita en la misma transacción en cada pasada con 2 o más candidatos; tests en `describe('trace')`. Decisión del propietario: una traza por pasada.
- #6: caso 1 (canal PORTAL) y caso 3 (búsqueda por CIF), los dos a través de `resolveByReadTin`; tests de los dos caminos.
- #7: por decisión del propietario (convención 7 de business-rules-guard), la BR-BPP-PURCHASE-INVOICE-HEADER-038 se deroga y la sustituye la BR-BPP-PURCHASE-INVOICE-HEADER-059, con el desempate; `@rule BR-BPP-PURCHASE-INVOICE-HEADER-059` en el servicio (clase y `pickCandidate`) y en la función.
- #8: procesos con /processes:check — sin cambios; reglas con /business-rules:check — actualizados BR-BPP-PURCHASE-INVOICE-HEADER-038 (derogada), -059 (nueva); referencias movidas en -003, -039, -041, -043, CONTEXT.md, partner-extraction-field.md y supplier-document.md.

Puertas: un juez judgment-day (ronda 1: 7/7 presentes, 2 WARNING reales y 2 sugerencias corregidos), /code-review medium (2 hallazgos reales corregidos: coma flotante en la ventaja e isCached; 7 como INFO por YAGNI), segunda revisión del juez: APPROVED. Tests de BPP: 148 ficheros, 2137 tests pasan. Prettier y hr:lint-barrels limpios; br:validate 0 errores y 0 avisos; mirror del packager sin diferencias.

PR: https://github.com/avvale/aurora-catalyst/pull/641

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised de la creación; sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #641
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-04T10:40:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
