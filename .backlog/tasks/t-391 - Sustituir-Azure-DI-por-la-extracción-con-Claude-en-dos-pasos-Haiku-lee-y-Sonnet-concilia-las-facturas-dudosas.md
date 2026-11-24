---
id: T-391
title: >-
  Sustituir Azure DI por la extracción con Claude en dos pasos: Haiku lee y
  Sonnet concilia las facturas dudosas
status: Done
assignee: []
created_date: '2026-11-12T00:21:00Z'
updated_date: '2026-11-12T12:20:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
references:
  - T-351
documentation:
  - >-
    .backlog/docs/doc-15 -
    PRD-—-Extracción-de-facturas-con-Claude-Haiku-lee-y-Sonnet-concilia-portal-de-proveedores.md
priority: high
type: feature
ordinal: 263001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: Azure Document Intelligence lee mal las facturas de proveedor: no detecta los descuentos, su plan gratuito analiza solo 2 páginas y su confianza por campo no separa las lecturas buenas de las malas.
Evidencia: doc-15, medición sobre 27 facturas reales de IAG7: Azure 141/234 campos correctos y 0/5 descuentos; Haiku 222/234; el paso 2 con Sonnet sube las 7 facturas dudosas de 51/63 a 60/63.
Hecho cuando: el portal lee las facturas con Claude en dos pasos, sin Azure ni confianza por campo, y una factura dudosa llega a revisión con las correcciones propuestas y su historial.

Experimento T-351: sigue doc-14. Experimento: vía directa con plan (orden explícita de no usar SDD).
Va supervisada: toca `backend/package.json` y `pnpm-lock.yaml`.

Test command: pnpm --filter aurora-back test business-partner-portal

Files to touch:
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/@config/business-partner-portal/
- backend/src/database/migrations/drizzle/
- backend/test/acceptance/business-partner-portal/
- backend/package.json
- pnpm-lock.yaml
- blueprint/business-partner-portal/
- blueprint/packages/business-partner-portal.yaml
- blueprint/business-rules-index.json
- frontend/src/app/domains/admin/apps/business-partner-portal/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/business-partner-portal/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 No queda código, SDK, variable de entorno ni respaldo por texto de Azure, y el arranque falla sin ANTHROPIC_API_KEY (CONTEXT.md «Extraction Step 2»)
- [x] #2 Sin valor en la clave del modelo del paso 1, el job falla con CONFIG_INVALID y sin reintentos (BR-BPP-SUPPLIER-DOCUMENT-026)
- [x] #3 Un documento es NOT_INVOICE solo si el modelo responde isInvoice = false, y es DOUBTFUL solo cuando salta la comprobación de duda (BR-BPP-SUPPLIER-DOCUMENT-027)
- [x] #4 No se guarda ninguna confianza y ocrConfidenceScore no existe (BR-BPP-PURCHASE-INVOICE-HEADER-068, BR-BPP-SUPPLIER-DOCUMENT-028)
- [x] #5 Un descuento o comisión global es una línea negativa con su impuesto, y la cabecera no tiene discountAmount (BR-BPP-SUPPLIER-DOCUMENT-029, BR-BPP-PURCHASE-INVOICE-HEADER-074)
- [x] #6 Cada lectura de un modelo guarda su modelo y su versión de prompt en extractedData.readings (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [x] #7 Una factura dudosa sin resolver hace una sola llamada del paso 2, que también lee los campos del perfil; la duda se concilia una vez por factura; la factura termina siempre en IN_REVIEW con DOUBTFUL_DOCUMENT y la tabla de negocio nunca la resuelve (BR-BPP-PURCHASE-INVOICE-HEADER-070)
- [x] #8 Un valor del paso 2 con una operación falsa no se aplica y añade OPERATION_INVALID; toda acción queda en el historial (BR-BPP-PURCHASE-INVOICE-HEADER-071)
- [x] #9 Al terminar la extracción, una factura dudosa va a EXTENDING tenga o no proveedor (BR-BPP-PURCHASE-INVOICE-HEADER-072)
- [x] #10 La revisión muestra cada motivo de duda y cada acción con su evidencia (BR-BPP-PURCHASE-INVOICE-HEADER-073)
- [x] #11 Aceptar la revisión guarda isDoubtResolved, y ninguna vuelta posterior al flujo devuelve la duda (BR-BPP-PURCHASE-INVOICE-HEADER-075)
- [x] #12 Las descripciones de subtotal y totalAmount en purchase-invoice-header.module.yaml dicen lo que el código calcula (CONTEXT.md «Invoice Calculations»)
- [x] #13 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Diseño y evidencia: doc-15. Ids de regla abreviados: SUPPLIER-DOCUMENT-nnn = BR-BPP-SUPPLIER-DOCUMENT-nnn; HEADER-nnn = BR-BPP-PURCHASE-INVOICE-HEADER-nnn. Rutas de backend relativas a `backend/src/`; `bpp` = `business-partner-portal`.

1. Catálogos consultados (2026-11-12).
- Reglas de negocio (`blueprint/business-rules-index.json`, BC business-partner-portal). Siguientes ids libres: SUPPLIER-DOCUMENT-026 y HEADER-068. Toda regla activa en conflicto está en las derogaciones del punto 2: no queda ninguna contradicción.
- Reglas del harness (`blueprint/harness-rules-index.json`, `byPath` de `backend/src/@app/**`): HR-ACL-001, HR-PERSISTENCE-001, HR-CODEGEN-001, HR-BRIDGES-004 y HR-FLOWS-001 (blocking), HR-BARRELS-002 y -005. Ningún VIOLATE. `@config/**`, `blueprint/**` y `package.json` no tienen reglas.
- La máquina de estados no tiene aristas `IN_REVIEW`→`IN_REVIEW` ni `ERROR`→`IN_REVIEW`, y no se añade ninguna: una factura dudosa sin resolver pasa siempre por `EXTENDING`.

2. Declaraciones.
- Procesos: `business-partner-portal.review-supplier-invoice` — actualizar `rules` (HEADER-067 pasa a HEADER-075; añadir HEADER-073).
- Reglas de negocio:
  - deroga: SUPPLIER-DOCUMENT-007 (nombra `ocrConfidenceScore`), -014 (umbrales), -025 (clasificación por confianza, CIF tomado del texto de Azure); HEADER-020 (solo por la frase del descuento de cabecera), -023 y -030 (confianza en `extractedData` y `extraFields`), -061 (disparador por confianza; la dudosa podía salir a `EXTRACTED`), -062 (la dudosa sin proveedor saltaba el paso 2), -064 (`DOUBTFUL_FIELD` con confianza), -067 (aceptar debe guardar `isDoubtResolved`).
  - extiende: HEADER-017, por HEADER-069.
  - mantiene: SUPPLIER-DOCUMENT-005, -009, -016, -017, -022; HEADER-011, -018, -040, -042, -048, -052, -056, -059; EXTRACTION-FIELD-001.
  - Nuevas (se escriben en este PR con `catalyst-business-rules-guard`, sin `promote`):
    - SUPPLIER-DOCUMENT-026 (sustituye a -014): el job no lee umbrales; el adaptador del paso 1 lee el modelo de `businessPartnerPortal.extractionStepOne.model` en cada llamada y, sin valor o si no es texto, el job falla con `CONFIG_INVALID` sin reintentos; los campos adicionales siguen saliendo de las definiciones activas.
    - SUPPLIER-DOCUMENT-027 (sustituye a -025): el modelo del paso 1 clasifica: `isInvoice = false` da `NOT_INVOICE`; es `DOUBTFUL` si `needsReview`, si falta número, fecha o total, o si |base + cuota − total| > 0,01 (base = suma de `taxableAmount` del desglose leído, o el subtotal leído si ninguna fila trae base; cuota = la de cabecera leída); si no, `INVOICE`. Sin confianza ni CIF tomado del texto; se conservan la conciliación de líneas y `LINKED` con `linkedAt` en una transacción.
    - SUPPLIER-DOCUMENT-028 (sustituye a -007): igual que -007 sin `ocrConfidenceScore`.
    - SUPPLIER-DOCUMENT-029: un descuento o comisión global impreso se lee como una línea propia con importe negativo, su descripción tal como se imprime y su impuesto; una línea negativa no es por sí sola un descuento ni recibe trato especial.
    - HEADER-068 (sustituye a -023 y -030): `extractedData` guarda lo leído sin ninguna confianza; `extraFields` es `{ name, value }`; el paso 2 actualiza el valor que sustituye.
    - HEADER-069 (extiende -017): `extractedData.doubt` guarda los motivos de duda del paso 1 y, tras el paso 2, `review` con sus acciones, `reconciled` y `humanReviewReason`. `extractedData.readings` añade una entrada por cada lectura de un modelo (paso, modelo, versión del prompt y, en el paso 2, los campos que sustituyó). Solo lo escribe el pipeline.
    - HEADER-070 (sustituye a -061): el paso 2 hace falta si el perfil efectivo tiene campos o si la factura es dudosa sin `isDoubtResolved`. La revisión de la duda se pide solo si `extractedData.doubt.review` es nulo, y se repite solo por la repetición de `EXTENDING_FAILED`. El modelo se llama solo si hay algo que leer. Una factura dudosa sin `isDoubtResolved` termina siempre en `IN_REVIEW` con `DOUBTFUL_DOCUMENT` y nunca la resuelve la tabla de negocio, también tras una entrada manual genérica a `EXTRACTED`.
    - HEADER-071: contrato de la revisión de la duda: acciones `confirm | correct | discard | reclassify` con `evidence` (fragmentos literales) y `operation`. El código solo comprueba que `operator(operands) = result` (±0,005) en las acciones que declaran operación; si falla, el valor no se aplica y queda el motivo `OPERATION_INVALID`. Las evidencias no se verifican en código: las ve la persona junto al documento. El paso 2 nunca crea ni borra filas. Toda acción queda en `extractedData.doubt.review` y en la traza.
    - HEADER-072 (sustituye a -062): al terminar la extracción, un fallo de oyente o del guardado de valores lleva a `IN_REVIEW` con `EXTRACTION_FAILED` (más `DOUBTFUL_DOCUMENT` si era dudosa); si no, la factura se identifica y una dudosa va siempre a `EXTENDING`, sin incidencias de proveedor.
    - HEADER-073 (sustituye a -064): la previsualización devuelve un aviso `DOUBT_REASON` por cada motivo de `extractedData.doubt` y las acciones del paso 2 con sus evidencias; es informativo.
    - HEADER-074 (sustituye a -020): mismo enunciado y casos que -020, sin la frase del descuento de cabecera.
    - HEADER-075 (sustituye a -067): igual que -067, y además escribe `isDoubtResolved = true` en la transacción de la aceptación; con la marca, ninguna vuelta al flujo pide la revisión de la duda ni pone `DOUBTFUL_DOCUMENT`.
- Reglas del harness: COMPLY HR-ACL-001 (las respuestas del modelo se estrechan con guardas, sin casts); COMPLY HR-PERSISTENCE-001 (las escrituras pasan por los servicios de actualización generados); COMPLY HR-CODEGEN-001 (se regenera desde el YAML y se concilian los `.origin`); COMPLY HR-BRIDGES-004 y HR-FLOWS-001 (no se tocan puertos entre BC ni flujos).
- Permisos: no cambian. `acceptReview` conserva el suyo; el campo nuevo es `readOnly`.

3. Diseño.
- D1 — Dónde vive la duda. `extractedData.doubt = { reasons, review }`. Motivos: `MODEL_NEEDS_REVIEW{reviewReason}`, `KEY_FIELD_MISSING{field}`, `TOTALS_MISMATCH{taxBase,taxAmount,total}`, `OPERATION_INVALID{field,operands,operator,result}`, `NOT_RECONCILED{humanReviewReason}`. La clasificación `DOUBTFUL` del documento sigue siendo la marca guardada; la factura es dudosa si su documento es `DOUBTFUL` e `isDoubtResolved` es falso. La previsualización lee la instantánea, nunca la traza. La traza `EXTRACTION_STEP_TWO_FIELDS_READ` lleva además `review`: es el historial.
- D2 — Unir el paso 2 en una llamada.
  - A (elegida): ampliar el puerto que existe. La petición gana `doubtReview: { stepOneReading, reasons } | null` y la respuesta `review: { fields, actions[], reconciled, humanReviewReason } | null`. Los campos de perfil siguen su camino actual. Los valores de la revisión que pasan la comprobación entran por la misma conciliación, así que «sustituir solo si sigue igual a lo extraído» y la protección de una corrección humana se mantienen. Un job, una cola, un modo batch y un escritor. Solo se aplican valores sobre filas que existen; un descarte o una reclasificación que necesita una fila nueva queda solo como acción.
  - B: expresar todos los campos como acciones. Descartada: reescribe la conciliación ya probada, y los campos de opciones y los personalizados no encajan en la forma de acción.
  - C: un job aparte para la revisión de la duda. Descartada: el propietario fijó una sola llamada.
- D3 — Paso 1. El adaptador es dueño de su esquema JSON, de su prompt y de `PROMPT_VERSION`; el mapper de la respuesta es una función pura con guardas. `assess-extraction-doubt` (núcleo) calcula la duda (SUPPLIER-DOCUMENT-027). Una factura con comisión cuyo resumen de impuestos impreso ignora la comisión dispara la comprobación y va al paso 2: es lo esperado. `ocrData` guarda la respuesta del modelo (escritura única, SUPPLIER-DOCUMENT-005). La comisión global es una línea negativa con su impuesto; la derivación actual y la conversión de líneas con IVA incluido ya la cubren. La cabecera no lleva descuento. Un descuento por línea queda en el importe neto de la línea (`positionTotal`); `discountPercent` y `discountAmount` de la posición siguen a 0.
- D4 — Comprobación del paso 2. Solo la aritmética: `add` (los operandos suman el resultado), `subtract` (el primero menos el resto), `none` (no se comprueba); tolerancia ±0,005. Las citas se muestran al revisor; no hay lectura del texto del PDF ni dependencia nueva.
- D5 — Rutas, una sola conciliación y aceptación. La decisión sale de datos guardados: campos de perfil, más una revisión de duda pendiente si la factura es dudosa y `extractedData.doubt.review` es nulo. La dudosa sin resolver va siempre a `EXTENDING`; el worker llama al modelo solo si hay campos de perfil o una revisión pendiente (el camino «nada que leer» ya existe) y después la mueve a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`. Aceptar la revisión escribe `isDoubtResolved = true` en el mismo movimiento, por `MoveChanges`, igual que `isDuplicateForced`. La transición manual genérica a `EXTRACTED` no pone la marca.
- D6 — Modelo y versión del prompt por lectura. Cada resultado del puerto lleva `reading { model: message.model, promptVersion }`; el pipeline añade una entrada a `extractedData.readings` por llamada: `{ step, model, promptVersion, replacedFields }`. Va en la instantánea y no en la traza porque el paso 1 no tiene fila de traza, y porque la comparación futura es entre `extractedData` y los valores aceptados. En modo batch la versión viaja en el `custom_id` (`step-two@<versión>`).
- D7 — Configuración. Clave nueva: el modelo del paso 1 (semilla `claude-haiku-5-5`). Se quitan las tres claves de umbral; las filas que existan quedan como dato sin uso. La clave del modelo del paso 2 sigue en `claude-sonnet-5-5`. `effort`: el paso 1 y la llamada con revisión de duda usan `high`, que es el valor medido (doc-15); la llamada solo de perfil conserva `low`. `ANTHROPIC_API_KEY` sigue obligatoria en el arranque.
- D8 — Decisión provisional. «Una factura dudosa va siempre a revisión humana, aunque el paso 2 cuadre» se reabre con este dato: la parte de facturas dudosas aceptadas con `review.reconciled = true` cuyas cifras conciliadas el revisor no cambió. CONTEXT.md y las reglas describen solo el comportamiento actual.
- Tests: Vitest unitario para las funciones puras, para los workers con puertos simulados y para los adaptadores con el SDK simulado (modelo: `anthropic-extraction-step-two.service.spec.ts`), más el e2e de la revisión. Sin llamadas reales al modelo en CI. Runner: `pnpm --filter aurora-back test business-partner-portal`; además `pnpm --filter aurora-back test:e2e test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts`, `pnpm --filter aurora-front test`, `pnpm br:generate && pnpm br:validate` y `pnpm test:packager`.

4. Pasos TDD (cada uno: el test que falla y después la implementación).
1. Spec de `assess-extraction-doubt`: `needsReview`; cada campo clave ausente; 0,011 de diferencia da duda y 0,01 no; sin base en el desglose usa el subtotal; las cifras de Europcar (resumen sin la comisión) dan duda. Implementar con los tipos `DOUBT_REASON`.
2. Tipos del puerto OCR (spec de tipos): sin `confidence` ni `tables`; `classification { isInvoice, needsReview, reviewReason }`; `reading`.
3. Spec de `map-step-one-answer`: JSON inválido, forma errónea, nulos, una línea negativa se conserva como línea.
4. Spec de `build-step-one-request`: bloques PDF e imagen; tipo no admitido rechazado; campos adicionales y CIF de la sociedad; el prompt pide la comisión como línea negativa; esquema, `effort`, `PROMPT_VERSION`.
5. Spec de `anthropic-invoice-ocr.service`: la clave del modelo se lee en cada llamada; sin valor da `…InvalidRequestError`; `refusal` y `max_tokens` no tienen remedio; `reading` sale de `message.model` y de la constante.
6. Specs de providers y de aislamiento: OCR de Anthropic enlazado y Azure ausente. Después: recablear `providers.ts`, borrar `azure/`, quitar la dependencia del SDK y las variables de entorno del manifiesto.
7. Spec del worker de extracción: sin lectura de umbrales; clasificación del modelo más la comprobación; sin `ocrConfidenceScore`; `CONFIG_INVALID`. Implementar SUPPLIER-DOCUMENT-026, -027 y -028.
8. Spec del mapper: sin `discountAmount` de cabecera; sin confianza; `extraFields { name, value }`; `doubt.reasons`; `readings[0]` es el paso 1; sin CIF tomado del texto; una comisión negativa con su impuesto pasa la conversión de IVA incluido (290 − 29 = 261). Implementar SUPPLIER-DOCUMENT-029 y HEADER-068 y -069.
9. YAML: quitar `discountAmount` (cabecera) y `ocrConfidenceScore`; corregir las descripciones de `subtotal`, `totalAmount` y `extractedData`; añadir `isDoubtResolved` (boolean, no nulo, por defecto false, `readOnly`); regenerar; conciliar los `.origin`; una migración con `pnpm --filter aurora-back db:generate`; pasar los specs generados y el de la semilla fija del diccionario.
10. Spec de `decide-extraction-step-two` y de su servicio: sin disparador por confianza; dudosa con `review` nulo pide la revisión; con `review` no la pide; `isDoubtResolved` significa no dudosa; una dudosa sin resolver siempre «hace falta». Implementar HEADER-070.
11. Spec de `check-extraction-step-two-operations`: suma y resta pasan; un resultado falso da `OPERATION_INVALID` y no se aplica; `none` no se comprueba. Implementar HEADER-071.
12. Spec de la petición y del mapper del paso 2: `doubtReview` en el prompt; esquema de `review` con fragmentos literales y `operation`; guardas del mapper; `PROMPT_VERSION`; el `custom_id` del batch lleva la versión; `reading` en llamada directa y en la recogida del batch.
13. Spec del worker y del escritor del paso 2: la dudosa sin resolver termina siempre en `IN_REVIEW` con `DOUBTFUL_DOCUMENT`; con la duda ya conciliada y sin campos de perfil no se llama al modelo; los valores comprobados se aplican por la conciliación, también en filas de desglose que existen; se escriben `doubt.review` y la entrada de `readings` con `replacedFields`; la traza lleva `review`; la no dudosa va a `EXTRACTED`.
14. Spec de rutas y de fin de extracción: la dudosa va a `EXTENDING` aunque no haya proveedor concluido y sin incidencias de proveedor; el camino `EXTRACTION_FAILED` no cambia. Implementar HEADER-072.
15. Spec del handler de aceptar revisión y del state-mover: `isDoubtResolved = true` en el mismo movimiento; Reprocesar desde `ERROR` con la marca no vuelve a revisión. Implementar HEADER-075.
16. Spec de la derivación de la revisión: un `DOUBT_REASON` por motivo; acciones con evidencia; sin `DOUBTFUL_FIELD`; totales sin cambios (HEADER-018). Implementar HEADER-073.
17. Spec de las reglas fiscales: los casos de HEADER-074 (los mismos de -020). Quitar el comentario del descuento y actualizar el `@rule`.
18. Specs del formulario y de las columnas del frontend: panel de motivos y acciones; sin `discountAmount` de cabecera; sin `ocrConfidenceScore`; i18n.
19. Catálogo de reglas, CONTEXT.md, manual (`blueprint/business-partner-portal/manual/{es,en}/`), `processes.yaml` y citas `@rule`. `pnpm br:generate && pnpm br:validate`; `node scripts/packager/publish.mjs` y `pnpm test:packager`.

Ficheros principales.
- Composición: `@config/bpp/business-partner-portal.providers.ts`; `blueprint/packages/business-partner-portal.yaml` (quitar `AZURE_DOCUMENT_INTELLIGENCE_*`); `@api/bpp/shared/types/business-partner-portal.types.ts` (claves); `@app/bpp/business-partner-portal.seed.ts`.
- Paso 1: `@app/bpp/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts`; `@app/bpp/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts`; `@app/bpp/shared/purchase-invoice-extraction/` (mapper, create-from-extraction, extraction-completion, extraction-routing).
- Paso 2: `@app/bpp/shared/extraction-step-two/` (decide, decision, doubt-reader, context, tipos, reconcile, writer, worker, index); `@app/bpp/anthropic/` (servicio del paso 2, build-step-two-request, map-step-two-answer, tipos).
- Revisión y proceso: `@app/bpp/purchase-invoice-header/shared/functions/` (derive-purchase-invoice-review, build-…-derive-input); `…/application/accept-review/`; `…/shared/services/…-state-mover.service.ts`; `@app/bpp/shared/purchase-invoice-tax-validation/…-tax-rules.function.ts`.
- YAML: `blueprint/bpp/purchase-invoice-header.module.yaml`, `supplier-document.module.yaml`, `purchase-invoice-trace.module.yaml` (solo la descripción del evento).
- Frontend: formulario y columnas de `purchase-invoice-header`; columnas, formulario y graphql de `supplier-document`; `frontend/src/app/aurora.types.ts`; `frontend/public/i18n/business-partner-portal/{en,es}.json`.
- Borrar: `@app/bpp/azure/` entero; `@app/bpp/business-partner-portal-azure-sdk-isolation.spec.ts`; `…-find-doubt-causing-fields.function.ts` y `…-is-doubt-unresolved.function.ts` con sus specs.
- Ficheros nuevos, todos dentro de módulos que existen y con su spec: `anthropic/infrastructure/business-partner-portal-anthropic-invoice-ocr.service.ts`; `anthropic/shared/functions/…-build-step-one-request.function.ts` y `…-map-step-one-answer.function.ts`; `anthropic/shared/types/…-step-one-answer.types.ts`; `shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.ts`; `shared/extraction-step-two/business-partner-portal-extraction-doubt.types.ts`; `shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.ts`.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Registro de ejecución

- **Modo:** supervisada — brazo A del experimento A/B (vía directa con plan, doc-14); la migración borra columnas y exige una copia de la base de datos
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #695

## Sesión

- Inicio: 2026-11-12 01:28:33 CET
- Fin: 2026-11-12 08:31:57 CET (PR #695 abierta en borrador)

## Evidencia de los criterios

- #1: carpeta azure/ y SDK eliminados; variables AZURE_DOCUMENT_INTELLIGENCE_* fuera de blueprint/packages/business-partner-portal.yaml; CONTEXT.md «Extraction Step 2».
- #2: business-partner-portal-anthropic-invoice-ocr.service.ts + spec; SUPPLIER-DOCUMENT-026.
- #3: map-step-one-answer + assess-extraction-doubt + specs; SUPPLIER-DOCUMENT-027.
- #4: migración 20261112005218_extraction-with-claude-drop-confidence; HEADER-068, SUPPLIER-DOCUMENT-028.
- #5: discount_amount borrado; línea negativa con impuesto en el prompt step-one-v4 y en el mapeo; SUPPLIER-DOCUMENT-029, HEADER-074.
- #6: extractedData.readings en los pasos 1 y 2 (step-one-v4, step-two-v3); HEADER-069.
- #7: shared/extraction-step-two (decide, reconcile, worker, failure-issues.service); HEADER-070.
- #8: check-extraction-step-two-operations + specs; HEADER-071.
- #9: decide-extraction-step-two + spec; HEADER-072.
- #10: avisos DOUBT_REASON y DOUBT_ACTION en derive-purchase-invoice-review y panel del formulario de cabecera; HEADER-073.
- #11: accept-review escribe isDoubtResolved; guarda en processing.service; HEADER-075.
- #12: descripciones de subtotal y totalAmount en purchase-invoice-header.module.yaml; CONTEXT.md «Invoice Calculations».
- #13: /processes:check → actualizados business-partner-portal.review-supplier-invoice. /business-rules:check --branch → actualizados: derogadas SUPPLIER-DOCUMENT-007, -014, -025 y HEADER-020, -023, -030, -061, -062, -064, -067; extendida HEADER-017; nuevas SUPPLIER-DOCUMENT-026..029 y HEADER-068..075.
- DoD #1: pnpm --filter aurora-back test business-partner-portal → 181 ficheros, 2495/2495; e2e sobre la copia _t391 con REDIS_DB=2 → 273/274 (el fallo de purchase-invoice-trace ya está en main desde 1d1a03bf6); frontend bpp 418/418.
- DoD #2: Prettier pasa en el diff salvo backend/src/@api/graphql.ts (generado, ya sin formato en main); lint de barrels sin violaciones en los ficheros tocados.

## Rondas de judgment-day

- Ronda 1 (jueces A y B), hallazgos graves verificados: (1) CRÍTICO, se aplicaban valores de línea con una operación falsa y la respuesta del perfil para el mismo campo; (2) en modo batch no se volvía a pedir una revisión ausente; (3) bucle con un GIF dudoso; (4) un paso manual IN_REVIEW→EXTRACTED saltaba la duda; (5) process() del worker mezclaba dos responsabilidades; (7) custom_id con @ (no verificable, se cambió el formato por decisión del dueño); (8) las filas de IRPF y recargo de equivalencia duplicaban la base. Todos arreglados.
- Ronda 2: los 8 puntos resueltos, 0 hallazgos graves. Aprobado.
- /code-review high entre las rondas 2 y 3, hallazgos verificados: columnas tipadas del paso 1 sin validar; un paso 2 fallido no dejaba DOUBTFUL_DOCUMENT y accept-review devolvía 409 (también en el productor); valor de revisión de cabecera perdido cuando el perfil respondía null; duplicación; código muerto. Todos arreglados.
- Ronda 3: los 5 puntos resueltos, 0 hallazgos. Aprobado.
- /security-review: LOW-1, una revisión del paso 2 no pedida se aplicaba; arreglado en 4862e58fa.

## Preguntas al dueño

1. ¿Arreglo los seis hallazgos graves verificados de la ronda 1? → Sí, los seis.
2. ¿Qué hago con el custom_id del batch, que lleva @ y no se pudo verificar contra la documentación? → Formato seguro: versiones de prompt sin @.
3. ¿Arreglo en T-391 la base duplicada por las filas de IRPF y recargo? → Arreglarlo en T-391.

## Arreglos tras la comparación A/B (2026-11-12)

La comparación ciega de #695 y #696 dejó tres huecos verificados en esta rama. Los tres están corregidos en #695 (commits `eb94a0085`, `cc413a3be` y sus espejos).

- **Comprobación aritmética:** un valor numérico de la revisión del paso 2 solo se aplica si la última acción que nombra su campo se cumple y su resultado es ese valor. Un importe sin operación se rechaza. `OPERATION_INVALID` lleva su causa (`OPERATION_FALSE`, `VALUE_NOT_RESULT`, `NO_OPERATION`).
- **Reprocesar:** el paso 2 guarda en `extractedData.stepTwo.requested` las peticiones de perfil que hizo cada ejecución correcta y solo pide al modelo una petición que no esté ahí. La lista `stepTwoDiscrepancies` se fusiona con la anterior (regla nueva BR-BPP-PURCHASE-INVOICE-HEADER-076).
- **Pantalla de revisión:** cada acción del paso 2 muestra su operación.

### Rondas de judgment-day de este arreglo

- **Ronda 1 (un juez ciego + `/code-review medium`, diff completo).** 17 hallazgos: 6 verificados y corregidos (un `none` rechazado no mostraba su resultado; un test del lote que no podía fallar; `asked ?? []` como red silenciosa; `process` con dos responsabilidades; un comentario falso sobre la clave de petición; la regla 070 desfasada). 3 refutados y el resto teóricos.
- **Ronda 2 (un juez, solo la corrección).** Los 6 resueltos. Un hallazgo nuevo: la regla 073 citaba el nombre antiguo de una función. Corregido.
- **Revisión de seguridad automática del commit.** Un hallazgo verificado: un campo repetido en la revisión se comprobaba por su último valor y se aplicaba por el primero. Corregido en `cc413a3be` (regla 071, caso 6g).
- **Ronda 3 (un juez, solo ese arreglo).** Resuelto, sin otro camino para una cifra sin respaldo. JUDGMENT: APPROVED. El juez informó `skill_resolution: fallback-footer`.

### Consecuencias de diseño documentadas, sin corregir

- Una línea que una persona añade después del paso 2 no recibe del modelo los campos de línea ya pedidos (regla 070, caso 29).
- Si el contexto de un campo cambia mientras un lote espera, la respuesta se aplica y queda registrada la petición antigua (regla 070, caso 30).

Tests: backend del portal 2404/2404; frontend del portal 429/429; packager 511/511; generador 5164.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-12T12:20:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
