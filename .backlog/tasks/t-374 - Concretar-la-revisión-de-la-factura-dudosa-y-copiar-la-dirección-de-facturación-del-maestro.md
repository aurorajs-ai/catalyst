---
id: T-374
title: >-
  Concretar la revisión de la factura dudosa y copiar la dirección de
  facturación del maestro
status: Done
assignee: []
created_date: '2026-11-07T08:03:00Z'
updated_date: '2026-11-07T21:52:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: medium
type: enhancement
ordinal: 246001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una factura dudosa sin proveedor llega a revisión solo con DOUBTFUL_DOCUMENT; el revisor no sabe por dónde empezar. Además, la sección «Datos fiscales» repite datos cuando hay proveedor, y la dirección nunca se toma del maestro.
Evidencia: factura 2026/000226 (row_id 526) en IN_REVIEW con issues {DOUBTFUL_DOCUMENT}, CIF A78914223 sin maestro; fecha 0,672 y número 0,437 de confianza; el paso 2 no corrió (routing.service.ts:78).
Hecho cuando: la factura dudosa muestra la incidencia del proveedor y los campos que causan la duda, la asignación copia la dirección BILLING activa del maestro, y el bloque «Datos detectados en el documento» sustituye a «Datos fiscales».

Experimento: vía directa con plan (doc-14, T-351).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/public/i18n/business-partner-portal/
- packages/cli/src/templates/backend/packages/business-partner-portal/
- packages/cli/src/templates/frontend/packages/business-partner-portal/
- blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
- blueprint/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una factura dudosa con el proveedor sin concluir pasa a IN_REVIEW con DOUBTFUL_DOCUMENT y además la incidencia de su proveedor (WITHOUT_SUPPLIER, SEVERAL_SUPPLIERS o SUPPLIER_TIN_MISMATCH), documentado en una regla nueva que sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-060
- [x] #2 La revisión de una factura dudosa muestra qué campos causaron la duda y su confianza, documentado en una regla (nueva o existente)
- [x] #3 Al asignar un proveedor con una dirección BILLING activa (la principal si hay varias), la dirección entera se copia a la factura con el país como código ISO alfa-2 y queda en la traza SUPPLIER_DATA_COPIED; sin dirección BILLING activa se conserva la leída; documentado en una regla nueva que sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-039
- [x] #4 El bloque «Datos detectados en el documento» sustituye a «Datos fiscales de la factura», va encima de «Detalles de la factura de compra», lee de extractedData y solo aparece sin proveedor asignado
- [x] #5 El texto de información de «Detalles de la factura de compra» describe los valores actuales de la factura, en el frontend y en el espejo del generador
- [x] #6 Las descripciones del YAML de las columnas de dirección del proveedor, legalEntityTin y fiscalPositionId coinciden con el código
- [x] #7 El espejo de packages/cli/src/templates se regenera con node scripts/packager/publish.mjs, sin ediciones a mano
- [x] #8 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Vía doc-14 (experimento T-351): directa con plan, Complex, sin SDD.

## 1. Catálogos consultados

Reglas de negocio (`blueprint/business-partner-portal/business-rules/purchase-invoice-header.md`):
- BR-BPP-PURCHASE-INVOICE-HEADER-060: DEROGA. Su caso 2b dice «sin los issues de proveedor, que pone PROCESSING»; el cambio 1 lo invierte.
- BR-BPP-PURCHASE-INVOICE-HEADER-039: DEROGA. Termina en «La dirección nunca se copia»; el cambio 3 lo invierte.
- -043 (el veredicto es dueño de las incidencias de identificación), -052 (DOUBTFUL_DOCUMENT solo lo quita una persona), -040 (liberación del proveedor), -059, -061, -056, -041, -051, -017, -023: MANTIENE.
- -018 (la revisión deriva y avisa): EXTIENDE con el aviso de campo dudoso (cambio 2) → regla nueva.
- BR-BPP-SUPPLIER-DOCUMENT-024: MANTIENE; su línea de «Reglas relacionadas» que cita -039 («nunca toca los campos de dirección») se actualiza a la regla nueva.
- Sin contradicciones con otras reglas activas.

Reglas del harness (`byPath`): HR-CODEGEN-001 COMPLY; HR-BARRELS-005 COMPLY (mismos imports de hoja que ya justifica el ciclo documentado); HR-PERSISTENCE-001 COMPLY; HR-BRIDGES-004 / HR-ACL-001 / HR-BARRELS-002 COMPLY (no se crea ningún puerto: las relaciones `country` y `administrativeAreaLevel1/2` de partner-address ya están declaradas).

Procesos (`processes.yaml`): `review-supplier-invoice` es la pantalla afectada, pero no lista -039 ni -060 → acción None. `onboard-supplier` lista -040 → None.

## 2. Declaraciones

- Procesos afectados: None.
- Reglas de negocio: Nuevas -062 (sustituye a -060), -063 (sustituye a -039), -064 (aviso de campo dudoso en la revisión, extiende -018). Deroga -060 y -039. Mantiene el resto.
- Reglas del harness: COMPLY en todas (ver arriba).

## 3. Diseño

### Cambio 1 — incidencia del proveedor en la factura dudosa
- Opción A (elegida): extraer una función pura `businessPartnerPortalSupplierIssuesOf(supplier)` en `shared/purchase-invoice-identification/` con el mapeo de `identification-verdict.service.ts:85-91` (NOT_FOUND → WITHOUT_SUPPLIER, SEVERAL → SEVERAL_SUPPLIERS, tinMismatch → SUPPLIER_TIN_MISMATCH). El veredicto la usa; el enrutado añade su resultado junto a DOUBTFUL_DOCUMENT. Sin trazas, sin transacción, una sola fuente de la lógica.
- Opción B (descartada): llamar al servicio de veredicto desde el enrutado. Escribe trazas `SUPPLIER_TIN_MISMATCH` que PROCESSING repite, y arrastra CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY, que no se pide.
- Consecuencia aceptada: el listener de liberación del proveedor (`business-partner-released.listener.ts:20`) libera ahora también la factura dudosa sin proveedor (lleva WITHOUT_SUPPLIER o SUPPLIER_TIN_MISMATCH). El listener no cambia: quita solo esas dos, el paso 2 pide los campos de la duda (-061) y PROCESSING devuelve la factura a IN_REVIEW con DOUBTFUL_DOCUMENT para que la cierre una persona (-052). Queda escrito en -062.

### Cambio 2 — campos que causan la duda en la revisión
- Opción A (elegida): un aviso nuevo de la previsualización, `DOUBTFUL_FIELD`, con `detail {field, confidence}` y sin fila. El servicio de contexto de la revisión carga `doubtCausingFields` cuando el documento enlazado está clasificado DOUBTFUL; reutiliza `businessPartnerPortalFindDoubtCausingFields` y el umbral `documentExtraction.doubtThreshold` (extraer el lector privado de `extraction-step-two-decision.service.ts:85-110` a un servicio compartido que usan los dos). Con el umbral nulo, ningún aviso (la previsualización no falla).
- Opción B (descartada): un campo tipado nuevo en la previsualización. Más superficie sin ganancia.
- Predicado de «dudosa»: la clasificación del documento (`DOUBTFUL`), el mismo del paso 2, no la incidencia (el reprocesado la quita).
- Requiere: enum en el `.graphql`, regenerar `@api/graphql.ts` y `frontend/src/app/aurora.types.ts`, e i18n del aviso en es/en.

### Cambio 3 — dirección de facturación del maestro
- En `master-data-copy.service.ts`, `supplier()` lee las direcciones con `BusinessPartnerPortalGetPartnerAddressesService`: `businessPartnerId`, `type = BILLING`, `isActive = true`, relaciones `country`, `administrativeAreaLevel1`, `administrativeAreaLevel2`. Varias → la `isPrimary`.
- Con dirección: se escriben las seis columnas; un campo vacío del maestro deja vacío el de la factura (decisión del propietario). País = `country.iso3166Alpha2`; provincia = nombre del nivel 2 y, si es nulo, del nivel 1. Cada campo escrito va a `fields` de la traza `SUPPLIER_DATA_COPIED` con su valor anterior.
- Sin dirección BILLING activa: no se toca la dirección.
- Los cuatro llamadores (resolve ×2, edición, registro del motor de reglas) pasan los valores anteriores de las seis columnas.
- Riesgo verificado: en desarrollo, las 4088 direcciones del maestro tienen la provincia vacía, así que toda factura con proveedor asignado queda sin provincia. El propietario lo aceptó al elegir «copiar la dirección entera».

### Cambio 4 — bloque «Datos detectados en el documento»
- Sustituye a la sección «Datos fiscales de la factura» del formulario. Va encima de «Detalles de la factura de compra».
- Lee de `extractedData.header` (`supplierLegalName`, `supplierTin`, dirección con el país como código, `legalEntityTin`), no de las columnas.
- Solo aparece si `businessPartnerId` está vacío.
- Claves i18n nuevas: título «Datos detectados en el documento» y texto de ayuda «Valores leídos del documento.»; se borran `FiscalDataCopy` y `FiscalDataCopyDescription`.
- `ReviewHeaderDescription` («Detalles», que aparece siempre y es editable) = «Valores actuales de la factura: leídos del documento, completados por el modelo o corregidos a mano.» (confirmado por el propietario el 2026-11-07).

### Cambio 5 — YAML
- Descripciones de las columnas de dirección (cambio 3), `legalEntityTin` (solo se sustituye si el maestro tiene NIF) y `fiscalPositionId` (copia de la posición fiscal de compras del proveedor si la factura no tiene).

### Estrategia de test
- Backend, Vitest: `pnpm --filter aurora-back test <spec>` acotado al fichero.
- Frontend: `cd frontend && pnpm exec ng test --include <spec>`.
- e2e de la copia del maestro: `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts`.

## 4. Pasos (test que falla antes de cada implementación)

1. Función pura de incidencias del proveedor: spec nueva → implementar → el veredicto la usa (su spec sigue verde).
2. Enrutado: spec de la rama dudosa con NOT_FOUND / SEVERAL / TIN_MISMATCH → añadir las incidencias.
3. Lector compartido del umbral de duda y de los campos que la causan: spec → extraer desde el servicio de decisión del paso 2 (su spec sigue verde).
4. Contexto y derivación de la revisión: spec con documento DOUBTFUL, con umbral nulo y con documento no dudoso → aviso `DOUBTFUL_FIELD`. Enum `.graphql` y regeneración de tipos.
5. Copia del maestro: spec con dirección BILLING activa, con varias (gana la principal), sin ninguna y con campos vacíos → implementar; adaptar los cuatro llamadores y sus specs; e2e de la copia.
6. Frontend: spec del bloque nuevo (sin proveedor aparece y lee `extractedData`; con proveedor no aparece; va antes de «Detalles») y del aviso `DOUBTFUL_FIELD` → implementar; i18n es/en.
7. Reglas -062, -063, -064 con `business-rules-guard`; derogar -060 y -039; actualizar la cita en BR-BPP-SUPPLIER-DOCUMENT-024; citas `@rule` en el código; `pnpm br:generate` y `pnpm br:validate`.
8. YAML: descripciones.
9. Prettier por workspace (desde `backend/` y `frontend/`); `node scripts/packager/publish.mjs` al final y `pnpm test:packager`.
10. Puertas: `/code-review high` (toca `packages/`), judgment-day con dos jueces y adenda de conformidad, comprobación de requisitos de dominio en contexto nuevo.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-07 — Decisiones del propietario en la sesión de creación (no están en los criterios):
- La sobrescritura del nombre y del NIF del proveedor y de la sociedad al asignar NO cambia: esas columnas son las que se envían al ERP (send-payload.service.ts:150-153) y se archivan. La prueba de lo detectado es `extractedData`, que nunca se sobrescribe, más la traza SUPPLIER_DATA_COPIED.
- La dirección del proveedor no se envía hoy al ERP (send-payload solo manda supplier.externalId); el ERP resuelve más datos desde la relación con el maestro si los necesita.
- Dirección del maestro: se copia ENTERA (un campo vacío del maestro deja vacío el de la factura). El país se guarda y se muestra como código ISO alfa-2; la provincia es texto.
- El bloque «Datos detectados en el documento» muestra los códigos tal cual, lee de `extractedData.header` y solo aparece sin proveedor asignado.
- `WITHOUT_SUPPLIER` («no sé quién es») y `SUPPLIER_TIN_MISMATCH` («sé quién la subió, pero el CIF dice otra cosa») se mantienen separadas.
- Textos de ayuda confirmados: bloque nuevo «Valores leídos del documento.»; «Detalles» «Valores actuales de la factura: leídos del documento, completados por el modelo o corregidos a mano.»
- Plan confirmado por el propietario el 2026-11-07.

Investigación del plan (sub-agente, 2026-11-07): declaró `paths-injected` pero admitió haber leído entero solo harness-rules-guard; sus afirmaciones clave se comprobaron a mano (listener RELEASED_ISSUES l.20/86, semilla del umbral de duda a null l.836, espejo de business-rules). Tratar el resto de su mapa como no verificado al implementar.

2026-11-07 — Evidencia de los criterios (rama task/T-374):
- #1: routing.service.ts:80-93 añade DOUBTFUL_DOCUMENT + businessPartnerPortalSupplierIssuesOf; regla nueva BR-BPP-PURCHASE-INVOICE-HEADER-062 (active) sustituye a -060 (derogated), con la consecuencia del listener de liberación (caso 2f).
- #2: aviso DOUBTFUL_FIELD {field, confidence} en derive-purchase-invoice-review.function.ts:459 vía extraction-doubt-reader.service.ts; regla nueva -064 (extiende -018); frontend muestra un aviso informativo por campo.
- #3: master-data-copy.service.ts copia la BILLING activa (principal; si no hay principal, la primera por rowId — decisión del propietario 2026-11-07), país ISO alfa-2, provincia nivel 2 → nivel 1, cada campo en SUPPLIER_DATA_COPIED; sin BILLING activa no toca la dirección; regla nueva -063 sustituye a -039 (derogated). e2e purchase-invoice-review 28/28.
- #4: purchase-invoice-header-form.component.ts:202 bloque DetectedData encima de «Detalles», lee initial().extractedData.header y aparece mientras la factura GUARDADA no tiene proveedor (decisión del propietario en la revisión: initial(), no model()).
- #5: ReviewHeaderDescription en es/en.json y en el espejo del generador.
- #6: purchase-invoice-header.aurora.yaml (columnas de dirección, legalEntityTin, fiscalPositionId) + DTO/.graphql generados alineados.
- #7: espejo regenerado con node scripts/packager/publish.mjs tras el último commit y tras integrar main; git status vacío; test:packager 509/509.
- #8: procesos sin cambios (/processes:check, processes:validate OK); reglas actualizadas -062, -063, -064 (nuevas), -060, -039 (derogadas); citas en «Reglas relacionadas» de -024, -057, -059, -061; br:validate limpio.
Verificación: backend business-partner-portal 153 ficheros / 2234 tests; frontend purchase-invoice-header 302 tests.
Medición doc-14 — judgment-day: ronda 1 (dos jueces + /code-review high + comprobación de dominio): 8 hallazgos verificados, 1 grave (CRITICAL: -062 nació derogated) y 1 WARNING real de datos (lecturas de la copia fuera de la transacción en el motor de reglas, patrón T-164); 4 rechazados. Ronda 2 (un juez sobre la corrección): 9/9 resueltos, 1 WARNING real (test sin aserción de la transacción), corregido y probado con mutación.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; experimento doc-14 (vía directa con plan, Complex)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** 13h 30m (2026-11-07 08:19 → 2026-11-07 21:49; In Progress → Done, sin paso por Queued)
- **Fuente:** PR #659
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-07T21:49:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
