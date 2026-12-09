---
id: T-411
title: >-
  Excluir el CIF de la sociedad en el paso dos y leer el anticipo deducido como
  línea negativa
status: Done
assignee: []
created_date: '2026-11-16T12:13:00Z'
updated_date: '2026-11-16T14:06:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: high
type: bug
ordinal: 283001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Experimento T-351: sigue doc-14 (vía directa con plan).

Problema: dos fallos de lectura dejan mal la factura 105/26 de Euroforum (2026/000002, id 6d64f6b1-c902-4627-85b6-2e1559f33ee2). (1) El paso dos sustituye el CIF del emisor (A78914223) por el de la sociedad (ESA84523505): da SEVERAL_SUPPLIERS en vez de WITHOUT_SUPPLIER. (2) El paso uno omite el anticipo deducido (PAGO FACTURA DEPOSITO D24/26, 10 %, -16.625 €): las líneas no cuadran con la base impresa y da TAX_ERROR.

Evidencia: extracted_data.readings[1].replacedFields = [supplierTin] (step-two-v4); el paso dos no recibe legalEntityTin (business-partner-portal-anthropic-build-step-two-request.function.ts), el paso uno sí (línea 80). El prompt del paso uno ordena «leave it out of lines» para un anticipo (línea 26), regla activa BR-BPP-SUPPLIER-DOCUMENT-029, caso 5.

Hecho cuando: el paso dos excluye el CIF de la sociedad igual que el paso uno, y un anticipo deducido se lee como línea negativa con su impuesto.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/ src/@app/business-partner-portal/shared/extraction-step-two/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts
- backend/src/@app/business-partner-portal/shared/extraction-step-two/
- blueprint/business-partner-portal/business-rules/supplier-document.md
- blueprint/business-rules-index.json
- docs/business-rules/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La petición del paso dos recibe el CIF de la sociedad y avisa al modelo de que es el cliente, nunca el proveedor; documentado en una regla de negocio nueva de supplier-document (id en el PR)
- [x] #2 El paso uno lee un anticipo o depósito ya facturado y deducido como una entrada más de lines, con importe negativo y su porcentaje de impuesto; una regla nueva deroga BR-BPP-SUPPLIER-DOCUMENT-029 y enuncia el caso
- [x] #3 Las versiones de prompt suben a step-one-v6 y step-two-v5 (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [x] #4 Con el PDF real de la factura 105/26 de Euroforum, la lectura da CIF A78914223, 5 líneas que cuadran con el desglose impreso y el aviso WITHOUT_SUPPLIER, sin SEVERAL_SUPPLIERS ni TAX_ERROR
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
Experimento T-351 (doc-14): vía directa con plan.

1. Catálogos consultados
- Reglas de negocio: BR-BPP-SUPPLIER-DOCUMENT-029 (activa; su caso 5 ordena dejar fuera el anticipo: contradicción, se deroga por orden de la tarea), BR-BPP-SUPPLIER-DOCUMENT-027 (conciliación de líneas), BR-BPP-PURCHASE-INVOICE-HEADER-069 (versión de prompt), BR-BPP-PURCHASE-INVOICE-HEADER-071 (contrato de operaciones del paso 2).
- Reglas del harness por byPath (backend/src/@app/**): HR-BARRELS-001..005, HR-MODES-001, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001. Ningún VIOLATE previsto.

2. Declaraciones
- Procesos afectados: None (cambia la calidad de lectura, no los pasos de review-supplier-invoice).
- Reglas de negocio: deroga BR-BPP-SUPPLIER-DOCUMENT-029; Nuevas BR-BPP-SUPPLIER-DOCUMENT-030 (sustituye a 029: conserva todo su enunciado salvo el anticipo, que pasa a ser una línea negativa con su impuesto) y BR-BPP-SUPPLIER-DOCUMENT-031 (la petición del paso 2 lleva el CIF de la sociedad como cliente, nunca proveedor); mantiene 027, HEADER-069 (sube versiones), HEADER-071.
- Reglas del harness: COMPLY HR-BARRELS-* (imports por ruta hoja dentro del BC, como ya hace el servicio de contexto); COMPLY el resto (sin persistencia nueva ni cruce de BC: legal-entity es del mismo BC).

3. Diseño
- Origen del CIF en el paso 2. A) El servicio de contexto toma legalEntityId del documento de proveedor que ya lee (readDocument) y pide el maestro con BusinessPartnerPortalFindLegalEntityByIdService: misma fuente que el paso 1 (worker de extracción, readLegalEntityTin). B) Usar legalEntityTin guardado en la cabecera: es el valor LEÍDO por el OCR, puede ser justo el CIF equivocado. Elegido A.
- Tipo: BusinessPartnerPortalExtractionStepTwoRequest gana legalEntityTin: string | null (null en la rama vacía y sin sociedad).
- Prompt paso 2: la frase va en el texto de usuario, igual que en el paso 1 («The tax id of our company is X: it is the customer, never the supplier.»), para no romper el prefijo cacheable del system. Versión step-two-v5.
- Prompt paso 1: se sustituye la frase del anticipo por: un anticipo o depósito ya facturado y deducido es una entrada más de lines, con importe y precio unitario negativos, cantidad 1 y su porcentaje de impuesto. Versión step-one-v6.
- Test: Vitest, scoped: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/ src/@app/business-partner-portal/shared/extraction-step-two/

4. Pasos (TDD: test rojo antes de cada cambio)
a. Spec del builder del paso 2: con legalEntityTin el texto de usuario incluye la frase del cliente; sin él no; versión step-two-v5. Implementar.
b. Spec del servicio de contexto: legalEntityTin del maestro de la sociedad del documento; null sin legalEntityId o sin sociedad; null en la rama vacía. Implementar.
c. Spec del builder del paso 1: el prompt ordena leer el anticipo deducido como línea negativa con impuesto y ya no dice leave it out of lines; versión step-one-v6. Implementar.
d. Reglas 030 y 031 en supplier-document.md, 029 a derogated, @rule en JSDoc, br:index y docs/business-rules.
e. Medición real (AC #4): reprocesar la factura 105/26 de Euroforum con el PDF real y anotar CIF, líneas y avisos.
f. Revisiones: /processes:check, /business-rules:check, manual con catalyst-user-manual; judgment-day un juez con veredicto doble + /code-review medium.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (PR #733):
- AC #1: business-partner-portal-anthropic-build-step-two-request.function.ts (frase del cliente en el texto de usuario) y business-partner-portal-extraction-step-two-context.service.ts (CIF del maestro de la sociedad del documento); regla nueva BR-BPP-SUPPLIER-DOCUMENT-031.
- AC #2: business-partner-portal-anthropic-build-step-one-request.function.ts (anticipo = línea negativa con su impuesto); regla nueva BR-BPP-SUPPLIER-DOCUMENT-030 deroga BR-BPP-SUPPLIER-DOCUMENT-029 (enunciado de 029 sin cambios).
- AC #3: step-one-v6 y step-two-v5.
- AC #4: PDF real subido de nuevo en el worktree (documento 86a6379a, factura faec0a16): CIF A78914223, 5 líneas que suman 15.715 = base (anticipo −16.625 al 10 %), IVA 1.610, total 17.325, aviso solo WITHOUT_SUPPLIER, lecturas step-one-v6 y step-two-v5. El reproceso de la factura 6d64f6b1 no sirve para medir: no repite el paso 1 (BR-BPP-PURCHASE-INVOICE-HEADER-056).
- AC #5: procesos sin cambios (/processes:check: validate y manual:compile en verde, ningún paso de proceso cambia); reglas actualizadas BR-BPP-SUPPLIER-DOCUMENT-029 (derogada), BR-BPP-SUPPLIER-DOCUMENT-030 y BR-BPP-SUPPLIER-DOCUMENT-031 (nuevas).
- AC #6: manual actualizado: purchase-invoice-header (es y en), la frase de las líneas negativas incluye el anticipo deducido.
- DoD: tests acotados 25 ficheros / 530 tests en verde; Prettier en los 13 ficheros del backend y hr:lint-barrels sin violaciones; PR #733 a main.

Experimento T-351 — hallazgos graves verificados por ronda de judgment-day:
- Ronda 1 (un juez): 0 graves. 1 WARNING refutado como real (la regla 030 dice subtotal tras el anticipo y el prompt no lo nombra; la medición real dio el subtotal correcto) y 1 SUGGESTION verificada (el test del caso 2 de la regla 031 no guardaba CIF en la cabecera), corregida en 037ddda87.
- Ronda 2 (un juez, acotada): 0 hallazgos. JUDGMENT: APPROVED.
- /code-review medium: 8 hallazgos de calidad, sin incidente detrás; ninguno produce código (regla de oro 3).

## Registro de ejecución

- **Modo:** supervisada — mode:supervised en la tarea; la medición real con el PDF necesitó decisiones del propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #733
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-16T14:06:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
