---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/extraction-field
last_updated: 2026-10-16
keywords:
  - extraction field dictionary
  - diccionario de extraccion
  - extraction field
  - campo de extraccion
  - context
  - contexto
  - fixed field
  - campo fijo
  - custom field
  - campo personalizado
  - reconciliation
  - reconciliacion
  - seed
  - siembra
paths:
  - backend/src/@app/business-partner-portal/extraction-field/**
  - backend/src/@api/business-partner-portal/extraction-field/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/extraction-field/**
  - cliter/business-partner-portal/extraction-field.aurora.yaml
---

# Reglas de Extraction Field

> **Glosario**:
>
> - **Diccionario de extraccion**: un registro por campo que la extraccion de facturas puede leer,
>   identificado por `(scope, origin, code)`, con un `context` que explica al modelo que es el campo.
> - **FIXED**: campo propio de la factura (una columna de cabecera o de linea).
> - **CUSTOM**: campo personalizado definido en `tools`; su `code` es la `key` de la definicion.

---

## BR-BPP-EXTRACTION-FIELD-001 — El diccionario contiene los campos fijos sembrados y exactamente los campos personalizados activos de cabecera y línea

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-16-add-extraction-field-dictionary/proposal.md`                |

### Enunciado

El diccionario de extraccion contiene los campos `FIXED` sembrados (16 de cabecera y 4 de linea) y, ademas, exactamente un registro `CUSTOM` por cada definicion activa de campo personalizado de la cabecera o de la linea de la factura de compra, con el `code` igual a la `key` de la definicion. Cada registro se identifica por `(scope, origin, code)`: un mismo `code` puede aparecer una vez por `scope` y `origin`, nunca dos veces con los tres iguales.

### Casos exhaustivos

| #   | Contenido del origen                                                    | Registros en el diccionario                                        | Resultado |
| --- | ----------------------------------------------------------------------- | ------------------------------------------------------------------ | --------- |
| 1   | Campo de factura que la extraccion lee del documento (16 cabecera, 4 linea) | Un registro `FIXED` con el nombre persistido del campo como `code` | Presente tras la siembra |
| 2   | Valor que el pipeline calcula, resuelve o fija (`discountAmount`, `paidAmount`, `legalEntityId`, `positionNumber`, `discountPercent`, `subtotal` de linea) | Ninguno | Ausente: el documento no tiene nada que leer |
| 3   | Definicion activa cuyo grupo aplica a la cabecera                       | Un registro `CUSTOM`, `scope` `HEADER`, `code` = `key`             | Presente |
| 4   | Definicion activa cuyo grupo aplica a la linea                          | Un registro `CUSTOM`, `scope` `LINE`, `code` = `key`               | Presente |
| 5   | Definicion activa cuyo grupo aplica a cabecera y a linea                | Dos registros `CUSTOM`, uno por `scope`                            | Presentes |
| 6   | Definicion no activa, borrada o cuyo grupo ya no aplica a ese `scope`   | Ningun registro `CUSTOM` para ese `scope`                          | Ausente |
| 7   | Definicion activa solo de otro tipo de entidad (ni cabecera ni linea de la factura de compra) | Ninguno                                       | Ausente: no se lee |
| 8   | `key` personalizada igual a un `code` `FIXED` del mismo `scope`         | Un registro `CUSTOM` ademas del `FIXED`                            | Ambos presentes: son campos distintos (el indice unico incluye `origin`) |
| 9   | Mismo `code` bajo `HEADER` y bajo `LINE`                                | Un registro por `scope`                                            | Ambos presentes |
| 10  | Segundo registro con el mismo `(scope, origin, code)`                   | Indice unico `bpp_extraction_field_scope_origin_code`              | Rechazado por la base de datos |
| 11  | Reconciliacion `CUSTOM` con filas `FIXED` cuyo `code` no tiene definicion | Registros `FIXED` existentes                                     | Nunca se leen ni se tocan |

### Implementa

- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed-seed.data.ts:47` — lista literal de los 20 registros `FIXED` (16 cabecera, 4 linea), con `origin` `FIXED` y `context` nulo; deja fuera los valores que el pipeline calcula.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.ts:64` — lee las definiciones activas de cabecera y linea mediante el puerto `IToolsCustomFieldDefinitionReader`.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.ts:68` — construye el conjunto deseado de filas `CUSTOM` con clave `scope:key`: una fila por `scope` en que la definicion esta activa.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.ts:84` — lee solo las filas `origin = CUSTOM`, de modo que las `FIXED` quedan fuera de la comparacion.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.ts:89` — deriva las filas que faltan y las que sobran comparando ambos conjuntos por `(scope, code)`.
- `cliter/business-partner-portal/extraction-field.aurora.yaml:36` — declara `scope`, `origin` y `code` como `createOnly` y el indice unico `bpp_extraction_field_scope_origin_code` sobre `(scope, origin, code)`.

### Tests

- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed-seed.data.spec.ts:'has exactly the 16 HEADER codes the mapping reads from the document'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed-seed.data.spec.ts:'has exactly the 4 LINE codes the mapping reads from the document'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed-seed.data.spec.ts:'leaves out the values the pipeline computes or resolves'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed-seed.data.spec.ts:'has FIXED origin and a null context on every row'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'creates a missing header definition as a HEADER / CUSTOM row with a null context, inside the transaction'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'maps a POSITION definition to the LINE scope'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'creates two rows, one per scope, for a key defined on both entity types'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'treats the same code under another scope as a different row'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'reads only CUSTOM rows, so a FIXED row is never deleted even when its code has no definition'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'creates a CUSTOM row whose key equals a FIXED code of the same scope and leaves the FIXED row alone'`

---

## BR-BPP-EXTRACTION-FIELD-002 — Un campo personalizado nuevo entra con el contexto vacío y uno que deja de estar activo sale del diccionario

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-16-add-extraction-field-dictionary/proposal.md`                |

### Enunciado

Al arrancar la aplicacion y ante cada evento de creacion, actualizacion o borrado de una definicion o de un grupo de campos personalizados, el sistema crea con `context` vacio la fila `CUSTOM` de cada definicion activa que no la tiene y borra la fila `CUSTOM` de cada definicion que ya no esta activa para ese `scope`. Una fila cuya definicion sigue activa conserva su `context`, y una ejecucion que encuentra ambos conjuntos iguales no escribe nada.

### Casos exhaustivos

| #   | Disparador                                                              | Estado de la definicion y de la fila                               | Resultado |
| --- | ----------------------------------------------------------------------- | ------------------------------------------------------------------ | --------- |
| 1   | Arranque de la aplicacion                                               | Definicion activa sin fila `CUSTOM`                                | Se crea la fila con `context` nulo |
| 2   | Evento `tools.customFieldDefinition.created`                            | Definicion nueva activa en cabecera                                | Se crea la fila `HEADER`/`CUSTOM` con `context` nulo |
| 3   | Evento `tools.customFieldDefinition.created`                            | Definicion nueva activa en linea                                   | Se crea la fila `LINE`/`CUSTOM` con `context` nulo |
| 4   | Cualquiera de los disparadores                                          | Definicion activa en cabecera y linea                              | Se crea una fila por `scope` |
| 5   | Evento `tools.customFieldDefinition.updated`                            | Definicion desactivada                                             | Se borra su fila `CUSTOM` |
| 6   | Evento `tools.customFieldDefinition.deleted`                            | Definicion borrada                                                 | Se borra su fila `CUSTOM` |
| 7   | Evento `tools.customFieldGroup.created`, `updated` o `deleted`          | Los `entityTypes` del grupo cambian y la definicion deja de aplicar a un `scope` | Se borra la fila de ese `scope`; la del otro se mantiene; si pasa a aplicar a uno nuevo, se crea |
| 8   | Cualquiera de los disparadores                                          | Definicion activa que ya tiene fila (con o sin `context` escrito)  | No se modifica la fila: el `context` se conserva |
| 9   | Cualquiera de los disparadores                                          | Filas `CUSTOM` ya iguales a las definiciones activas               | No escribe nada y no abre transaccion |
| 10  | Cualquiera de los disparadores                                          | Hay filas que crear y filas que borrar a la vez                    | Ambas escrituras en la misma transaccion |
| 11  | Evento ajeno (por ejemplo `tools.keyValue.updated`)                     | —                                                                  | No se reconcilia |
| 12  | Fallo al leer las definiciones                                          | —                                                                  | El error sale de la reconciliacion; el cargador de eventos lo registra y no alcanza la operacion de `tools`; el siguiente disparador completa el conjunto |
| 13  | Dos reconciliaciones solapadas                                          | Ambas intentan crear la misma fila                                 | El indice unico `(scope, origin, code)` resuelve el solape; la que pierde revierte y se registra; no hay bloqueo ni reintento |

### Implementa

- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.ts:59` — `onApplicationBootstrap` ejecuta la reconciliacion en el arranque.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.ts:63` — `main` reconcilia: calcula el conjunto deseado a partir de las definiciones activas y lo compara con las filas `CUSTOM`.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.ts:74` — cada fila nueva nace con `origin` `CUSTOM` y `context: null`.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.ts:89` — `missing` y `staleIds`: solo se crean las ausentes y se borran las que ya no tienen definicion; las existentes y activas no se tocan.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.ts:94` — salida anticipada sin escribir ni abrir transaccion cuando ambos conjuntos coinciden.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.ts:96` — creacion y borrado en una sola transaccion.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-field-changed.listener.ts:22` — suscripcion a los seis eventos `tools.customFieldDefinition.*` y `tools.customFieldGroup.*` (un decorador por nombre).
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-field-changed.listener.ts:28` — `main` delega en la reconciliacion completa sin mirar el payload.

### Tests

- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'creates a missing header definition as a HEADER / CUSTOM row with a null context, inside the transaction'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'maps a POSITION definition to the LINE scope'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'creates two rows, one per scope, for a key defined on both entity types'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'creates only the rows that are missing'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'deletes a stale CUSTOM row by id, inside the transaction, and creates nothing'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'creates and deletes in the SAME transaction'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'writes nothing and opens no transaction when the rows already match, keeping any context'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'lets a reader failure escape main()'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts:'reconciles at application bootstrap'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-field-changed.listener.spec.ts:'reconciles once on %s'` (`it.each` sobre los seis eventos)
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-field-changed.listener.spec.ts:'does not reconcile on an unrelated event'`

---

## BR-BPP-EXTRACTION-FIELD-003 — Los campos fijos se siembran una sola vez, con el diccionario sin filas fijas

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-16-add-extraction-field-dictionary/proposal.md`                |

### Enunciado

En el arranque, el sistema siembra los 20 campos `FIXED` solo si el diccionario no contiene ninguna fila `FIXED`; la presencia de filas `CUSTOM` no suprime la siembra. La siembra escribe las 20 filas en una sola transaccion, y a partir de ella la instalacion es duena de los datos: un arranque posterior no escribe nada y el `context` editado nunca se sobrescribe.

### Casos exhaustivos

| #   | Filas existentes al arrancar                                            | Resultado |
| --- | ----------------------------------------------------------------------- | --------- |
| 1   | Ninguna                                                                 | Se siembran las 20 filas `FIXED` con `context` nulo |
| 2   | Solo filas `CUSTOM` (la reconciliacion corre en paralelo en el mismo arranque y puede crearlas antes) | Se siembran las 20 filas `FIXED`: la puerta lee solo `origin = FIXED` |
| 3   | Al menos una fila `FIXED`                                               | No escribe nada, no abre transaccion y registra que ya estaba sembrado |
| 4   | Filas `FIXED` con `context` editado desde el panel                      | No se sobrescribe: no hay siembra |
| 5   | Fallo al escribir durante la siembra                                    | El error sale de `onApplicationBootstrap`, el arranque falla y la transaccion se revierte: no queda ninguna fila `FIXED` y el siguiente arranque reintenta limpio |
| 6   | Campo nuevo que la extraccion empieza a leer despues de la primera siembra | No llega por la siembra: llega con el cambio que lo anade |

### Implementa

- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed.seeder.ts:42` — `onApplicationBootstrap` decide si siembra.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed.seeder.ts:43` — puerta: lee con `origin = FIXED` y `limit: 1`, sin mirar las filas `CUSTOM`.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed.seeder.ts:48` — si existe una fila `FIXED`, registra y sale sin escribir.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed.seeder.ts:55` — escribe las 20 filas con un unico `createBatch` dentro de una unica transaccion; un fallo se propaga y falla el arranque.
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed-seed.data.ts:47` — datos de la siembra con ids literales (uuidv5 de `scope` y `code`).

### Tests

- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed.seeder.spec.ts:'gates on a FIXED row only, so CUSTOM rows alone never skip the seed'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed.seeder.spec.ts:'writes nothing and never opens a transaction when a FIXED row exists'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed.seeder.spec.ts:'writes the 20 rows in ONE createBatch inside ONE transaction'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed.seeder.spec.ts:'lets a write failure escape onApplicationBootstrap(), so the boot fails and Drizzle rolls back'`
- `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed-seed.data.spec.ts:'recomputes every literal id from its scope and code (uuidv5, not copied) and keeps them unique'`
