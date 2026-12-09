---
id: doc-15
title: >-
  PRD — Extracción de facturas con Claude: Haiku lee y Sonnet concilia (portal
  de proveedores)
type: specification
created_date: '2026-11-12T00:19:00Z'
updated_date: '2026-11-12T00:19:00Z'
---
# PRD — Extracción de facturas con Claude: Haiku lee y Sonnet concilia

Milestone: m-16 (Portal: Ciclo de vida de la factura). Diseño acordado con el propietario el 2026-11-11 y el 2026-11-12. Estado: sin construir. Sustituye el paso 1 de doc-12 (Azure Document Intelligence) y amplía su paso 2.

## Problema

Azure Document Intelligence lee mal las facturas de proveedor de IAG7. No detecta los descuentos, su plan gratuito (F0) analiza solo 2 páginas por documento, y su confianza por campo no separa las lecturas buenas de las malas.

## Medición

Muestra: 27 facturas reales (hoteles, alquiler de coches, congresos). Referencia de 9 campos por factura (CIF del emisor, número, fecha, moneda, descuento, base, cuota, total e importe a pagar), leída por agentes y validada por el propietario. Tolerancia de 0,011 en los importes. Los modelos se midieron con `effort: 'high'`; otro valor hay que medirlo antes de usarlo.

| Lector | Campos correctos (26 facturas) | Descuentos detectados | Coste por factura |
| --- | --- | --- | --- |
| Azure DI (`prebuilt-invoice`, F0) | 141/234 | 0/5 | — |
| Claude Sonnet 5.5 | 223/234 | 5/5 | ~0,026 $ |
| Claude Haiku 5.5 | 222/234 | 5/5 | ~0,002 $ |

- **Más de 2 páginas (9 facturas):** Azure 32/81; los modelos 78/81. Azure F0 devuelve solo 2 páginas y limita las llamadas con 429.
- **Señal de duda del paso 1 (Haiku, 27 facturas):** `needsReview`, o falta número, fecha o total, o |base + cuota − total| > 0,011. Marca 7 facturas: las 6 que tienen algún error y 1 falsa alarma. Las 20 que pasan tienen 180/180 campos correctos.
- **Fórmula descartada:** bruto + cuota − descuento = total salta en 21 de 27, porque muchas líneas llevan el IVA incluido.
- **Paso 2 (Sonnet sobre esas 7):** 51/63 → 60/63 campos correctos, ~0,035 $ por factura.
  - En 3 facturas cambia cifras y las cuadra; las 3 coinciden con la referencia. En 1 declara que no cuadra.
  - Los 3 errores que quedan son identificadores (dos números de factura y un CIF). El paso 1 ya los tenía; ninguna relectura los corrige.
  - No inventa cifras: los 7 valores nuevos son restas de dos cifras impresas.
  - 10 citas no eran literales porque unía fragmentos con « / » y «...». Por eso la evidencia es una lista de fragmentos y cada acción declara su operación.
- **Descuentos:** los 5 son comisiones de agencia con su propio IVA. Como línea negativa con su impuesto, la derivación que ya existe cuadra. Europcar: 191,21 al 21 % + 30,00 al 0 % − 21,34 al 21 % da base 199,87, cuota 35,67 y total 235,54. Un reparto proporcional de un descuento de cabecera daría 36,28 de cuota.
- **Envío al ERP:** el payload no tiene ningún campo de descuento; el adaptador de IAG7 ya envía una línea negativa como abono.

## Flujo

1. **Paso 1 — Haiku lee.** Devuelve la estructura del portal (cabecera, líneas con sus impuestos, desglose), los campos adicionales y la clasificación `{ isInvoice, needsReview, reviewReason }`. Sin confianza por campo.
2. **Comprobación por código.** La factura es dudosa si el modelo pide revisión, si falta número, fecha o total, o si |base + cuota − total| > 0,01.
3. **Paso 2 — Sonnet, en una sola llamada con los campos del perfil.** Para una factura dudosa valida la lectura del paso 1 y cuadra las cifras con los totales impresos. Solo usa cifras impresas o del paso 1: puede descartar o reclasificar, nunca inventar. Cada acción lleva su evidencia literal, su operación y su explicación, y queda en el historial.
4. **Revisión humana.** Una factura dudosa termina siempre en revisión, con los valores corregidos ya rellenados, los motivos de la duda y las acciones del paso 2.
5. **Aceptar revisión** cierra la duda y la factura sigue a `PROCESSING`: controles y motor de reglas.
6. **Reprocesar** repite los controles y el motor de reglas. Solo llama al modelo si hay algo nuevo que leer.

## Decisiones

1. Claude sustituye a Azure en el paso 1. Se elimina Azure: submódulo, SDK, variables de entorno y el respaldo que tomaba el CIF del texto.
2. Sin confianza por campo: se eliminan la puntuación, `ocrConfidenceScore` y los tres umbrales. La duda sale de la comprobación por código y del `needsReview` del modelo.
3. Un descuento o comisión global es una línea propia en negativo con su impuesto. El campo `discountAmount` de la cabecera se elimina: nadie lo rellenaba ni lo leía, y su fórmula en el YAML era falsa.
4. Los campos de descuento de línea (`discountPercent`, `discountAmount`) se quedan y siguen a 0. La lectura del porcentaje espera a una factura real de ese tipo.
5. La conciliación del paso 2 corre una sola vez por factura. Solo se repite si falló (`EXTENDING_FAILED`).
6. El código comprueba la aritmética de cada operación declarada. Las citas las comprueba el revisor junto al documento; no hay lectura del texto del PDF ni dependencia nueva.
7. Una factura dudosa termina siempre en revisión humana, también cuando el paso 2 cuadra. **Es provisional.** La evidencia es de 20 facturas para el paso 1 y de 3 para las cifras del paso 2. La reabre este dato: la parte de facturas del paso 2 aceptadas cuyas cifras conciliadas el revisor no cambió. Ese día hará falta la verificación de citas por código.
8. «Aceptar revisión» guarda que una persona resolvió la duda. Después, ninguna vuelta al flujo pide la conciliación ni devuelve la factura a revisión por duda.
9. Cada lectura guarda el modelo y la versión del prompt. Con eso y con los valores aceptados en revisión se podrá medir un prompt nuevo sobre facturas reales. El script de reevaluación no entra en este cambio.
10. Los errores que se repiten en un proveedor se corrigen con campos de extracción por proveedor, no en el prompt general.

## Material reutilizable

Parámetros medidos: `client.messages.stream({...}).finalMessage()`, documento PDF en base64, `output_config: { format: { type: 'json_schema', schema }, effort: 'high' }`, `max_tokens: 32000`.

**Prompt del paso 1 (medido, versión 2).** El esquema del prototipo era plano (`grossAmount`, `discountAmount`, `taxBase`, `taxAmount`, `invoiceTotal`, `amountDue`, `needsReview`, `reviewReason`). Hay que adaptarlo a la estructura del portal y a la decisión 3: la comisión sale como línea negativa.

```
You read supplier invoices for an accounts-payable team and answer only with the requested JSON.
Read every page. Copy texts and identifiers exactly as printed. Never invent a value: use null when the document does not show it.
Numbers use a dot as decimal separator and no thousands separator. Dates are YYYY-MM-DD.
grossAmount: sum of the lines before any discount. discountAmount: total discount or commission deducted, as a positive number, 0 when there is none.
taxBase: taxable base after the discount. taxAmount: total tax. invoiceTotal: total of the invoice after the discount. amountDue: the amount the customer must pay.
A printed label can be wrong: a box called "Total" may show the amount before a discount, or the sum of the bases. Derive each value from what the document means, not from the label alone.
amountDue equals invoiceTotal even when the document says the invoice was already collected, paid by card, settled by a third party or has a balance of 0: a payment received does not change what the invoice charges.
An advance or deposit already invoiced and deducted on this invoice is not a discount: leave it out of discountAmount.
taxBase and taxAmount come from the tax summary printed on the invoice: add every row of the summary, including 0%, exempt and non-taxable rows, and take taxAmount from its tax column as printed. When the lines and the summary split the amounts differently, the summary wins.
vendorTaxId is the tax id of the legal issuer of the invoice, not of a company the credit is assigned to.
When no field is labelled as the invoice number, use the main document reference printed on the invoice.
Set needsReview to true when the printed figures do not reconcile (lines, discount, tax and total do not add up) or a value cannot be determined with confidence, and explain why in reviewReason.
```

La regla «the summary wins» empeoró tres facturas cuyo resumen de impuestos no aplica la comisión (Enterprise, Europcar y la factura `UTInvoice_90174286809`): revisarla al adaptar el prompt.

**Prompt del paso 2 (medido).** Recibe el PDF y la lectura del paso 1 en JSON.

```
You are the second step of an accounts-payable extraction pipeline. A first model read the attached invoice; its reading is given as JSON and the code found that it does not reconcile or the first model asked for review.
Your job: validate every value of the first reading against the document, then make the figures reconcile so that taxBase + taxAmount = invoiceTotal and grossAmount - discountAmount = taxBase.
Hard rules:
- Never invent a figure. Every amount you use must be printed on the document or be in the first reading; list them in amountsUsed. You may sum or subtract printed figures, discard a printed figure that does not belong to this invoice, or move it to another field.
- Every action quotes in evidence the exact text of the document that justifies it, and explains it in one sentence (for example: "1300.00 discarded: it is an advance already invoiced on invoice D24/26").
- Record a confirm action for each key field you verified without change.
- discountAmount is net of VAT: a commission or discount with its own VAT counts only its net amount; its VAT reduces taxAmount.
- amountDue equals invoiceTotal even when the document says the invoice was already collected or paid.
- A printed box labelled "Total" may show the amount before a discount or the sum of the bases: derive the meaning, not the label.
- If the figures cannot reconcile with printed figures and a documented reason, set reconciled to false and explain in humanReviewReason what is missing. Never force the result.
Numbers use a dot as decimal separator. Dates are YYYY-MM-DD.
```

Respuesta medida: `fields`, `actions[] { field, kind: confirm | correct | discard | reclassify, from, to, amountsUsed, evidence, explanation }`, `reconciled`, `humanReviewReason`. Dos correcciones acordadas: `evidence` pasa a ser una lista de fragmentos literales, y `amountsUsed` pasa a ser `operation { operands, operator: add | subtract | none, result }`.

## Huecos medidos

- **Muestra pequeña y prompt ajustado a ella.** Los prompts se escribieron con estas mismas facturas; el resultado real será peor.
- **Identificadores por proveedor.** Sixt imprime el número de factura como referencia «Res …V/00/M/00/N», sin etiqueta. Hertz imprime el CIF de la empresa cesionaria del crédito junto al del emisor. Son casos para campos de extracción por proveedor.
- **Facturas impresas que no cuadran.** En una factura de la muestra el total, el importe a pagar y el resumen de impuestos no encajan entre sí. El paso 2 lo declara y la factura queda en revisión: es el resultado esperado.
- **Descuento por línea.** No hay ninguna factura de muestra.
- **El banco de pruebas** (scripts, referencia y resultados) contiene datos de facturas reales y no está en el repositorio.
