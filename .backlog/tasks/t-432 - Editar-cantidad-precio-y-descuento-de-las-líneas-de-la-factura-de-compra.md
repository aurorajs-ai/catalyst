---
id: T-432
title: Editar cantidad, precio y descuento de las líneas de la factura de compra
status: Done
assignee: []
created_date: '2026-11-21T18:16:00Z'
updated_date: '2026-11-22T00:25:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-21
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/754
  - T-430
priority: medium
type: feature
ordinal: 304001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al editar una factura de compra, de cada línea solo se puede cambiar el importe (positionTotal). La cantidad, el precio y el descuento no se editan ni se guardan, así que la línea queda incoherente: en la factura 2026/000029 (Holiday Inn Athens) el importe pasó a 110,56 y debajo sigue «1 × 110,00».
Evidencia: el guardado solo escribe positionNumber, description y positionTotal en una línea existente (business-partner-portal-build-purchase-invoice-review-write-plan.function.ts); la derivación solo lee positionTotal (business-partner-portal-derive-purchase-invoice-review.function.ts). Ninguna regla activa gobierna la edición manual de cantidad, precio o descuento.
Hecho cuando: la persona edita cantidad, precio, % o importe de descuento de cada línea; el servidor calcula el importe (cantidad × precio − descuento) y guarda la línea coherente; la rejilla muestra u oculta esas columnas según la factura, con un control de opciones.

Experimento T-351: sigue doc-14. Experimento: vía directa con plan (Complex sin SDD).

Decisiones del propietario (2026-11-21):
- El importe de la línea se calcula y no se escribe a mano (como la otra aplicación).
- Entre % e importe de descuento manda el último que escribe la persona; el servidor deriva el otro.
- Las columnas las decide la factura (cantidad/precio si alguna línea tiene cantidad distinta de 1 o descuento; descuento si alguna tiene descuento), con un interruptor de opciones que no se guarda; no se ocultan mientras haya descuento.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- backend/src/@api/graphql.ts
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/
- backend/src/@app/business-partner-portal/purchase-invoice-header/application/preview/
- backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/business-partner-portal/es.json
- frontend/public/i18n/business-partner-portal/en.json
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
- blueprint/business-partner-portal/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Al editar una línea se envían cantidad, precio y uno de los dos campos de descuento; el cliente nunca envía el importe (regla nueva BR-BPP-PURCHASE-INVOICE-HEADER-084)
- [x] #2 El servidor calcula subtotal = cantidad × precio, el campo de descuento que falta y positionTotal = subtotal − importe de descuento, redondeados a céntimos (BR-BPP-PURCHASE-INVOICE-HEADER-084)
- [x] #3 Si la persona escribe el %, el importe del descuento se deriva; si escribe el importe, se deriva el % (BR-BPP-PURCHASE-INVOICE-HEADER-084)
- [x] #4 El guardado escribe cantidad, precio, subtotal, % e importe de descuento y positionTotal de cada línea editada, coherentes entre sí
- [x] #5 En edición, con las columnas de cantidad y precio visibles, el importe de la línea se muestra y no se escribe, y cantidad, precio, % e importe de descuento se editan; con ellas ocultas, el importe se escribe y se envía como precio unitario con cantidad 1 y sin descuento (BR-BPP-PURCHASE-INVOICE-HEADER-084)
- [x] #6 Las columnas de cantidad/precio y de descuento se muestran según la factura y un control de opciones las muestra u oculta; no se pueden ocultar mientras alguna línea tenga descuento, y las de cantidad/precio tampoco mientras alguna línea tenga una cantidad distinta de 1 (BR-BPP-PURCHASE-INVOICE-HEADER-084)
- [x] #7 Una línea nueva empieza con cantidad 1, precio 0 y sin descuento
- [x] #8 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #9 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
1. Consulta de catálogos
- Reglas de negocio (purchase-invoice-header.md): -018 (el cliente envía el importe de cada línea; el servidor deriva) queda superada en ese punto; -074, -011, -057, -078, -079, -083 y SUPPLIER-DOCUMENT-039 (subtotal − discountAmount = positionTotal) son compatibles. Sin contradicción bloqueante. Último id: 083; nuevo: 084 (comprobar main antes de la PR).
- Reglas del harness por byPath: HR-PERSISTENCE-001 (delta con Obj.diffAtomic), HR-FLOWS-001, HR-ACL-001, HR-BARRELS-002, HR-CODEGEN-001: COMPLY. Ningún VIOLATE.

2. Declaraciones
- Procesos: business-partner-portal.review-supplier-invoice — se añade BR-BPP-PURCHASE-INVOICE-HEADER-084 a su lista de reglas.
- Reglas de negocio: Nuevas: 084 (extiende -018: el cliente envía cantidad, precio y uno de los dos campos de descuento; el servidor calcula subtotal, el descuento que falta y positionTotal, redondeados a céntimos; una línea sin cambios conserva sus importes guardados). Mantiene: -074, -011, -057, -079, SUPPLIER-DOCUMENT-039.
- Reglas del harness: COMPLY (ver 1).

3. Diseño
- Último descuento escrito: (A, elegido) el cliente envía solo el campo que la persona escribió por última vez y el servidor deriva el otro; es lo que pide el criterio #1 y no añade un marcador. (B) enviar los dos más un campo «origen»: más superficie y un estado incoherente posible.
- Línea guardada que nadie toca: (A, elegido) si cantidad, precio y descuento enviados coinciden con los guardados, la línea conserva subtotal, % e importe de descuento y positionTotal guardados. Motivo: las líneas con impuesto convertido (SUPPLIER-DOCUMENT-039) no cumplen subtotal = cantidad × precio al céntimo; recalcularlas movería totales que la persona no tocó. (B) recalcular siempre: cambia en silencio importes leídos del documento.
- Una función pura nueva en shared/functions calcula los importes de una línea; derive la usa en vista previa y guardado (un solo cálculo, paridad -018).
- La vista previa devuelve por línea positionTotal, subtotal, discountPercent y discountAmount; la rejilla muestra el importe calculado.
- Front: cantidad, precio, % e importe de descuento editables; importe solo lectura. Visibilidad de columnas: señal local (no se guarda) inicializada desde la factura; interruptor de opciones en la cabecera de la rejilla; no se ocultan mientras alguna línea tenga descuento. Línea nueva: cantidad 1, precio 0, sin descuento.
- Tests: Vitest, funciones puras en backend (pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/); specs de derive.ts y de la rejilla en frontend (ng test --include).

4. Pasos (test que falla antes de cada implementación)
1) Función de importes de línea: specs de cantidad × precio, % → importe, importe → %, redondeo a céntimos; implementar.
2) build-derive-input y derive: specs con la línea nueva; derive devuelve importes por línea y totales desde el positionTotal calculado; línea sin cambios conserva lo guardado.
3) Contexto (loadStoredRows) y write-plan: specs de delta con las seis columnas; crear línea con los importes calculados.
4) API: .graphql (inputs y PreviewPosition), DTO REST, handlers; regenerar graphql.ts y aurora.types.ts; specs de resolvers/controladores.
5) Front data-access: modelo, payloads (sin positionTotal, un solo campo de descuento), mergePreviewIntoView, addPosition; specs.
6) Rejilla: celdas editables, importe solo lectura, interruptor de columnas; i18n es/en; specs.
7) Regla 084 en purchase-invoice-header.md + índice; @rule 084 en las funciones; proceso review-supplier-invoice; manual es/en; espejo del packager.
8) Puertas: judgment-day dos jueces con conformidad, /code-review, comprobación de requisitos de dominio (doc-14).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-21 — Prueba en FacturaDirecta (factura de compra provisional PRUEBA-T432, creada y borrada en SYSCOVER GROUP SL):
- El importe de la línea es de solo lectura; se editan cantidad, precio, impuestos y Dto (%). No hay columna de importe de descuento.
- Engranaje de la rejilla: «Precios con impuestos incluidos», «Columna de producto», «Columnas de cantidad y precio», «Columna de descuento». Cantidad y precio no se pueden ocultar si alguna línea tiene cantidad mayor que uno.
- FacturaDirecta no convierte el precio: guarda el precio escrito y una marca de impuestos incluidos. 3 × 10,00 con IVA 21 %: base 24,79 y cuota 5,21 calculadas sobre el total de la factura. Al quitar la marca, el mismo 10,00 pasa a neto (base 30,00, total 36,30). Por eso en FacturaDirecta una línea siempre cumple cantidad × precio, y el caso de las líneas convertidas del portal (SUPPLIER-DOCUMENT-039) no existe allí.
- Una línea vacía se descarta al guardar.

2026-11-21 — Decisión del propietario: una línea guardada cuya cantidad, precio y descuento enviados coinciden con los guardados conserva subtotal, % e importe de descuento y positionTotal guardados (no se recalcula). Una línea editada o nueva se calcula en el servidor. Motivo: las líneas convertidas (SUPPLIER-DOCUMENT-039) no cumplen cantidad × precio al céntimo; recalcularlas cambiaría totales que nadie tocó. Descartado copiar el modelo de FacturaDirecta (precio impreso + marca de impuestos incluidos): el ERP recibe el neto de cada línea, así que el redondeo se movería a datos que el ERP sí ve, y exige cambio de esquema y derogar SUPPLIER-DOCUMENT-033/039. Va en la regla 084.

2026-11-21 — Decisión del propietario (judgment-day ronda 1): en modo edición las columnas de cantidad y precio se muestran siempre; la regla «según la factura» y el control de opciones para cantidad/precio aplican solo en modo lectura. Motivo: con todas las líneas en cantidad 1 y sin descuento, el importe de solo lectura y las columnas ocultas impedían corregir una línea o poner precio a una línea nueva sin abrir las opciones. La columna de descuento sigue la regla de la factura en los dos modos.

2026-11-21 — Segunda prueba en FacturaDirecta (formulario nuevo, descartado sin guardar): con «Columnas de cantidad y precio» desmarcada, el importe de la línea SÍ se escribe; al mostrar las columnas aparece cantidad 1 y precio = importe escrito. Con un Dto 10 % escrito después, FacturaDirecta deja la línea incoherente (1 × 123,45, 10 %, importe 123,45). La decisión anterior «columnas de cantidad y precio siempre visibles en edición» queda en revisión con el propietario.

## Evidencia de los criterios de aceptación

- #1 El cliente envía `quantity`, `unitPrice` y solo el descuento escrito; nunca `positionTotal`: `frontend/.../purchase-invoice-review.derive.ts:342` (`lineAmountInputs` omite la clave no escrita); contrato GraphQL/REST sin `positionTotal` en la línea de guardado. BR-BPP-PURCHASE-INVOICE-HEADER-084.
- #2 `subtotal = round(quantity × unitPrice)`, descuento que falta derivado y `positionTotal = subtotal − discountAmount`, a céntimos: `backend/.../business-partner-portal-compute-purchase-invoice-line-amounts.function.ts:98-109`.
- #3 % → importe y importe → %: misma función, líneas 99-101 (`sentAmount ?? …`, `sentPercent ?? …`); fuente del último descuento escrito en `discountSource` del modelo.
- #4 El guardado escribe cantidad, precio, subtotal, % e importe de descuento y `positionTotal`: `business-partner-portal-build-purchase-invoice-review-write-plan.function.ts:107-114`; e2e `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts`.
- #5 Columnas visibles: importe de solo lectura y entradas `line-quantity`, `line-discount-percent`, `line-discount-amount` (`purchase-invoice-lines-grid.component.ts:375-483`); ocultas: el importe se escribe y `writeTypedAmount` (línea 948) lo envía como precio con cantidad 1 y descuento 0.
- #6 Columnas según la factura (`detectLineColumns`), conmutador de opciones no persistido, bloqueo por descuento y por cantidad ≠ 1: `purchase-invoice-lines-grid.component.ts:805-850` (`hasNonUnitQuantity`, `showQuantityPrice`); test «keeps the quantity and unit price columns visible while a quantity is not 1, even after the person hid them».
- #7 Línea nueva con cantidad 1, precio 0 y 0 %: `purchase-invoice-review.derive.ts:822-833` (`addPosition`).
- #8 `/processes:check`: `processes:validate` y `manual:compile` en verde; actualizado `business-partner-portal.review-supplier-invoice` (cita BR-BPP-PURCHASE-INVOICE-HEADER-084). `/business-rules:check`: actualizadas BR-BPP-PURCHASE-INVOICE-HEADER-084 (nueva, extiende -018) y BR-BPP-SUPPLIER-DOCUMENT-041 (nueva, sustituye a -039: una línea no convertida sin precio unitario impreso guarda el bruto / cantidad en vez de 0); `br:validate` 0 errores, 0 avisos.
- #9 Manual actualizado: `blueprint/business-partner-portal/manual/{es,en}/purchase-invoice-header.md` (edición de cantidad, precio y descuento; columnas y bloqueos). La corrección de la extracción no cambia el manual.

## Revisión

- judgment-day (Complex, dos jueces): ronda 1 con 1 BLOCKER + 1 CRITICAL + 4 WARNING reales verificados y corregidos; ronda 2 (un juez) con 2 WARNING reales corregidos; ronda 3 APPROVED (1 WARNING teórico preexistente).
- `/code-review high`: 2 hallazgos reales con una causa (precio unitario 0 de la extracción) corregidos en el origen por decisión del dueño (BR-BPP-SUPPLIER-DOCUMENT-041); 2 teóricos y 2 detalles menores sin incidente, sin cambio. Juez de la corrección: 1 WARNING real (prueba que no discriminaba) corregido y confirmado por mutación.

## Registro de ejecución

- **Modo:** supervisada — Complex con decisiones de producto del dueño (modelo de FacturaDirecta, columnas y bloqueos)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 4 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #756

## Notas del experimento T-351 (doc-14)

- Hallazgos graves por ronda: ronda 1 (dos jueces) 1 BLOCKER + 1 CRITICAL + 4 WARNING reales; ronda 2 (un juez) 2 WARNING reales; ronda 3 APPROVED; `/code-review high` 2 reales con una causa en la extracción; juez de esa corrección 1 WARNING real (prueba que no discriminaba).
- Intervenciones del dueño: importe tecleado con columnas ocultas (opción B), bloqueo de cantidad/precio con cantidad ≠ 1 (como FacturaDirecta) y corrección del precio unitario 0 en el origen (BR-BPP-SUPPLIER-DOCUMENT-041).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-21T22:59:00Z

---

2026-11-21 — Cambio de alcance decidido por el propietario tras judgment-day ronda 1 y una segunda prueba en FacturaDirecta: criterio #5 reescrito. Con las columnas de cantidad y precio ocultas (solo posible si ninguna línea tiene descuento), el importe de la línea se escribe y se envía como precio unitario con cantidad 1 y sin descuento, como hace FacturaDirecta. Sustituye a la decisión anterior «siempre visibles en edición».

---

created: 2026-11-21T23:14:00Z

---

2026-11-22 — Cambio de alcance decidido por el propietario: criterio #6 amplía el bloqueo como FacturaDirecta. Las columnas de cantidad y precio no se pueden ocultar mientras alguna línea tenga una cantidad distinta de 1. Motivo: con B (importe escrito con las columnas ocultas, guardado como precio con cantidad 1), ocultar una línea de cantidad 2 y escribir su importe cambiaría la cantidad a 1 sin que la persona lo viera.

---

created: 2026-11-22T00:25:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
