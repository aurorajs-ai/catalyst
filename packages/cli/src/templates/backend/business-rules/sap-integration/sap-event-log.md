---
bounded_contexts:
  - sap-integration
aggregates:
  - sap-integration/sap-event-log
last_updated: 2026-06-24
keywords:
  - registro durable de eventos
  - durable event log
  - intentos reales
  - real attempt count
  - attemptsMade
  - dead-letter
  - último intento terminal
  - last terminal attempt
  - lastAttemptAt
  - discriminador por estado
  - status discriminator
  - idempotencia
  - idempotency
  - snapshot terminal
  - terminal snapshot
  - EventLog
  - BullMQ
paths:
  - blueprint/sap-integration/sap-event-log.module.yaml
  - backend/src/@app/sap-integration/application/services/event-log.service.ts
  - backend/src/@app/sap-integration/application/workers/sap-sync-worker.ts
---

# Reglas de SapEventLog

---

## BR-SAP-EVENT-LOG-001 — El registro durable de un evento refleja el número real de intentos de procesamiento y el instante del último intento terminal; el campo `status` es el único discriminador del resultado (procesado vs dead-letter).

| Campo     | Valor                                                                                 |
| --------- | ------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                               |
| Severidad | `informational`                                                                        |
| Origen    | `openspec/changes/archive/2026-06-24-fix-sap-event-log-attempt-semantics/proposal.md` |

### Enunciado

El `SapEventLog` registra el resultado del procesamiento como un **snapshot escrito una sola vez en la transición terminal**. `attempts` almacena el número **real** de intentos de BullMQ (`job.attemptsMade`) y `lastAttemptAt` el instante del último intento, ambos tanto en éxito como en dead-letter. El campo `status` (`RECEIVED` / `PROCESSED` / `DEAD_LETTERED`) es el **único** discriminador del resultado; no existe ninguna columna booleana redundante. Los fallos transitorios **no** escriben en base de datos: la mecánica del intento en vuelo es propiedad de BullMQ, y el dominio solo persiste el resultado asentado.

### Casos exhaustivos

| #   | Situación                              | `status`                       | `attempts`                  | `lastAttemptAt`              |
| --- | -------------------------------------- | ------------------------------ | --------------------------- | ---------------------------- |
| 1   | Recibido, aún sin procesar             | `RECEIVED`                     | `0`                         | `null`                       |
| 2   | Fallo transitorio (quedan reintentos)  | `RECEIVED` (sin escritura)     | `0`                         | `null`                       |
| 3   | Éxito al primer intento                | `PROCESSED`                    | `1`                         | instante del intento         |
| 4   | Éxito tras reintentos                  | `PROCESSED`                    | nº real (p. ej. `3`)        | instante del intento         |
| 5   | Reintentos agotados                    | `DEAD_LETTERED`                | nº real (= `maxAttempts`)   | instante del último fallo    |

### Tests

- `backend/src/@app/sap-integration/application/services/event-log.service.spec.ts` — "updates the row with status=PROCESSED, the given attempts count, and a non-null lastAttemptAt"; "stores the exact given attempts count — does NOT add +1"; "status discriminates the outcome, not attempts" (mismo `attempts`, distinto `status`).
- `backend/src/@app/sap-integration/application/workers/sap-sync-worker.spec.ts` — el camino de éxito y el de agotamiento hilan `job.attemptsMade`; el fallo transitorio no escribe en el EventLog.

