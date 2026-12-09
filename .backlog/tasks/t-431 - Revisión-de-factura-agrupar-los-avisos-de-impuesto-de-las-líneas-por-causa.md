---
id: T-431
title: 'Revisión de factura: agrupar los avisos de impuesto de las líneas por causa'
status: Done
assignee: []
created_date: '2026-11-21T08:45:00Z'
updated_date: '2026-11-21T10:54:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-21
dependencies: []
priority: medium
type: enhancement
ordinal: 303001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la tabla de líneas de la revisión de una factura escribe un aviso de impuesto bajo cada impuesto de cada línea (`purchase-invoice-lines-grid.component.ts`, bucle `warningsOf`). Una factura con muchas líneas y la misma causa repite el mismo texto en cada una: LIN-000001/26 (135 billetes, IGIC 0 % fuera del catálogo) lo muestra 135 veces y tapa la tabla.
Decisión del propietario (2026-11-21): un resumen por causa encima de la tabla (texto del aviso, impuesto y número de líneas afectadas) y, en cada línea, el badge del impuesto marcado como aviso con el motivo en un tooltip; sin texto repetido por línea.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts
- frontend/public/i18n/business-partner-portal/es.json
- frontend/public/i18n/business-partner-portal/en.json
- blueprint/business-partner-portal/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Encima de la tabla de líneas, un resumen muestra una fila por causa distinta de aviso de impuesto de línea, con el impuesto, el motivo y el número de líneas afectadas
- [x] #2 Cada línea con aviso marca el badge de su impuesto como aviso y da el motivo en un tooltip accesible; ya no se repite el texto del aviso bajo la línea
- [x] #3 Los avisos de la factura y del desglose de impuestos no cambian
- [x] #4 Tests del componente que fallarían si se quitara la agrupación o la marca del badge
- [x] #5 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## 1. Catálogos consultados
- Reglas de negocio: ninguna regla enuncia cómo se dibuja un aviso de impuesto de línea; los avisos los da el backend (BR-BPP-PURCHASE-INVOICE-HEADER-074, sumas y avisos de la revisión) y no cambian. Se comprueba con `/business-rules:check`.
- Reglas del harness: `frontend/**` — un cambio dentro de un componente existente, sin imports entre BC ni ficheros nuevos: COMPLY.

## 2. Declaraciones
- Procesos afectados: ninguno (la revisión mantiene sus pasos; solo cambia cómo se ve un aviso).
- Reglas de negocio: None.
- Reglas del harness: COMPLY.

## 3. Diseño
Decisión del propietario (2026-11-21): un resumen por causa encima de la tabla de líneas y, en cada línea, el badge del impuesto marcado como aviso con el motivo en un tooltip. Sin texto repetido por línea.

Dónde se agrupa:
- A) En el componente, dentro de la plantilla o de un `computed` que recorre las líneas.
- B) Una función pura en `purchase-invoice-review.derive.ts` (junto a `groupReviewWarnings`) que recibe las posiciones con sus impuestos y `warnings.positionTaxes` y devuelve una fila por causa: el aviso, el texto del impuesto y el número de líneas distintas afectadas, en el orden de la primera línea. El componente la llama desde un `computed`.
- Elegida B: es lógica de datos sin DOM, se prueba sin montar el componente y sigue el patrón del fichero (`groupReviewWarnings`).

Causa = el mismo aviso (mismo código y parámetros, el texto que da `reviewWarningText`) sobre el mismo impuesto (`lineTaxText`). Una línea con dos impuestos con aviso cuenta en cada causa.

Vista:
- Resumen encima de la tabla, solo si hay avisos de línea: una fila por causa con icono de aviso, impuesto, motivo y «N líneas». Un solo `role="alert"` para todo el resumen (hoy hay uno por aviso).
- Badge del impuesto con aviso: variante de aviso de Spartan (`hlmBadge` destructive u outline con color de aviso, lo que ya use la app), icono y `hlmTooltip` con el motivo; el motivo también va en `aria-label`/`aria-describedby` para que no dependa del ratón.
- Se quita el `@for (warning of warningsOf(tax.id))` que escribe el texto bajo cada línea.
- Avisos de la factura y del desglose: sin cambios.

Estrategia de test: Vitest/Angular (`ng test --include`). Test de la función (una causa en N líneas = una fila con N; dos causas = dos filas; sin avisos = vacío) y del componente (el resumen se pinta; el badge lleva la marca y el motivo; no queda texto de aviso por línea).

## 4. Pasos (TDD: test en rojo antes de cada implementación)
1. Función de resumen en `purchase-invoice-review.derive.ts`: tests, después la función.
2. Componente `purchase-invoice-lines-grid`: tests del resumen y del badge, después la plantilla; traducciones es/en del resumen («N líneas»).
3. Manual: revisar el capítulo `purchase-invoice-header` si describe el aviso bajo la línea.
4. Comprobación visual en el navegador con LIN-000001/26.
5. `/processes:check`, `/business-rules:check`; puerta Medium: judgment-day (un juez, veredicto doble) + `/code-review medium`.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia

- AC1: `groupLineTaxWarningCauses` (purchase-invoice-review.derive.ts) agrupa por código + impuesto; resumen `hlmAlert` en purchase-invoice-lines-grid.component.ts. Visto en LIN-000001/26: una fila «IGIC 0% … 135 líneas».
- AC2: badge rojo con icono, tooltip solo en badges con aviso y motivo como texto oculto dentro del badge, en vista y en edición; texto por línea eliminado.
- AC3: avisos de factura y desglose sin cambios (`groupReviewWarnings` igual).
- AC4: 409 tests del módulo en verde; prueba en rojo con la clave antigua: 8 fallos.
- AC5: procesos sin cambios (`processes:validate` limpio); reglas sin cambios (solo cambia la presentación de los avisos).
- AC6: manual actualizado: `purchase-invoice-header` (es, en).

## Rondas de verificación (doc-14)

- judgment-day R1 (1 juez): CRITICAL impuesto del catálogo con aviso sin marca en edición; WARNING real aria-describedby pisado por el tooltip de Spartan; sugerencia tooltip en todos los badges. Arreglados.
- Re-juicio R2: resuelto; INFO motivo leído dos veces con el tooltip abierto (sin código).
- `/code-review medium`: la clave incluía `detail` con el `rowId` de cada fila, así que no agrupaba nada con datos reales (los tests usaban `detail: {}`); resumen con cifras de una sola línea; TAX_AMBIGUOUS con texto de impuesto sin catálogo. Arreglados con fixtures en la forma del backend.
- Re-juicio R3: resuelto; sugerencia aplicada (el test comprueba las cifras en cada badge).
- Añadido a petición del propietario: ancho máximo y varias líneas para la descripción.

PR #752. Ancho de la descripción ajustado con el propietario: dos tercios de la tabla.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #752
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-21T10:54:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
