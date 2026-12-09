---
id: T-363
title: >-
  Extraer del texto del documento el CIF del proveedor cuando Document
  Intelligence no lo devuelve
status: Done
assignee: []
created_date: '2026-11-04T10:52:00Z'
updated_date: '2026-11-04T11:56:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
references:
  - T-362
priority: medium
type: enhancement
ordinal: 234001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cuando Document Intelligence no rellena `VendorTaxId`, la factura llega sin CIF de proveedor (`supplierTin` nulo), la búsqueda por CIF no encuentra candidatos (`NOT_FOUND`) y la factura va a revisión, aunque el CIF esté impreso en el documento. Sin CIF, el desempate por nombre de T-362 tampoco puede actuar.

Evidencia: factura IAG7 `9c049df4-fb1d-4283-9b73-3e0bd518d26d` (2026-11-04 11:39). `supplier_tin` y `extracted_data` sin CIF de proveedor; el `ocr_data` sí lo contiene en el pie: «CONVENCIÓN 2000, S.L. - C.I.F.B82597345 - Paseo Reina Cristina, 9». El texto también trae el CIF del cliente («CIF: A84523505»), que Document Intelligence sí leyó como `CustomerTaxId`. El adaptador lee solo `fields.VendorTaxId` (`business-partner-portal-azure-map-invoice-result.function.ts:43`).

Hecho cuando: con `VendorTaxId` vacío, el adaptador toma el CIF del proveedor del texto del documento (`analyzeResult.content`) si, descartado el CIF del cliente leído, queda exactamente un CIF; si no queda ninguno o quedan varios, sigue vacío como hoy.

Un CIF erróneo sacado del texto no coincide con ningún maestro y termina en `NOT_FOUND`, igual que hoy: el maestro sigue siendo quien valida.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/azure/

Files to touch:
- backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.ts
- backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.ts
- blueprint/business-partner-portal/business-rules/supplier-document.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con VendorTaxId vacío y un solo CIF en el texto distinto del CIF del cliente leído, supplierTaxId toma ese CIF; test con el texto real de la factura 9c049df4 («C.I.F.B82597345» en el pie y «CIF: A84523505» del cliente)
- [x] #2 El CIF del cliente leído (CustomerTaxId) nunca se toma como CIF del proveedor; test
- [x] #3 Sin ningún CIF en el texto, o con dos o más candidatos tras descartar el del cliente, supplierTaxId sigue vacío; un test por cada salida
- [x] #4 Con VendorTaxId relleno, el texto no se consulta y el valor no cambia; test
- [x] #5 La búsqueda reconoce el CIF con o sin separadores y etiquetas pegadas («C.I.F.B82597345», «CIF: B-82597345», «NIF B82597345»); test de la función
- [x] #6 La regla de negocio de supplier-document que cubre el mapeo del OCR queda actualizada (o derogada y sustituida si cambia su semántica) y citada con @rule en el código
- [x] #7 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #644
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-04T10:54:00Z

---

Enfoque acordado en la sesión de creación (2026-11-04):
- Dónde: función pura nueva `business-partner-portal-azure-tax-id-from-content.function.ts`, llamada desde el adaptador de Azure solo cuando `VendorTaxId` viene vacío. El texto completo está en `analyzeResult.content`; el puerto del OCR no cambia.
- Cómo: buscar candidatos por formato (CIF `[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]`, NIF, NIE), quitando separadores internos y aceptando la etiqueta pegada («C.I.F.B82597345»); descartar el `CustomerTaxId` leído con la misma normalización que `businessPartnerPortalTinsMatch` (con o sin prefijo `ES`); usar el CIF solo si queda exactamente uno.
- Fuera de alcance (YAGNI, sin incidente): validar el carácter de control, usar los polígonos de posición, pasar varios candidatos a la identificación.
- PUNTO ABIERTO, medir antes de escribir código: la confianza. Hoy es `readConfidence(supplierTaxId, fields.VendorTaxId)` y aquí ese campo no existe. Comprobar cómo usa el veredicto esa confianza (`doubtThreshold`): si un valor nulo o bajo manda la factura a revisión igual, el cambio no sirve. Decidir el valor con el propietario.

---

created: 2026-11-04T11:21:00Z

---

Evidencia de los criterios (rama task/T-363):
- #1: map-invoice-result spec 'supplier tax id taken from the document text' > 'takes the only id that is not the customer one, with a null confidence' (pie real de 9c049df4). Medido además sobre el content COMPLETO de 9c049df4 en la BD de IAG7: resultado B82597345, sin falsos positivos (InvoiceId 250033207 e IBAN no casan).
- #2: 'never takes the customer id as the supplier one, with or without the ES prefix' + spec de la función 'discards the customer id, also when it is printed with the ES prefix'.
- #3: 'stays null when the text has no tax id' y 'stays null when two ids remain after discarding the customer one'.
- #4: 'ignores the text when VendorTaxId has a value'.
- #5: tax-id-from-content spec 'recognizes %s' («C.I.F.B82597345», «CIF: B-82597345», «NIF B82597345», NIF, NIE, puntos) + tres tests de guardas (prefijo ES, pegado por la izquierda, dígito de más), cada uno visto en rojo al quitar su guarda.
- #6: BR-BPP-SUPPLIER-DOCUMENT-018 derogada y sustituida por BR-BPP-SUPPLIER-DOCUMENT-023 (cambio de semántica: segunda excepción a «se copia lo que el OCR leyó»). @rule 023 en la función nueva, mapHeader() y las cuatro funciones que citaban 018. BR-BPP-PURCHASE-INVOICE-HEADER-023: caso 13 (confianza null) y referencia de línea corregida.
- #7: procesos sin cambios (pnpm processes:validate OK; ningún proceso cita 018). Reglas actualizadas: BR-BPP-SUPPLIER-DOCUMENT-018 (derogada), BR-BPP-SUPPLIER-DOCUMENT-023 (nueva), BR-BPP-PURCHASE-INVOICE-HEADER-023. br:validate 0 errores 0 warnings.
- Confianza del id tomado del texto: null (decisión del propietario, 2026-11-04). Medido: doubtThreshold solo usa la confianza de clasificación; la confianza de campo solo activa el paso 2.
- DoD: tests del BC 2157/2157; Prettier OK; hr:lint-barrels sin avisos en ficheros del diff (35 preexistentes).
- Revisión: judgment-day (1 juez, 2 rondas) APPROVED + /code-review medium; hallazgos verificados corregidos, el resto sin incidente.

---

created: 2026-11-04T11:56:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
