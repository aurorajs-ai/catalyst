---
id: T-444
title: Cuadrar la suma de las cuotas de línea de cada tipo con la cuota del desglose
status: In Progress
assignee: []
created_date: '2026-11-23T12:52:00Z'
updated_date: '2026-11-23T17:54:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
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
- [ ] #2 La extracción (paso 1 y paso 2) y la derivación de la revisión (previsualización y guardado) calculan los valores de línea a 4 decimales, sin redondear a céntimos; la cuota de línea es positionTotal × porcentaje / 100 a 4 decimales. Las cifras de cabecera y de desglose que salen de las líneas se redondean una sola vez a céntimos
- [ ] #3 Reextraer la factura 4000079792 de Barceló da, por tipo, bases de 3508,36 y 2345,45 y cuotas de 350,84 y 492,55 al sumar las líneas y redondear una vez, y guardar su revisión no lo cambia
- [ ] #4 Regla de negocio nueva que extiende BR-BPP-SUPPLIER-DOCUMENT-042 y BR-BPP-PURCHASE-INVOICE-HEADER-018 con la precisión de 4 decimales de la línea y el redondeo único en el pie, citada con @rule en el código que lo implementa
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
