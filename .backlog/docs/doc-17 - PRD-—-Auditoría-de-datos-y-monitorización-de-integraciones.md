---
id: doc-17
title: PRD — Auditoría de datos y monitorización de integraciones
type: specification
created_date: '2026-11-27T18:52:14Z'
updated_date: '2026-11-27T18:52:24Z'
---
# Auditoría de datos y monitorización de integraciones — primera pieza de un integrador

## Contexto

Un proyecto de cliente que se migra a Aurora Catalyst exige dos registros de auditoría, consultables
desde la propia aplicación y con retención configurable:

1. **Cambios de datos**: quién cambió qué, cuándo, y el valor antes y después.
2. **Llamadas a sistemas externos**: qué se envió y qué se recibió, a qué sistema, por qué usuario,
   con qué resultado y con qué duración — "como un integrador".

### Por qué no se migra el BC `auditing` legacy

El BC `auditing` de `aurora-old` se descarta entero (se conserva solo el concepto). Defectos
verificados en su código:

- La purga de comunicaciones lanza el comando de purga de side-effects
  (`@api/auditing/shared/tasks/auditing-delete-http-communication.task.ts:1,27`):
  `AuditingHttpCommunication` crecía sin límite.
- La escritura de auditoría es *fire-and-forget*, sin `await`, sin `catch` y fuera de la transacción
  (`auditing-runner-aurora-implementation.service.ts:24`): un rollback deja la auditoría escrita, y
  un fallo la pierde en silencio.
- Guarda secretos en claro: filas completas con `password`, `client.secret`, `webhook.secret`, el
  `body` de la petición y las cabeceras `Authorization` de las llamadas salientes.
- El rollback no funciona: `modelPath` guarda el nombre de la clase y el rollback lo usa como ruta de
  un `import()`; las operaciones masivas guardan `{}`.
- Es mutable (CRUD completo expuesto), la retención de 1 mes está fija en código, `ip` es
  `STRING(19)` (no cabe una IPv6) y no hay índice por `auditableId`.
- El reproceso de llamadas estaba modelado (`isReprocessing`, `reprocessingHttpCommunicationId`) y
  descrito en su `CONTEXT.md`, pero nunca se implementó ni se echó en falta.

### Qué existe hoy en Catalyst

- **Captura de cambios de datos, ya migrada**: flag `hasAuditing` en el YAML, decorador `@Auditing()`
  en los transportes, y `DrizzleCatalystRepository` llama a `registerAudit` en todas las escrituras
  con el estado previo leído antes (`packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-catalyst.repository.ts`).
- **Nada la persiste**: `AuditingRunner` está enlazado a una implementación vacía
  (`backend/src/@aurora/shared.module.ts:34`). Hoy `hasAuditing: true` promete algo que no escribe.
- El BC `auditing` existe solo como blueprint (`blueprint/auditing/`), sin `@app` ni `@api`.
- No hay auditoría de comunicaciones, ni contexto asíncrono (AsyncLocalStorage), ni correlation-id.
- Clientes HTTP salientes: `HttpService` (axios) en 8 ficheros y `fetch` (undici) en 5.

## Visión

Construir la **primera pieza de un posible integrador**: la monitorización de mensajes. Las piezas
siguientes quedan descritas aquí para conservar la visión inicial, pero **no se construyen ni tienen
tareas**: las tareas se crean cuando una pieza se vaya a construir de verdad.

Referencia de mercado: MuleSoft. Se toman sus ideas, no se replica la plataforma.

## Principios

1. **El YAML declara; el framework no infiere.** Qué se audita, con qué nivel y qué campos se
   enmascaran lo declara el desarrollador.
2. **La visión no contamina la primera pieza.** Cada campo y cada estado de P3 se justifica solo con
   la monitorización. Un campo que solo sirve a una pieza futura (por ejemplo "reprocesado") espera a
   esa pieza.
3. **La auditoría es inmutable**: solo lectura por API, sin crear, editar ni borrar a mano. Solo la
   purga por retención borra.
4. **Nunca secretos en claro**: cabeceras sensibles y campos declarados se enmascaran antes de
   escribir.

## Puerta de decisión al retomar

Antes de construir cualquier pieza de P4 en adelante, la primera pregunta es:
**¿seguimos construyendo el integrador en Catalyst, o integramos una herramienta externa?**
La respuesta se basa en lo que el uso real de P3 haya demostrado, no en esta visión.

## Piezas

### Alcance inmediato (se construyen)

Cada una es un change Complex con su propio SDD (`/openspec-explore` → `/openspec-propose`).

#### P1 — Contexto de petición

- AsyncLocalStorage con actor, `impersonatedBy`, tenant y correlation-id.
- Disponible también en workers, schedulers y listeners, que hoy no tienen contexto
  (documentado en `add-biller-billing-run-pipeline/design.md`, D9).
- Prerrequisito de P2 y P3: el interceptor HTTP no tiene acceso a la petición entrante.
- Es un artefacto arquitectónico nuevo: pasa por la Architectural Artifact Gate en su propuesta.

#### P2 — Auditoría de cambios de datos

- Renombrar `AuditingRunner` a **`AuditingWriter`** (convención de puertos de escritura del repo:
  `TOOLS_FILE_STORAGE_WRITER`, `TOOLS_MAILBOX_SENDER`). El cambio de nombre es gratis: la firma
  cambia igualmente y los repositorios generados se regeneran en la misma pasada.
- Escritura **dentro de la transacción** del cambio (la firma pasa de `void` síncrono a una escritura
  que participa en la transacción).
- Tenant y actor real (`impersonatedBy`) en cada registro.
- Campos excluidos o enmascarados, declarados en el YAML. No se guarda el `body` de la petición.
- Índice `(modelName, auditableId, createdAt)` para el historial de un registro.
- Retención configurable (key-value del BC `tools`) y purga por lotes sin cargar filas en memoria.
- API de solo lectura. Sin rollback: está roto en el legacy y ningún incidente lo pide.

#### P3 — Monitorización de mensajes con sistemas externos

- Captura en la capa del cliente HTTP:
  - `HttpService`: interceptores de axios sobre la instancia compartida (ven `config.data` y
    `response.data` ya serializados).
  - `fetch`: `diagnostics_channel` de undici (`undici:request:*`), o migrar los 5 consumidores a
    `HttpService`. Se decide en su explore.
- Guarda petición y respuesta (cuerpos incluidos), con cabeceras sensibles enmascaradas y un límite de
  tamaño por cuerpo.
- **Ideas de MuleSoft adoptadas**:
  - Clave de negocio opcional por mensaje (Business Events, *transaction ID*), además del
    correlation-id: buscar "todo lo de la factura 2026/000123".
  - Captura opt-in con nivel declarado por integración: metadatos o payload completo.
- Escritura fuera del camino crítico: un fallo de auditoría nunca rompe la llamada real.
- Retención configurable y pantallas de solo lectura (lista, detalle, búsqueda por clave de negocio).

### Planificado (sin tareas; se valida al retomar)

| Pieza | Qué es | Idea de MuleSoft | Decisión prevista |
| --- | --- | --- | --- |
| P4 — Catálogo de sistemas externos | Cada sistema externo como fila de catálogo referenciada por id, con su credencial cifrada | System APIs (API-led connectivity) | Formalizar lo que ya hace la arquitectura hexagonal (un adaptador por sistema, como `sap-integration`), con el patrón de catálogo de `mailbox` y `file-storage` |
| P5 — Reproceso desde la pantalla | Volver a enviar un mensaje fallido | Redelivery policy | Reutilizar BullMQ; reprocesar = volver a encolar el mensaje |
| P6 — Política de reintentos | Reintentos con límite y paso a "fallidos" al agotarse | Until Successful + DLQ | Reutilizar `attempts`, `backoff` y el conjunto `failed` de BullMQ; el monitor de P3 muestra los fallidos. Sin motor propio |
| P7 — Transformación (mapping) | Convertir el formato de un sistema al de otro | DataWeave | Rechazar un lenguaje propio: mappers en TypeScript. Probablemente se descarta |
| P8 — Observabilidad | Trazas, métricas y logs correlacionados hacia una herramienta externa | — (OpenTelemetry) | Decisión de operación, independiente de la auditoría. Solo si alguien opera la aplicación en producción y necesita alertas |

Fuera de alcance: Exchange, API Manager y Runtime Manager (son plataforma, no integración).

## Decisiones tomadas

- El legacy se descarta; se conserva el concepto.
- Puerto de escritura: `AuditingWriter`.
- OpenTelemetry **no** es el mecanismo de captura. Excluye los cuerpos a propósito, usa muestreo y
  retención corta: es observabilidad, no auditoría. Queda como P8.
- Las llamadas externas se capturan en la capa del cliente HTTP, con cuerpos, enmascarado y límite de
  tamaño.
- Este PRD no tiene tareas ni milestone hasta que una pieza se vaya a construir.

## Preguntas abiertas (se resuelven en el explore de cada pieza)

- P2: forma de declarar en el YAML los campos excluidos o enmascarados, y su relación con el change en
  curso `add-encrypted-property-type`.
- P2: valores por defecto de la retención.
- P3: `fetch` por `diagnostics_channel` o migración a `HttpService`.
- P3: mecanismo de escritura asíncrona (cola BullMQ propia o escritura por lotes).
- P3: límite de tamaño por cuerpo y comportamiento al superarlo.

## Referencias

- Legacy: `aurora-old/aurora/backend/src/@app/auditing`, `@api/auditing`, `cliter/auditing`.
- Spec actual: `openspec/specs/drizzle-auditing/spec.md`.
- Regla que prohíbe un interceptor de auditoría de entrada: `openspec/specs/catalyst-nestjs-primitives/spec.md:187`
  (no afecta a P3, que intercepta clientes salientes).
- MuleSoft: [API-led connectivity](https://trailhead.salesforce.com/content/learn/modules/application-networks-and-api-led-connectivity-in-mulesoft/explore-api-led-connectivity),
  [Business events](https://docs.mulesoft.com/mule-runtime/4.11/business-events),
  [Redelivery policy](https://docs.mulesoft.com/mule-runtime/4.5/redelivery-policy),
  [Until Successful](https://docs.mulesoft.com/mule-runtime/4.4/migration-core-until-successful).
- Mercado (auditoría de datos): Dynamics 365/Dataverse (opt-in por tabla y columna), Salesforce Field
  History, SAP change documents, django-auditlog.
