---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/legal-entity
last_updated: 2026-10-28
keywords:
  - legal entity
  - sociedad
  - configuration complete
  - configuracion completa
  - SAP company code
  - codigo de sociedad SAP
  - mailbox credentials
  - credenciales del buzon
  - encrypted
  - cifrado
  - invoice ingestion
  - ingesta de facturas
  - mailbox provider
  - proveedor de correo
  - mailbox ingestion job
  - job de ingesta de buzones
  - credenciales rechazadas
  - rejected credentials
paths:
  - backend/src/@app/business-partner-portal/legal-entity/**
  - backend/src/@api/business-partner-portal/legal-entity/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/**
  - backend/src/@app/business-partner-portal/shared/mailbox-ingestion/**
  - blueprint/business-partner-portal/legal-entity.module.yaml
---

# Reglas de Legal Entity

> **Glosario**:
>
> - **Legal Entity (Sociedad)**: compania de la holding que recibe facturas de proveedor. Tabla de
>   configuracion: sin tenant, sin sincronizacion ERP mas alla del cruce por `externalId`.
> - **isConfigurationComplete**: indicador de solo lectura (`readOnly`) que marca si la sociedad
>   tiene todo lo que necesita el flujo automatico de ingesta de facturas.
> - **mailboxProvider**: proveedor de correo que aloja el buzon de la sociedad (`MICROSOFT_365` o
>   `IMAP`). Es el dato que el puerto de buzones usa para elegir el adaptador y, por tanto, el formato
>   de `mailboxCredentials`.
> - **mailboxCredentials**: secreto que la plataforma presenta al proveedor de correo para leer
>   `mailboxAddress`. Tipo `encrypted`: se guarda cifrado, nunca se devuelve en una lectura.

---

## BR-BPP-LEGAL-ENTITY-004 — La sociedad es elegible para la ingesta si está activa, tiene externalId y buzón vinculado con entrada configurada; el aviso de configuración incompleta salta en la transición del buzón a CONNECTION_ERROR

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | openspec/changes/archive/2026-10-28-add-tools-mailbox-catalog/proposal.md                  |
| Trigger en | business-partner-portal/legal-entity (job de ingesta de buzones)                           |
| Efecto en  | tools/mailbox — `inboundStatus`; aviso `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` a la sociedad |

### Enunciado

El planificador encola un job por tick para cada sociedad activa con `externalId` y `mailboxId`; el servicio de ingesta vuelve a comprobar esos tres datos y solo lee el buzón si la entrada del catálogo está configurada y no en `CONNECTION_ERROR`. Cuando la lectura informa credenciales rechazadas (o el secreto no se puede descifrar), la ingesta lo comunica al catálogo, que marca la entrada `CONNECTION_ERROR`, y solo la llamada que provocó esa transición envía el aviso `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` a la sociedad activa que usa el buzón. Un buzón sirve a lo sumo a una sociedad (índice único sobre `mailboxId`), porque la ingesta archiva todo el correo bajo la sociedad que lo lee.

### Diagrama de cascada

```
tick (BPP_MAILBOX_INGESTION_ENABLED = "true")
  │
  ▼ activa + externalId + mailboxId           ──no──▶ no se encola
encola job (id = sociedad + minuto; no si ya hay uno activo)
  │
  ▼ el servicio revalida los tres datos       ──no──▶ SKIPPED
resolveConnection(mailboxId)
  │
  ├─ NOT_CONFIGURED / CONNECTION_ERROR ───────────▶ SKIPPED (sin leer, sin aviso)
  ├─ READY ──▶ lee la bandeja ──credenciales rechazadas──┐
  └─ UNDECRYPTABLE ──────────────────────────────────────┤
                                                         ▼
                        reportCredentialsRejected(mailboxId)  [tools/mailbox]
                                                         │
                          true (esta llamada hizo la transición)  ──▶ aviso a cada sociedad ACTIVA con ese mailboxId
                          false (ya estaba en CONNECTION_ERROR)   ──▶ sin aviso
                                                         │
                                                         ▼
                                      resultado CONFIGURATION_INCOMPLETE
```

### Casos exhaustivos

| #  | Sociedad / buzón                                                                                           | Resultado                                                                                                              |
| -- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1  | `BPP_MAILBOX_INGESTION_ENABLED` distinto de `true`                                                         | El tick no hace nada: ni bloqueo, ni lectura, ni job                                                                   |
| 2  | Activa, con `externalId` y con `mailboxId`                                                                 | El planificador encola UN job; no lo encola si el job anterior de esa sociedad sigue esperando o en curso             |
| 3  | Inactiva, sin `externalId` o sin `mailboxId`                                                               | El planificador no la encola; si el registro cambió entre el tick y el job, el servicio responde `SKIPPED` sin resolver el buzón |
| 4  | Elegible; entrada sin proveedor o sin secreto (`NOT_CONFIGURED`)                                           | `SKIPPED`: no lee, no escribe, no avisa                                                                                |
| 5  | Elegible; entrada en `CONNECTION_ERROR`                                                                    | `SKIPPED`: el catálogo ya lo sabe; corregir el buzón reanuda a todas las sociedades que lo usan                        |
| 6  | Elegible; entrada `CONFIGURED` o `VERIFIED` (`READY`)                                                      | Lee la bandeja con la conexión que resolvió el puerto                                                                  |
| 7  | Credenciales rechazadas al listar o al leer un adjunto, o secreto no descifrable (`UNDECRYPTABLE`)         | La ingesta informa al catálogo; si hizo la transición a `CONNECTION_ERROR` (`true`), avisa a cada sociedad activa con ese `mailboxId`; resultado `CONFIGURATION_INCOMPLETE` |
| 8  | Mismo rechazo, pero el catálogo responde `false` (un job anterior ya marcó la entrada)                     | `CONFIGURATION_INCOMPLETE` sin aviso; no se consulta qué sociedades usan el buzón                                      |
| 9  | Fallo transitorio (`MAILBOX_UNREACHABLE`, `PROVIDER_UNAVAILABLE`, `FOLDER_NOT_FOUND`)                      | El job falla; no se informa al catálogo ni se avisa                                                                    |
| 10 | La prueba de conexión manual del buzón falla                                                               | La entrada pasa a `CONNECTION_ERROR` (BR-TOOLS-MAILBOX-002) SIN aviso: el aviso solo lo envía la ingesta              |
| 11 | La sociedad que usa el buzón está inactiva cuando se informa el rechazo                                    | La entrada se marca, pero no se avisa a ninguna sociedad (el filtro es `isActive = true`)                              |
| 12 | Intentar vincular a una segunda sociedad un buzón ya vinculado (create o update)                           | `409` `Errors.UniqueConstraint` por `mailbox_id`; la sociedad no queda con buzón                                       |
| 13 | El aviso lanza error tras haber marcado la entrada                                                         | El aviso se pierde (nada vuelve a informar): compromiso asumido, documentado en el código                              |

### Asunciones a verificar

- **[ASUNCIÓN]** caso 3 y título: el planificador no consulta el estado de la entrada del buzón; la exigencia de "entrada configurada" se aplica en el servicio, tras `resolveConnection` (casos 4-6). El efecto neto es el mismo (no se lee nada sin entrada configurada), pero la elegibilidad del planificador es solo `isActive + externalId + mailboxId`.
- **[ASUNCIÓN]** caso 13: sin test que lo cubra; lo afirma el comentario del propio método `reportCredentialsRejected`.

### Implementa

- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.ts:67-85` — tick: exige `BPP_MAILBOX_INGESTION_ENABLED = "true"` y el bloqueo consultivo (caso 1).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.ts:87-134` — filtro `isActive eq true`, `externalId isNull false`, `mailboxId isNull false` (`:92-98`); omite sociedades con job en curso (`:103-116`) (casos 2, 3).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.ts:76-90` — revalida `isActive`, `externalId` y `mailboxId`; si no, `SKIPPED` (caso 3).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.ts:92-117` — `resolveConnection`: `UNDECRYPTABLE` informa el rechazo; `NOT_CONFIGURED` / `CONNECTION_ERROR` es `SKIPPED`; el rechazo al listar informa (casos 4-7).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.ts:119-143` — rechazo al leer un adjunto informa; el resto de errores falla el job (casos 7, 9).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.ts:272-299` — `reportCredentialsRejected`: marca antes de avisar y avisa a las sociedades activas del buzón solo si la llamada hizo la transición (casos 7, 8, 11, 13).
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-inbound.adapter.ts:28-65` — puerto de entrada: `resolveConnection` y `reportCredentialsRejected`.
- `backend/src/@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.ts:49-62` — `UPDATE` condicional que decide la transición (casos 7, 8).
- `backend/src/@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.schema.ts:62` — `uniqueIndex('bpp_legal_entity_mailbox_id')`, y `:38` clave foránea `ON DELETE RESTRICT` (caso 12).

### Tests

- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.spec.ts:'does nothing: no lock, no read, no job'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.spec.ts:'enqueues ONE job per active legal entity with a SAP code and a mailbox, each in its own job'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.spec.ts:'does not enqueue a legal entity whose previous job is still waiting or running'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'skips a legal entity that %s without resolving a mailbox, reading or notifying'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'skips silently on %s: no mail read, nothing written, nobody notified'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'reports the mailbox and notifies the legal entity that uses it when the list is rejected'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'does the same when the credentials are rejected while reading an attachment'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'treats a secret this server cannot decrypt as rejected credentials, without touching the mailbox'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'sends no notice when the report did not make the transition (an earlier job already marked it)'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'fails the job but writes and notifies nothing on a %s error: a transient failure is not a credential failure'`
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-inbound.adapter.spec.ts:'answers true only for the call whose conditional update changed the status'`
- `backend/src/@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.spec.ts:'is ONE conditional statement: the transition is decided by the WHERE, not by a prior read'`
- `backend/test/acceptance/tools/mailbox-catalog.e2e-spec.ts:'A mailbox already linked to another legal entity cannot be linked again (create): 409 Errors.UniqueConstraint on mailbox_id'`
- `backend/test/acceptance/tools/mailbox-catalog.e2e-spec.ts:'A mailbox already linked to another legal entity cannot be linked again (update): 409 and the legal entity keeps no mailbox'`

### Reglas relacionadas

- **BR-TOOLS-MAILBOX-002** — define las transiciones del estado de entrada y el `UPDATE` condicional que decide quién envía el aviso.
- **BR-BPP-LEGAL-ENTITY-003** — derogada: el indicador `isConfigurationComplete` y su paso a `false` al rechazar credenciales se sustituyen por el estado de entrada del buzón y por esta regla.
- **BR-BPP-SUPPLIER-DOCUMENT-009** — cada adjunto aceptado crea su documento por el servicio de recepción.
