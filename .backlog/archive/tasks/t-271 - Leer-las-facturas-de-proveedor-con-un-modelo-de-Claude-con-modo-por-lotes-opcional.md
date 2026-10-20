---
id: T-271
title: >-
  Leer las facturas de proveedor con un modelo de Claude en el primer paso de
  extracción
status: Blocked
assignee: []
created_date: '2026-10-14 22:09'
updated_date: '2026-10-20 16:34'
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
Problema: el portal solo puede leer facturas con Azure Document Intelligence. Queremos un adaptador del puerto de OCR que use directamente un modelo de Claude (Haiku o Sonnet), para medirlo contra Azure con facturas reales y elegir el proveedor del primer paso por instalación.
Evidencia: el único adaptador del puerto BusinessPartnerPortalInvoiceOcrService es el de Azure (@config/business-partner-portal/business-partner-portal.providers.ts:11-12).
Hecho cuando: el adaptador de Anthropic lee facturas en PDF o imagen con una llamada síncrona a la Messages API, el puerto recibe el mimetype del documento, y los umbrales quedan medidos con facturas reales.

Diseño acordado en sesión (2026-10-15): la extracción tiene dos pasos. Este puerto es el primero y siempre es síncrono, sin modo lote. El modo lote y el job aplazado solo tienen sentido en el segundo paso (otro cambio); su implementación queda en el commit 86f9803e1 de esta rama para reutilizarla. El modelo es una clave de key-value propia del adaptador de Anthropic (otro proveedor = otro adaptador).
Artefactos nuevos permitidos: backend/src/@app/business-partner-portal/anthropic/ (adaptador con la misma forma que azure/).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/invoice-ocr/
- backend/src/@app/business-partner-portal/anthropic/
- backend/src/@app/business-partner-portal/azure/infrastructure/business-partner-portal-azure-invoice-ocr.service.ts
- backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/@config/business-partner-portal/business-partner-portal.providers.ts
- backend/src/@api/business-partner-portal/shared/types/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El puerto sigue con una sola llamada síncrona analyze(input), y la entrada lleva el mimetype del fichero guardado del documento; el adaptador de Azure sigue funcionando igual
- [ ] #2 El adaptador de Anthropic lee una factura en PDF o imagen con una llamada a la Messages API y salida estructurada, y devuelve BusinessPartnerPortalInvoiceOcrResult con rawResponse igual al mensaje de la API
- [ ] #3 El modelo es una clave de key-value propia del adaptador de Anthropic, sembrada con claude-sonnet-5-5, y un cambio de valor se aplica al siguiente análisis sin reiniciar
- [ ] #4 Una clave del adaptador vacía o inválida falla la extracción sin reintentos, con el código CONFIG_MISSING o CONFIG_INVALID y el nombre de la clave
- [ ] #5 Una negativa del modelo, una respuesta truncada o una respuesta fuera del esquema fallan la extracción por el camino de reintentos existente
- [ ] #6 ANTHROPIC_API_KEY se lee del .env cifrado con SOPS y sin ella el backend no arranca mientras el adaptador esté conectado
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
- Con esto el localizador y el código de agencia de ACME pasan a ser datos de perfil, no código de @app/acme (revierte la decisión del 2026-09-18).

2026-10-15 — Decisión del propietario que sustituye a la nota anterior en un punto: el paso 1 es un OCR especializado (Azure DI), obligatorio; en el paso 1 no tiene cabida un modelo, porque la confianza de un modelo no está calibrada y el paso 2 necesita una puntuación fiable por campo. El paso 2 (modelo, opcional) se ejecuta si el perfil efectivo del proveedor tiene campos o si algún campo con dato tiene una puntuación poco fiable; contrasta esos campos. El resto del diseño de la nota anterior se mantiene (conciliación, discrepancias en el motor, diccionario, plantillas global/sociedad/proveedor con herencia al leer, valores admitidos).
Hueco medido: el resultado normalizado del puerto descarta la confianza por campo de Azure en cabecera, líneas e impuestos (solo la guardan la clasificación y los campos extra); Azure la trae en cada campo (azure/shared/types/business-partner-portal-azure-analyze-result.types.ts:22). El paso 2 necesita que el puerto la devuelva.
Consecuencia para esta tarea: su objetivo (Claude como OCR del paso 1) desaparece. No se hace merge. El código reutilizable para el paso 2 (constructor de la petición, esquema de respuesta, resolvedor de ANTHROPIC_API_KEY, modo lote, job aplazado con DelayedError) queda en el commit 86f9803e1 de la rama local task/T-271. Filas sembradas por esta rama en la BD de desarrollo: businessPartnerPortal.anthropicInvoiceOcr.model y .batchMode.

2026-10-20 — Cerrada sin merge por T-278 (doc-12): el paso 1 de la extracción es siempre Azure DI y el modelo de Claude vive en el paso 2, que construyó T-276. La rama task/T-271 (commit 86f9803e1) se conserva en origin solo para copiar ficheros concretos, nunca para fusionarla.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-15 11:27
---
Bloqueada por decisión del propietario (2026-10-15): el paso 1 de la extracción es siempre Azure DI, así que el objetivo de esta tarea (Claude como OCR del paso 1) desaparece. No se fusiona. Su cierre lo hace T-278 (#5). La rama task/T-271 (commit 86f9803e1) está en origin solo para copiar ficheros concretos en T-276, nunca para fusionarla. Las claves de key-value que sembró en la BD de desarrollo (businessPartnerPortal.anthropicInvoiceOcr.model y .batchMode) ya están borradas; si se arranca el backend desde su worktree, la semilla las vuelve a crear.
---
<!-- COMMENTS:END -->
