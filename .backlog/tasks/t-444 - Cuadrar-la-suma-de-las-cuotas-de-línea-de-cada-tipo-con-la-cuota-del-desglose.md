---
id: T-444
title: Cuadrar la suma de las cuotas de línea de cada tipo con la cuota del desglose
status: In Progress
assignee: []
created_date: '2026-11-23T12:52:00Z'
updated_date: '2026-11-23T20:41:00Z'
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
- [ ] #1 Las columnas unitPrice, subtotal, discountAmount y positionTotal de purchase-invoice-position y amount de purchase-invoice-position-tax tienen 4 decimales en el YAML, el código regenerado (back y front) y una migración; su descripción dice que son datos de cálculo. Las columnas monetarias de purchase-invoice-header y purchase-invoice-tax-breakdown siguen a 2 decimales y su descripción dice que son cifras finales de la factura, leídas o derivadas una vez de las líneas
- [ ] #2 La extracción (paso 1 y paso 2) y la derivación de la revisión (previsualización y guardado) calculan los valores de línea a 4 decimales, sin redondear a céntimos; la cuota de línea es positionTotal × porcentaje / 100 a 4 decimales; la conversión a neto no mueve ningún resto a la línea mayor. Las cifras de cabecera y de desglose que salen de las líneas se redondean una sola vez a céntimos
- [ ] #3 Con las líneas impresas de la factura 4000079792 de Barceló, la extracción da, por tipo, bases de 3508,36 y 2345,45 y cuotas de 350,84 y 492,55 al sumar las líneas y redondear una vez, y la derivación de la revisión (guardado) da las mismas cifras de desglose
- [ ] #4 Reglas de negocio nuevas: BR-BPP-SUPPLIER-DOCUMENT-043 extiende 033 y 042 (paso 1 y paso 2: 4 decimales y sin resto en la línea mayor); BR-BPP-PURCHASE-INVOICE-HEADER-085 extiende 018 y 084 (revisión: 4 decimales en la línea y redondeo único en el pie). Citadas con @rule en el código que las implementa
- [ ] #5 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Experimento: vía directa con plan. Reclasificada de Medium a Complex el 2026-11-23 al medir el alcance (dos stacks, regeneración de dos módulos, migración, unas 8 funciones de cálculo y unos 60 tests); el responsable ordenó seguir por la vía directa con plan.

Decisiones del responsable (2026-11-23):
- Sin reparto de la cuota del desglose: los valores de línea pasan a 4 decimales y se redondean una sola vez en el pie.
- Cabecera y desglose siguen a 2 decimales.
- Se quita el resto del redondeo en la línea mayor de la conversión a neto (BR-BPP-SUPPLIER-DOCUMENT-033): regla nueva que la extiende.
- El envío a IAG7 manda la cuota de línea tal cual.
<!-- SECTION:NOTES:END -->
