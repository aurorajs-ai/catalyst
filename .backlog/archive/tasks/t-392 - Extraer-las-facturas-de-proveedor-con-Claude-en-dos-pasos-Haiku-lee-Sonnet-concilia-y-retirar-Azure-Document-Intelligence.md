---
id: T-392
title: >-
  Extraer las facturas de proveedor con Claude en dos pasos (Haiku lee, Sonnet
  concilia) y retirar Azure Document Intelligence
status: Blocked
assignee: []
created_date: '2026-11-12T01:02:00Z'
updated_date: '2026-11-13T08:50:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
documentation:
  - >-
    .backlog/docs/doc-15 -
    PRD-—-Extracción-de-facturas-con-Claude-Haiku-lee-y-Sonnet-concilia-portal-de-proveedores.md
priority: high
type: feature
ordinal: 264001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Experimento A/B: brazo SDD.

Problema: Azure Document Intelligence lee mal las facturas de proveedor de ACME: no detecta descuentos, el plan F0 lee solo 2 páginas y su confianza por campo no separa lecturas buenas de malas.
Evidencia: doc-15 (27 facturas reales): Azure 141/234 campos correctos, Claude Haiku 5.5 222/234; descuentos 0/5 frente a 5/5.
Hecho cuando: Haiku lee cada factura, el código marca las dudosas, Sonnet las concilia en una sola llamada con los campos del perfil, toda dudosa termina en revisión humana con los valores corregidos, y Azure ya no existe en el código ni en las dependencias.

Cambio OpenSpec: openspec/changes/replace-azure-di-with-claude-invoice-extraction
Supervisada: quita una dependencia de backend/package.json.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/@config/business-partner-portal/
- backend/src/database/migrations/drizzle/
- backend/test/acceptance/business-partner-portal/
- backend/test/load/business-partner-portal/
- backend/package.json
- pnpm-lock.yaml
- blueprint/business-partner-portal/
- blueprint/packages/business-partner-portal.yaml
- frontend/src/app/domains/admin/apps/business-partner-portal/
- frontend/public/i18n/business-partner-portal/
- openspec/changes/replace-azure-di-with-claude-invoice-extraction/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El paso 1 lee cada factura con Claude Haiku 5.5 y devuelve la estructura del portal y la clasificación { isInvoice, needsReview, reviewReason }, sin confianza por campo
- [x] #2 El código marca dudosa una factura si el modelo pide revisión, si falta número, fecha o total, o si |base + cuota − total| > 0,01
- [x] #3 El paso 2 llama una sola vez a Claude Sonnet 5.5 con los campos del perfil; para una dudosa concilia las cifras, cada acción lleva evidencia literal, operación y explicación, y queda en el historial
- [x] #4 El código comprueba la aritmética de cada operación declarada por el paso 2
- [x] #5 Toda factura dudosa termina en revisión humana con los valores corregidos ya rellenados, los motivos de la duda y las acciones del paso 2
- [x] #6 Aceptar revisión guarda que una persona resolvió la duda; después ninguna vuelta al flujo pide la conciliación ni devuelve la factura a revisión por duda
- [x] #7 Reprocesar repite los controles y el motor de reglas y solo llama al modelo si hay algo nuevo que leer; la conciliación se repite solo si falló (EXTENDING_FAILED)
- [x] #8 Cada lectura guarda el modelo y la versión del prompt
- [x] #9 Azure desaparece: submódulo, SDK de backend/package.json, variables de entorno y el respaldo del CIF desde el texto
- [x] #10 Se eliminan ocrConfidenceScore, los tres umbrales de confianza y el discountAmount de la cabecera, con su migración probada sobre una copia _sdd de la base de datos
- [x] #11 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
## Evidencia de los criterios de aceptación

- #1: `anthropic/infrastructure/business-partner-portal-anthropic-invoice-ocr.service.ts` (modelo `claude-haiku-5-5` por la clave `businessPartnerPortal.documentExtraction.model`) y `map-step-one-answer.function.ts`; tests `...-invoice-ocr.service.spec.ts`, `...-map-step-one-answer.function.spec.ts`. El tipo del puerto no tiene confianza.
- #2: `shared/purchase-invoice-extraction/business-partner-portal-check-extraction-doubt.function.ts` (céntimos enteros, tolerancia 1 céntimo); test `...-check-extraction-doubt.function.spec.ts` y tabla en `...-supplier-document-extraction.worker.spec.ts`.
- #3: `shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.ts` y `...-extraction-step-two.worker.ts`; una llamada con perfil y conciliación; traza `EXTRACTION_STEP_TWO_RECONCILED` en `...-writer.service.ts`.
- #4: `...-evaluate-reconciliation-actions.function.ts` (add, subtract, none en céntimos; acción inválida no se aplica); test `...-evaluate-reconciliation-actions.function.spec.ts`.
- #5: el worker mueve toda duda abierta a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`; panel `frontend/.../ui/purchase-invoice-doubt-panel.component.ts` con motivos y acciones. Los totales conciliados se ven en el panel; al guardar, los totales se derivan de las líneas (ver PR).
- #6: `accept-review` guarda `doubtAcceptedAt`; `...-extraction-step-two-decision.service.ts` no vuelve a pedir la conciliación; e2e `purchase-invoice-doubtful-extraction.e2e-spec.ts`.
- #7: `...-purchase-invoice-extraction-routing.service.ts` y `reprocess` handler; el worker no llama al modelo sin nada que leer; la conciliación se repite solo tras `EXTENDING_FAILED`.
- #8: `ocrData = { reader: { model, promptVersion }, reading }` (paso 1) y `reader` en la traza del paso 2.
- #9: `azure/**` borrado; `@azure-rest/ai-document-intelligence` fuera de `backend/package.json`; variables fuera de `blueprint/packages/business-partner-portal.yaml`; respaldo del CIF eliminado.
- #10: migraciones `20261112065723_purchase-invoice-doubt-accepted` y `20261112065726_delete-extraction-threshold-key-values`, aplicadas y comprobadas sobre `aurora_catalyst_dev_sdd` con `REDIS_DB=3`.
- #11: procesos con /processes:check — sin cambios (`review-supplier-invoice` mantiene sus pasos; su lista de reglas cambia en `/business-rules:promote`, tarea 12.1). Reglas con /business-rules:check — actualizados: deroga SD-014, SD-025, HEADER-023, -030, -061, -062, -064, -067; extiende HEADER-018, -052; 9 reglas nuevas declaradas en la propuesta, pendientes de promote.

Tests: backend 658 ficheros, 7970 correctos; frontend del portal 439 correctos; e2e del portal sobre `_sdd` 276/277 (el fallo de `purchase-invoice-trace` ya existe en `main`).

## Sesión

- **Inicio:** 2026-11-12 01:53:28 CET
- **Fin:** 2026-11-12 09:37:16 CET

## Rondas de judgment-day

- **Ronda 1 (dos jueces ciegos, diff completo).** Hallazgos graves verificados: (1) WARNING real — en modo batch el contexto se reconstruye tras `collect` y un campo añadido al perfil mientras el batch espera queda en `stepTwo.readFields` sin haberse pedido nunca (`worker.ts:115-124`, `:238-240`); (2) WARNING real — `process()` mezcla «obtener la respuesta del paso 2» con planificar y escribir la ejecución. Dos WARNING teóricos pasan a INFO. Corrección: commits `e426b3660` y `aafb5535c`.
- **Ronda 2 (un juez, solo la corrección).** Registro de la ronda 1 resuelto. Hallazgos graves verificados: (1) WARNING real — el test «uses the stored reconciliation flag» no podía fallar; (2) WARNING real — ningún test cubría la restricción de `reconciledFields`. Un WARNING teórico refutado (una duda no se cierra con la factura en `EXTENDING`). Corrección: commit `a7eb57886`, con mutación comprobada.
- **Ronda 3 (un juez, solo los tests).** Registro resuelto, sin hallazgos. JUDGMENT: APPROVED.

## Preguntas que te hice

1. Tras /opsx:propose: «¿Empiezo `/opsx:apply` en modo Automático?» — respuesta: `/opsx:apply`.
2. Tras la ronda 1 de judgment-day: «¿Aplico estas dos correcciones?» — respuesta: «si».

## Registro de ejecución

- **Modo:** supervisada — quita una dependencia de backend/package.json y su migración borra columnas
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 4 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #696
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-13T08:50:00Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-392/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---
<!-- COMMENTS:END -->
