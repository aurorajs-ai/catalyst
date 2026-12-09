---
bounded_contexts:
  - sap-integration
aggregates:
  - sap-integration/sap-pull-source
last_updated: 2026-10-08
keywords:
  - extracción por delta
  - delta pull
  - marca de agua
  - watermark
  - paginado keyset
  - keyset pagination
  - solape de ventana
  - window overlap
  - bloqueo advisory
  - advisory lock
  - fuente de extracción
  - pull source
paths:
  - blueprint/sap-integration/sap-pull-source.module.yaml
  - backend/src/@app/sap-integration/application/services/sap-pull-delta.ts
  - backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.ts
  - backend/src/@app/sap-integration/application/workers/sap-pull-worker.ts
  - backend/src/@app/sap-integration/application/workers/sap-pull-lock.ts
---

# Reglas de SapPullSource

---

## BR-SAP-PULL-SOURCE-001 — La marca de cada pasada solo avanza cuando todas las páginas del ciclo quedaron guardadas como filas

| Campo     | Valor                                                                                      |
| --------- | ------------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                                   |
| Severidad | `blocking`                                                                                 |
| Origen    | `openspec/changes/archive/2026-10-08-add-sap-odata-delta-pull/proposal.md`                 |

### Enunciado

Cada ciclo ejecuta dos pasadas y cada una tiene su propia marca de agua: la pasada A (registros con fecha de cambio) usa `watermarkDate` y `watermarkTime`; la pasada B (registros nunca modificados) usa `creationWatermarkDate` y `creationWatermarkTime`. Ambas marcas se escriben juntas, solo después de que las dos pasadas guardaron todas sus páginas como filas `PENDING`, y cada una toma la posición del último registro de su propia pasada; un ciclo que falla antes se relee desde las marcas anteriores, nunca se salta.

### Casos exhaustivos

| #   | Situación del ciclo                                          | Marcas de la fuente                                                                       | Resultado                                                         |
| --- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1   | Ambas pasadas leen y guardan todas sus páginas               | Se escriben ambas en una sola escritura, cada una con la última posición de su pasada     | Las dos marcas avanzan                                            |
| 2   | Una pasada no leyó ningún registro                           | Esa marca queda fuera de la escritura; la otra avanza                                     | La marca de la pasada vacía no se toca                            |
| 3   | Ninguna pasada leyó registros (ciclo vacío)                  | Sin escritura                                                                             | Las marcas no cambian                                             |
| 4   | Pasada B larga mientras SAP sella cambios que A ya no vio    | La marca de A no se arrastra a la posición de B                                           | El cambio se lee en el ciclo siguiente                            |
| 5   | Falla la lectura de una página (FETCH)                       | Sin escritura; las páginas anteriores ya guardadas quedan `PENDING`                       | El ciclo siguiente relee desde las marcas anteriores              |
| 6   | Falla el guardado de una página (PROJECT)                    | Sin escritura                                                                             | Igual que el caso 5                                               |
| 7   | La pasada A termina bien y la B falla                        | Sin escritura: tampoco avanza la de A, porque la escritura es conjunta y posterior a ambas | Se relee todo el ciclo; las duplicidades las absorbe el consumidor |
| 8   | Falla la escritura de las marcas (PROJECT)                   | Sin avance; las filas ya guardadas permanecen                                             | Igual que el caso 5                                               |
| 9   | Una marca tiene solo una de sus dos mitades informada        | El ciclo falla (PROJECT) antes de leer, sin adivinar                                      | Se corrige la fuente desde el panel                               |
| 10  | Una pasada sin marca (ambas mitades nulas)                   | Esa pasada hace carga completa; la otra arranca en su propia marca menos el solape        | Cada pasada se evalúa por separado                                |

### Implementa

- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.ts:93` — ejecuta la pasada A y luego la B, cada una con el corte de su propia marca.
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.ts:98` — escribe las marcas (`:98-112`) solo si alguna pasada devolvió posición, cada una con las claves de su pasada, y solo tras ambas pasadas.
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.ts:122` — `passCutoff`: falla si solo una mitad de la marca está informada y resta el solape.
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.ts:143` — `runPass`: guarda cada página (`:171`) antes de pedir la siguiente y devuelve la última posición leída.
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.ts:90` — `readPassPosition`: falla si una fecha informada llega sin su hora, para no romper el keyset.

### Tests

- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(n) writes each pass its own watermark, together, after the last page'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(n2) a pass that read nothing leaves its own watermark out of the write'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(n3) a long pass B does not drag the pass A watermark forward, so a change stamped meanwhile is read next cycle'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(o) a failed read on page N leaves the watermark untouched and keeps the earlier rows'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(p) an empty cycle leaves the watermark'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(q) a storage fault is tagged PROJECT and keeps the watermark'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(r) a failure writing the watermark is tagged PROJECT'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(i2) a pass without its own watermark is a full load while the other pass starts at its cutoff'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts` — bloque `SapPullExtractorService — half-set watermark` (marca con una sola mitad).

---

## BR-SAP-PULL-SOURCE-002 — El filtro delta incluye los registros nunca modificados por su fecha y hora de creación y relee un solape de ventana antes de la marca

| Campo     | Valor                                                                                      |
| --------- | ------------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                                   |
| Severidad | `blocking`                                                                                 |
| Origen    | `openspec/changes/archive/2026-10-08-add-sap-odata-delta-pull/proposal.md`                 |

### Enunciado

La pasada A lee los registros con fecha de cambio informada y la B los que la tienen nula (nunca modificados), ordenados por su fecha, su hora y la clave. La primera página de cada pasada empieza en su marca menos `overlapSeconds` (aritmética UTC, sin zona local ni horario de verano); las páginas siguientes continúan estrictamente después del último registro leído, sin `$skip`.

### Casos exhaustivos

| #   | Pasada y página                                      | `$filter` resultante                                                         | Resultado                                                |
| --- | ---------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------- |
| 1   | A, primera página, con marca                         | `<changeDate> ne null` y fecha/hora de cambio `gt` marca menos solape        | Relee el solape                                          |
| 2   | B, primera página, con marca                         | `<changeDate> eq null` y fecha/hora de creación `gt` marca menos solape      | Incluye los nunca modificados                            |
| 3   | A o B, primera página, sin marca                     | Solo el test de nulo de la pasada                                            | Carga completa de esa pasada                             |
| 4   | A o B, página siguiente                              | Fecha, hora y clave `gt` la posición del último registro; el corte se ignora | El solape se aplica solo a la primera página             |
| 5   | Clave con comillas simples                           | Cada comilla se duplica                                                      | El filtro no se rompe                                    |
| 6   | Marca cerca de medianoche, fin de mes o año bisiesto | `subtractOverlap` opera en UTC                                               | El solape cruza el límite sin desviarse por zona horaria |
| 7   | Clave que no es `Edm.String` o está vacía            | `readPassPosition` falla (PROJECT)                                           | El filtro keyset solo admite claves de tipo texto        |

### Implementa

- `backend/src/@app/sap-integration/application/services/sap-pull-delta.ts:147` — `buildDeltaFilter`: test de nulo por pasada (`:154`), keyset (`:156-163`) y corte de la primera página (`:165-169`).
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.ts:174` — `deltaOrderBy`: fecha, hora y clave de la pasada.
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.ts:128` — `subtractOverlap`: resta el solape en UTC.
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.ts:90` — `readPassPosition`: posición keyset y rechazo de claves no `Edm.String`.
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.ts:139` — aplica `overlapSeconds` al corte de cada pasada.

### Tests

- `backend/src/@app/sap-integration/application/services/sap-pull-delta.spec.ts:'(s) pass A, first page with a watermark'`
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.spec.ts:'(u) pass B, first page with a watermark'`
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.spec.ts:'(t) pass A, next page continues strictly after date, time and key'`
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.spec.ts:'(w) without a watermark the first page of each pass has only the null test'`
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.spec.ts:'(x) the next page ignores the cutoff, so the overlap applies to the first page only'`
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.spec.ts:'(y) escapes every quote of the key by doubling it'`
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.spec.ts:'(n) subtracts the overlap across midnight'`
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.spec.ts:'(r) is independent of the process time zone and its DST changes'`
- `backend/src/@app/sap-integration/application/services/sap-pull-delta.spec.ts:'(m3) rejects a numeric key: the keyset filter quotes the key, so only Edm.String keys work'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(i) with both watermarks each pass starts at ITS OWN watermark minus overlap'`
- `backend/src/@app/sap-integration/application/services/sap-pull-extractor.service.spec.ts:'(j) the overlap applies to the first page only'`

---

## BR-SAP-PULL-SOURCE-003 — Dos extracciones de la misma fuente nunca corren a la vez

| Campo     | Valor                                                                                      |
| --------- | ------------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                                   |
| Severidad | `blocking`                                                                                 |
| Origen    | `openspec/changes/archive/2026-10-08-add-sap-odata-delta-pull/proposal.md`                 |

### Enunciado

El worker toma un `pg_try_advisory_lock(int4, int4)` de sesión por fuente, sobre un cliente dedicado y fuera de cualquier transacción; quien no lo obtiene omite el ciclo sin extraer. La clave es un namespace fijo más los primeros 4 bytes de `sha256(sourceId)`, y el bloqueo se libera siempre tras el ciclo (si el desbloqueo falla, la conexión se destruye en vez de devolverse al pool).

### Casos exhaustivos

| #   | Situación                                         | Resultado                                                                                  |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1   | El bloqueo se obtiene                             | Extrae, emite el timbre, desbloquea con la misma clave y libera el cliente                 |
| 2   | Otra instancia o ciclo ya tiene el bloqueo        | El ciclo se omite sin extraer ni emitir timbre                                             |
| 3   | La extracción falla                               | Desbloquea y relanza el mismo error                                                        |
| 4   | Falla el desbloqueo                               | El cliente se libera con error (se destruye); el error de extracción, si lo hay, prevalece |
| 5   | Falla la búsqueda de la fuente para el timbre     | Se desbloquea antes de que el error aflore                                                 |
| 6   | Dos fuentes distintas                             | Claves distintas: no se bloquean entre sí                                                  |

### Implementa

- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.ts:61` — cliente dedicado y `pg_try_advisory_lock` (`:64`); si no se obtiene, `return` sin extraer (`:66-69`).
- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.ts:94` — `pg_advisory_unlock` tras el ciclo, con prioridad de errores (`:99-101`) y `client.release(unlockError)` (`:105`).
- `backend/src/@app/sap-integration/application/workers/sap-pull-lock.ts:14` — `sapPullLockKey`: namespace fijo y entero de 32 bits derivado de `sha256(sourceId)`.

### Tests

- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.spec.ts:'takes the per-source session lock on a dedicated client with the derived two-int key'`
- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.spec.ts:'(a) lock not acquired: completes without extracting and without a doorbell'`
- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.spec.ts:'(b) success: extract, doorbell once, unlock with the same key, release; in that order'`
- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.spec.ts:'(d) destroys the client when the unlock query fails, instead of pooling a session that may hold the lock'`
- `backend/src/@app/sap-integration/application/workers/sap-pull-worker.spec.ts:'(f2) a failing doorbell lookup still unlocks before the error surfaces, so no pooled session keeps the lock'`
- `backend/src/@app/sap-integration/application/workers/sap-pull-lock.spec.ts:'(d) differs for different source ids'`
