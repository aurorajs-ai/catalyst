---
id: T-271
title: >-
  Leer las facturas de proveedor con un modelo de Claude, con modo por lotes
  opcional
status: In Progress
assignee: []
created_date: '2026-10-14 22:09'
updated_date: '2026-10-15 08:33'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
references:
  - >-
    .backlog/tasks/t-145 -
    Crear-el-puerto-de-OCR-de-facturas-con-el-adaptador-de-Azure-Document-Intelligence.md
priority: medium
type: feature
ordinal: 140001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el portal solo puede leer facturas con Azure Document Intelligence. Queremos un adaptador del puerto de OCR que use directamente un modelo de Claude (Haiku o Sonnet), con la Batches API opcional para pagar la mitad.
Evidencia: el puerto BusinessPartnerPortalInvoiceOcrService solo tiene analyze() síncrono, y su único adaptador es el de Azure (@config/business-partner-portal/business-partner-portal.providers.ts:11-12). Un lote tarda hasta 24 h y el worker de extracción tiene concurrencia 1: esperar dentro del job bloquea la cola.
Hecho cuando: el puerto pasa a submit/collect, el adaptador de Anthropic lee facturas en modo directo y por lotes, y el worker se aplaza sin ocupar la cola mientras el lote termina.

Diseño acordado en sesión: el modelo y el modo por lotes son claves del adaptador de Anthropic (otro proveedor = otro adaptador); collect es una consulta, sin callback; el worker sigue siendo el único que escribe estado y resultado; DelayedError no registra fallo en BullMQ 5.79.0 (worker.js:647-657).
Artefactos nuevos permitidos: backend/src/@app/business-partner-portal/anthropic/ (adaptador con la misma forma que azure/).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/invoice-ocr/
- backend/src/@app/business-partner-portal/anthropic/
- backend/src/@app/business-partner-portal/azure/infrastructure/business-partner-portal-azure-invoice-ocr.service.ts
- backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts
- backend/src/@config/business-partner-portal/business-partner-portal.providers.ts
- backend/src/@api/business-partner-portal/shared/types/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El puerto expone submit(input) y collect(ref), y los dos devuelven completado (con BusinessPartnerPortalInvoiceOcrResult) o pendiente (con una referencia); el adaptador de Azure completa en submit
- [ ] #2 El adaptador de Anthropic lee una factura en PDF o imagen con salida estructurada y devuelve BusinessPartnerPortalInvoiceOcrResult, con rawResponse igual a la respuesta de la API o al resultado del lote
- [ ] #3 El modelo y el modo por lotes son claves de key-value propias del adaptador de Anthropic, y un cambio de valor se aplica al siguiente job sin reiniciar
- [ ] #4 En modo por lotes, el worker guarda la referencia en job.data y se aplaza con moveToDelayed y DelayedError sin registrar un fallo; las pasadas siguientes llaman a collect sin volver a poner PROCESSING ni leer el fichero
- [ ] #5 Si un operador cambia el estado del documento durante la espera, el worker descarta el resultado del lote
- [ ] #6 Un lote que termina con error o caducado tiene un tratamiento definido en el diseño y cubierto por un test
- [ ] #7 Los umbrales de duda y de descarte se miden con facturas reales leídas por el modelo, y el resultado queda registrado en las notas de la tarea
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
2026-10-15 — Diseño acordado con el propietario para la extracción en dos pasos (afecta a T-270 y T-167; T-270 no está en esta copia del tablero, trasladar cuando llegue):
- Paso 1 (obligatorio, siempre síncrono): extracción estándar completa (Azure DI, Haiku o Sonnet; lo decide la medición 6.1). Lee también el CIF; la identificación del proveedor sigue siendo la búsqueda del CIF en el maestro (F7). Sin modo lote.
- Paso 2 (opcional, después de la identificación y siempre antes del motor de reglas): modelo con contexto del proveedor; admite modo lote. Un cliente sin paso 2 conecta un adaptador que no hace nada en el punto de composición. Corre solo si el perfil efectivo del proveedor tiene al menos un campo (obligatorio o no).
- Conciliación: en los campos que lee, el valor del paso 2 sustituye al del paso 1; el valor del paso 1 queda en la trazabilidad y el campo se marca como discrepante.
- Discrepancias (opción A): el portal publica en el motor de reglas un campo calculado por cada campo que el paso 2 puede leer (p. ej. DISCREPANCY_CF_LOCATOR), generado desde el diccionario como hoy los campos personalizados de cabecera. Un campo es sensible cuando alguien escribe una regla para él. Hueco medido: hoy el motor solo registra campos personalizados de cabecera, no de línea; el localizador es de línea.
- Diccionario gestionable en el portal: campos fijos y dinámicos de cabecera y línea, con un texto de contexto; un campo dinámico nuevo aparece con el texto vacío.
- Perfil de extracción: plantilla global, plantilla por sociedad y perfil por proveedor. Herencia al leer (no se copia): manda el nivel más concreto campo a campo (añadir campo, marcar obligatorio) y el contexto se suma (diccionario + plantillas + proveedor).
- Valores admitidos por campo y perfil: se construye la funcionalidad completa aunque hoy no se use (decisión del propietario, uso estimado 80 %).
- Con esto el localizador y el código de agencia de IAG7 pasan a ser datos de perfil, no código de @app/iag7 (revierte la decisión del 2026-09-18).
<!-- SECTION:NOTES:END -->
