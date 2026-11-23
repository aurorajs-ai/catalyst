---
id: T-444
title: Cuadrar la suma de las cuotas de línea de cada tipo con la cuota del desglose
status: Done
assignee: []
created_date: '2026-11-23T12:52:00Z'
updated_date: '2026-11-23T22:32:00Z'
labels:
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
  - tier:complex
milestone: m-21
dependencies:
  - T-442
priority: medium
type: enhancement
ordinal: 318001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los valores de línea se redondean a céntimos antes de sumarlos. En una lectura con IVA incluido, el neto de cada línea (990 / 1,21 = 818,1818) se guarda como 818,18, y la cuota de línea se redondea también línea a línea. La suma de las líneas de un tipo se separa de la base y de la cuota del desglose que imprime la factura.

Evidencia: factura 2026/000031 (Barceló, nº 4000079792, id 77c5e7e0-5e40-4bfa-a7e6-a790b91caed8). Imprime líneas con IVA incluido que cuadran: al 21 % suman 2838,00 → base 2838 / 1,21 = 2345,4545 (impresa 2345,45) → cuota 492,5455 (impresa 492,55); al 10 % suman 3859,20 → base 3508,3636 (3508,36) → cuota 350,84. Nuestros netos redondeados suman 2345,44 y 3508,37, y las cuotas de línea 492,56 y 350,85.

Decisión (con el responsable, 2026-11-23): sin reparto. Los valores de línea son datos de cálculo y pasan a 4 decimales: unitPrice, subtotal, discountAmount y positionTotal de purchase-invoice-position, y amount de purchase-invoice-position-tax. La cabecera y el desglose siguen a 2 decimales: son las cifras finales de la factura y se redondean una sola vez. El YAML lo marca en la descripción de cada columna. El envío a IAG7 manda la cuota de línea tal cual.

Hecho cuando: en una factura extraída y en una revisión guardada, la suma de las líneas de cada tipo, redondeada una vez a céntimos, da la base y la cuota del desglose de la factura de Barceló.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Las columnas unitPrice, subtotal, discountAmount y positionTotal de purchase-invoice-position y amount de purchase-invoice-position-tax tienen 4 decimales en el YAML, el código regenerado (back y front) y una migración; su descripción dice que son datos de cálculo. Las columnas monetarias de purchase-invoice-header y purchase-invoice-tax-breakdown siguen a 2 decimales y su descripción dice que son cifras finales de la factura, leídas o derivadas una vez de las líneas
- [x] #2 La extracción (paso 1 y paso 2) y la derivación de la revisión (previsualización y guardado) calculan los valores de línea a 4 decimales, sin redondear a céntimos; la cuota de línea es positionTotal × porcentaje / 100 a 4 decimales; la conversión a neto no mueve ningún resto a la línea mayor. Las cifras de cabecera y de desglose que salen de las líneas se redondean una sola vez a céntimos
- [x] #3 Con las líneas impresas de la factura 4000079792 de Barceló, la extracción da, por tipo, bases de 3508,36 y 2345,45 y cuotas de 350,84 y 492,55 al sumar las líneas y redondear una vez, y la derivación de la revisión (guardado) da las mismas cifras de desglose
- [x] #4 Reglas de negocio nuevas: BR-BPP-SUPPLIER-DOCUMENT-043 extiende 033 y 042 (paso 1 y paso 2: 4 decimales y sin resto en la línea mayor); BR-BPP-PURCHASE-INVOICE-HEADER-085 extiende 018 y 084 (revisión: 4 decimales en la línea y redondeo único en el pie). Citadas con @rule en el código que las implementa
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
## 1. Consulta de catálogos
- Reglas de negocio (bc business-partner-portal): 033, 041, 042 (supplier-document) y 018, 074, 084 (purchase-invoice-header). Contradicción con 033 (resto en la línea mayor) resuelta con el responsable: regla nueva que la extiende.
- Reglas del harness por `backend/src/@app/**`: HR-BARRELS-001..005, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-ACL-001, HR-FLOWS-001 (no aplica), HR-MODES-001 (derogada).

## 2. Declaraciones
- Procesos afectados: None (`review-supplier-invoice` no cambia de pasos; la extracción no tiene proceso).
- Reglas de negocio: mantiene 041 y 074; extiende 033 y 042 → nueva BR-BPP-SUPPLIER-DOCUMENT-043; extiende 018 y 084 → nueva BR-BPP-PURCHASE-INVOICE-HEADER-085.
- Reglas del harness: HR-CODEGEN-001 COMPLY (regeneración con --force y conciliación de cada .origin); HR-BARRELS COMPLY (imports nuevos por barrel o por el patrón que ya usa la carpeta); HR-PERSISTENCE-001 COMPLY (el delta sigue con Obj.diffAtomic); HR-ACL-001 COMPLY.

## 3. Diseño
Enfoque único, decidido con el responsable. El reparto de la cuota quedó descartado porque fuerza líneas.
- Escala: unitPrice, subtotal, discountAmount, positionTotal y la cuota de línea a 4 decimales. discountPercent y percentage siguen a 2. Cabecera y desglose a 2.
- Paso 1: el neto de una línea con IVA incluido es importe / (1 + porcentaje) a 4 decimales; la vía proporcional es importe × subtotal / total a 4 decimales; sin resto en la línea mayor. La prueba de vía 2 / vía 3 (tolerancia + medio céntimo por línea convertida) no cambia.
- Cuota de línea: positionTotal × round(porcentaje, 2) / 100 a 4 decimales (`businessPartnerPortalLineTaxAmount`).
- Paso 2: las comparaciones de cambio de una línea se hacen a 4 decimales; las sumas por tipo frente al desglose impreso redondean una vez la suma.
- Revisión: el cálculo de línea (compute) a 4 decimales; derive redondea una vez a céntimos la base de cada fila (suma sin redondear), el subtotal y el total. La cuota automática de la fila sale de la base sin redondear: con Barceló da 2345,4545 × 21 % = 492,5455 → 492,55, igual que la factura.
- Validación (regla 3): suma de positionTotal sin redondear por línea, redondeo una vez.
- Envío a IAG7: sin cambios de código; netAmount y cuota salen a 4 decimales; el total de línea ya se redondea a céntimos.
- Frontend: regenerar los dos módulos; en el código propio de la revisión, el espejo del cálculo usa escala 4 para los valores de línea; la rejilla muestra los importes de línea a 2 decimales (redondeo visual) y los inputs conservan el valor de 4 decimales; una línea no editada no se reenvía redondeada.
- YAML: descripción de cada columna de 4 decimales: dato de cálculo. Descripción de cada columna monetaria de cabecera y desglose: cifra final de la factura, leída o derivada una vez de las líneas, sin cálculos de línea a partir de ella.
- Test runner: `pnpm --filter aurora-back test src/@app/business-partner-portal/` y el test acotado de front (`ng test --include`).

## 4. Pasos (TDD: test que falla antes de cada implementación)
1. YAML (4 ficheros) → `pnpm cli:build` → `catalyst generate back|front module` de purchase-invoice-position y purchase-invoice-position-tax con --force → conciliar cada .origin → `pnpm db:generate --name widen-purchase-invoice-line-amounts-to-4-decimals` y `pnpm db:check`.
2. Test Barceló en el mapper (13 líneas impresas) que falla → reconcile y line-amount-columns a 4 decimales, sin resto.
3. Tests de line-tax-amount y del paso 2 que fallan → cuota y comparaciones a 4 decimales.
4. Test Barceló en derive (guardado) y tests de compute que fallan → revisión a 4 decimales en la línea y redondeo único en el pie; regla 3 de la validación.
5. DTO de guardado (texto «up to 2 decimals» del precio) y frontend (espejo del cálculo, formato, specs).
6. Reglas 043 y 085 con catalyst-business-rules-guard, @rule en el código, índice; actualizar los tests existentes que afirmaban 2 decimales.
7. Verificación: tests acotados back y front, Prettier, barrels lint; judgment-day con dos jueces + adenda de conformidad + comprobación de requisitos de dominio (doc-14); /processes:check, /business-rules:check, manual.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Experimento: vía directa con plan. Reclasificada de Medium a Complex el 2026-11-23 al medir el alcance (dos stacks, regeneración de dos módulos, migración, unas 8 funciones de cálculo y unos 60 tests); el responsable ordenó seguir por la vía directa con plan.

Decisiones del responsable (2026-11-23):
- Sin reparto de la cuota del desglose: los valores de línea pasan a 4 decimales y se redondean una sola vez en el pie.
- Cabecera y desglose siguen a 2 decimales.
- Se quita el resto del redondeo en la línea mayor de la conversión a neto (BR-BPP-SUPPLIER-DOCUMENT-033): regla nueva que la extiende.
- El envío a IAG7 manda la cuota de línea tal cual.

Evidencia de los criterios (2026-11-23):
- #1: YAML [12,4] en purchase-invoice-position (unitPrice, subtotal, discountAmount, positionTotal) y purchase-invoice-position-tax (amount); regeneración back y front; migración 20261123204932_widen-purchase-invoice-line-amounts-to-4-decimals; db:check sin drift. Cabecera y desglose a 2 decimales con descripción de cifra final (paidAmount: «Stored in cents.»).
- #2: reconcile, line-amount-columns, line-tax-amount, validate-line-tax-corrections, compute y derive a 4 decimales; sin resto en la línea mayor; método por tipo (céntimos solo si la base impresa lo prueba, Malpensa); subtotal = suma de grupos por tipo (businessPartnerPortalGroupedLinesSubtotal).
- #3: tests Barceló en el mapper y en derive: 2345,45/492,55 y 3508,36/350,84; guardado: subtotal 5853,81 y total 6697,20.
- #4: BR-BPP-SUPPLIER-DOCUMENT-043 (extiende 033, 035, 041, 042) y BR-BPP-PURCHASE-INVOICE-HEADER-085 (extiende 011, 018, 074, 084), citadas con @rule; br:validate 0 errores, 0 avisos.
- #5: /processes:check — sin cambios. /business-rules:check — actualizados BR-BPP-SUPPLIER-DOCUMENT-043, BR-BPP-PURCHASE-INVOICE-HEADER-085 (nuevas) y relaciones recíprocas en 011, 033, 035, 041, 042, 074, 018, 084.
- #6: manual — actualizado purchase-invoice-header (es, en): importe de línea a 4 decimales mostrado a céntimos, redondeo único por fila del desglose.
Verificación: backend 2851 tests, frontend 552 tests, tsc limpio en los dos stacks.
judgment-day: ronda 1 con dos jueces, 1 hallazgo grave verificado (proveedores que redondean por línea, Malpensa) y 2 avisos reales verificados (tests que no podían fallar); ronda 2 con un juez: todo resuelto, 3 sugerencias corregidas.

PR: https://github.com/avvale/aurora-catalyst/pull/766

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #766
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-23T22:32:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
