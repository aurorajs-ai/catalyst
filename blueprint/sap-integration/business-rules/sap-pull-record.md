---
bounded_contexts:
  - sap-integration
aggregates:
  - sap-integration/sap-pull-record
last_updated: 2026-10-08
keywords:
  - registro extraído
  - pull record
  - cola en tabla
  - table queue
  - purga por retención
  - retention purge
  - timbre
  - doorbell
  - payload OData
paths:
  - blueprint/sap-integration/sap-pull-record.module.yaml
  - backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.ts
  - backend/src/@app/sap-integration/application/workers/sap-pull-worker.ts
---

# Reglas de SapPullRecord

---

## BR-SAP-PULL-RECORD-001 — La extracción guarda cada registro como una fila `PENDING` con su payload y solo la purga por retención elimina filas `PROCESSED`

| Campo     | Valor                                                                                      |
| --------- | ------------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                                   |
| Severidad | `blocking`                                                                                 |
| Origen    | `openspec/changes/archive/2026-10-08-add-sap-odata-delta-pull/proposal.md`                 |

### Enunciado

La extracción inserta cada registro de SAP como una fila nueva `PENDING` con su payload OData crudo, sin actualizar nunca una fila existente, y el camino de extracción jamás borra una fila que no esté `PROCESSED`: la purga elimina solo las `PROCESSED` de ese objeto de negocio cuyo `processedAt` supera `retentionDays`. El deber del consumidor de marcar cada fila (`PROCESSED` o `FAILED`) es un contrato pendiente de T-157; el código actual no lo implementa ni lo comprueba.

### Casos exhaustivos

| #   | Situación                                                             | Resultado                                                                 |
| --- | --------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | Se extrae un registro                                                 | Fila nueva con `status = PENDING`, `attempts = 0`, `sapKey` y `payload` crudo |
| 2   | La misma clave se extrae otra vez (solape o cambio a mitad de ciclo)  | Se inserta otra fila; la existente no se actualiza                        |
| 3   | Fila `PENDING` o `FAILED`                                             | La purga no la toca, sea cual sea su antigüedad                           |
| 4   | Fila `PROCESSED` con `processedAt` anterior a `retentionDays`         | La purga la elimina (solo de su `businessObjectCode`)                     |
| 5   | Fila `PROCESSED` más reciente que `retentionDays`                     | Se conserva                                                               |
| 6   | Fila `PROCESSED` con `processedAt` nulo                               | No se purga: la comparación con nulo nunca es verdadera                   |
| 7   | El ciclo falla                                                        | No se purga; las filas ya guardadas siguen `PENDING`                      |
| 8   | Marcado de filas (`PROCESSED` / `FAILED`, `attempts`, `errorMessage`) | Contrato de T-157: ningún código de este cambio lo realiza                |

### Implementa

- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.ts:196` — `storePage`: inserta cada registro como fila `PENDING` con `attempts: 0` y el `payload` sin mapear (`:206-213`), por el servicio generado de creación.
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.ts:218` — `purgeProcessed`: `DELETE` con `businessObjectCode`, `status = PROCESSED` y `processedAt < ahora - retentionDays` (`:228-239`); se ejecuta al final del ciclo (`:115`).

### Tests

- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(k) stores every page as PENDING rows before requesting the next one'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(l) stores a new row each time the same key is extracted and never updates an existing one'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(m) stores the raw payload of a record without mapping it'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(v) purges only PROCESSED rows of the business object older than the retention'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(x) a failed cycle neither records success nor purges'`

---

## BR-SAP-PULL-RECORD-002 — Al final de cada ciclo, aunque no haya filas nuevas, se emite un aviso sin datos por objeto de negocio

| Campo     | Valor                                                                                      |
| --------- | ------------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                                   |
| Severidad | `informational`                                                                            |
| Origen    | `openspec/changes/archive/2026-10-08-add-sap-odata-delta-pull/proposal.md`                 |

### Enunciado

Con el bloqueo de la fuente tomado, el worker emite en proceso `sapIntegration.sapPullRecord.pending.<businessObjectCode>` al terminar el ciclo, con éxito o con fallo y haya o no filas nuevas, sin ningún dato. El aviso no afirma éxito: un aviso perdido lo repara el ciclo siguiente, que vuelve a emitirlo.

### Casos exhaustivos

| #   | Situación                                    | Resultado                                                              |
| --- | -------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | Ciclo correcto (con o sin filas nuevas)      | Se emite el aviso una vez                                              |
| 2   | Ciclo fallido                                | Se emite igualmente: las filas guardadas antes del fallo son válidas   |
| 3   | No se obtiene el bloqueo                     | No hay ciclo ni aviso                                                  |
| 4   | La fuente ya no existe                       | No hay aviso: no hay código de objeto de negocio con el que nombrarlo  |
| 5   | Falla la búsqueda de la fuente para el aviso | Se desbloquea y después aflora el error                                |

### Implementa

- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.ts:80` — tras la extracción, éxito o fallo, busca la fuente y emite el evento (`:85-86`).
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.ts:180` — `sapPullPendingEvent`: nombre del evento a partir del `businessObjectCode`.

### Tests

- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.spec.ts:'(b) success: extract, doorbell once, unlock with the same key, release; in that order'`
- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.spec.ts:'(c) failure: rethrows the same error, still rings the doorbell once and unlocks'`
- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.spec.ts:'(a) lock not acquired: completes without extracting and without a doorbell'`
- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.spec.ts:'(f) a source that no longer exists rings no doorbell (there is no code to name it)'`
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.spec.ts:'(ag) names the doorbell after the business object code'`
