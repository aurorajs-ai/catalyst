# Lacrem

## Purpose

Integración programada de stock entre **SAP Datasphere** (origen) y la **API de Lacrem**
(destino). Un job diario hace _pull_ del stock desde una vista analítica de SAP, lo transforma
al formato que espera Lacrem y lo _empuja_ a su API, dejando traza de cada ejecución.

Este bounded context es la migración a Aurora Catalyst del proyecto autónomo
`lacrem-datasphere-adapter` (NestJS + Prisma). De ese proyecto se porta **solo el dominio de
negocio** (la sincronización y su log); la gestión de usuarios y la autenticación propias del
origen NO se migran porque las cubre el IAM/OAuth corporativo.

> Nota: la "autenticación contra SAP" (OAuth2 `client_credentials`) SÍ forma parte de este BC
> — es autenticación de _integración_ saliente, distinta de la autenticación de _usuario_.

## Modules

| Module   | Responsibility |
|----------|----------------|
| shipment | Log write-once de cada ejecución de la sincronización. Registra fecha de ejecución, estado (`SUCCESS`/`FAIL`), número de intento, payload enviado y respuesta recibida. Es el lado de lectura (dashboard de observabilidad) del flujo de stock-sync; lo escribe exclusivamente el cron `LacremShipmentSyncService` y lo consultan operaciones vía la UI de listado/detalle. |

## Key Business Rules

- **[BR-LACREM-SHIPMENT-001]** Los registros de SAP se agrupan por la clave compuesta
  `WERKS`+`MATERIAL` y se **suman** las tres cantidades (libre utilización, calidad, bloqueado);
  Lacrem recibe un único registro por par centro+material.
- **[BR-LACREM-SHIPMENT-002]** Los registros con centro (`WERKS`) vacío o ausente se **descartan**
  y no se envían a Lacrem.
- **[BR-LACREM-SHIPMENT-003]** Un ciclo fallido se reintenta hasta **3 intentos** con **15 minutos**
  de espera entre cada uno; cada intento (éxito o fallo) se registra como un `Shipment` y, agotados
  los 3, el error se propaga.
- **Log write-once**: `Shipment` no se crea, edita ni borra desde la UI; solo lo escribe el cron.
  Las operaciones de mutación y agregación están excluidas (ver Technical Notes).

## Main Flows

1. **Sincronización programada (cron)**: a la hora configurada (`LACREM_SCHEDULER_CRON`, por
   defecto 07:00 UTC) y si `LACREM_SCHEDULER_ENABLED=true`, el scheduler adquiere un advisory lock
   multi-instancia y dispara el ciclo.
2. **Pull (SAP Datasphere)**: se obtiene/reutiliza un token OAuth2 `client_credentials` (cacheado,
   con renovación única tras `401`) y se hace `GET` de la vista analítica.
3. **Transform**: se agrupa por centro+material, se suman cantidades, se descartan centros vacíos
   y se mapean ~11 campos SAP → formato Lacrem (BR-001, BR-002).
4. **Push (Lacrem)**: `POST` con autenticación HTTP Basic del cuerpo `{ stock: [...] }`.
5. **Persistencia + reintentos**: cada intento crea un `Shipment` vía el handler `create` generado;
   ante fallo se reintenta (BR-003).
6. **Consulta**: operaciones revisa el histórico en la UI (listado paginado filtrable por estado/fecha
   y detalle read-only con visor JSON del payload).

## External Integrations

| Sistema | Dirección | Protocolo / Auth | Notas |
|---------|-----------|------------------|-------|
| SAP Datasphere (XSUAA) | salida | OAuth2 `client_credentials` (token endpoint) | Emite el token Bearer; cacheado en `CACHE_MANAGER` con margen de 60 s y renovación única tras `401`. |
| SAP Datasphere (vista analítica) | _pull_ | HTTPS `GET` + Bearer | Fuente de los datos de stock (OData `{ value: [] }`). Operación de solo lectura (no destructiva). |
| API de Lacrem | _push_ | HTTPS `POST` + HTTP Basic | Destino del stock transformado. **Operación destructiva**: en pruebas debe apuntarse SIEMPRE a un mock, nunca a producción. |

## Dependencies

- **Uses (framework)**: `@nestjs/schedule` (`ScheduleModule.forRoot()` a nivel de BC), `HttpService`
  (`@nestjs/axios`, global vía `SharedModule`), `CACHE_MANAGER` (global), Sequelize (`pg_try_advisory_xact_lock`).
- **Cross-BC**: ninguna. El flujo es BC-local; la persistencia usa el handler `create` generado del
  propio agregado (DI directa dentro del mismo BC).
- **Cubierto por otros BC (no se migra)**: autenticación y usuarios → IAM/OAuth.

## Cron y seguridad multi-instancia

El disparo del flujo sigue el molde del cron de referencia
`backend/src/@app/o-auth/shared/services/token-retention.service.ts`. Tres piezas encajadas:

### 1. Disparo — `@Cron`

`@Cron('<expr>', { name, timeZone })` de `@nestjs/schedule` registra un temporizador cuando arranca
el módulo (gracias a `ScheduleModule.forRoot()` declarado a nivel de BC en `lacrem.module.ts`). La
expresión cron define cuándo se llama al método y `timeZone: 'UTC'` evita depender de la zona del
servidor. El servicio se registra como _provider_ (NO exportado) del módulo del BC.

En lacrem la expresión se lee de `process.env.LACREM_SCHEDULER_CRON` (no de `ConfigService`: el
decorador se evalúa al cargar la clase, antes de que la DI esté disponible; por defecto `0 7 * * *`),
y el método aborta de inmediato si `LACREM_SCHEDULER_ENABLED !== 'true'`.

### 2. Exclusión multi-instancia — advisory lock de PostgreSQL

En producción corren **varias instancias** del backend (varios pods por disponibilidad), cada una
con su propio scheduler. Sin coordinación, **todas** dispararían el cron a la vez sobre la misma BD
(trabajo duplicado y carreras). La solución es un **advisory lock**: un cerrojo de aplicación que
ofrece PostgreSQL, identificado por un número arbitrario (no bloquea filas ni tablas).

`pg_try_advisory_xact_lock(<id>)`:

- `advisory` → consultivo: solo lo respeta quien lo consulta; no afecta a datos reales.
- `try` → **no espera**: devuelve `false` al instante si otra instancia ya lo tiene.
- `xact` → _transaction-scoped_: se **libera solo** al `COMMIT`/`ROLLBACK` (o si el proceso muere).
  No hay desbloqueo manual, ni TTLs, ni cerrojos zombis.

```
        disparo del cron
   ┌───────┬───────┬───────┐
   ▼       ▼       ▼       ▼
 pod A   pod B   pod C   pod D
   │       │       │       │     cada uno: SELECT pg_try_advisory_xact_lock(id)
   └──true─┴─false─┴─false─┴─false
     │
     ▼
  solo A ejecuta el trabajo ──► COMMIT (libera el lock)
```

IDs únicos por cron (no deben colisionar): `TokenRetentionService` = `982374871`,
`lacrem-stock.scheduler` = `674519283`. Si proliferan, conviene centralizarlos en un registro
`@aurora/modules/scheduling/advisory-locks.ts`.

### 3. Transacción — exclusión + atomicidad

El lock se adquiere **dentro** de `sequelize.transaction(...)`. Eso da la exclusión mutua y, de
propina, atomicidad del trabajo: si algo falla, hace rollback y el lock se libera; el siguiente
disparo reintenta limpio.

### Diferencia clave en lacrem

`TokenRetentionService` hace el trabajo **inline** dentro del método con `@Cron`. En lacrem,
`lacrem-stock.scheduler.ts` solo adquiere el lock y **delega** en
`LacremShipmentSyncService.syncStock()`; la lógica pull→transform→push vive en ese servicio puro,
**testeable con fake timers** (una clase con `@Cron` + conexión Sequelize es difícil de unit-testear
por el gotcha de ts-jest/decoradores). El scheduler queda como un adaptador fino; la lógica, aparte.

## Technical Notes

- **Servicios a medida** (`backend/src/@app/lacrem/shared/services/`): `lacrem-sap-auth`,
  `lacrem-datasphere`, `lacrem-stock.mapper` (función pura), `lacrem-push`, `lacrem-shipment-sync`
  (orquestador) y `lacrem-stock.scheduler` (`@Cron` + lock).
- **Variables de entorno** (`backend/.env`, gestionadas con SOPS): `LACREM_SAP_TOKEN_URL`,
  `LACREM_SAP_CLIENT_ID`, `LACREM_SAP_CLIENT_SECRET`, `LACREM_SAP_API_BASE_URL`, `LACREM_API_URL`,
  `LACREM_USERNAME`, `LACREM_PASSWORD`, `LACREM_SCHEDULER_ENABLED`, `LACREM_SCHEDULER_CRON`. Se leen
  con `getOrThrow` (fail-fast: el backend no arranca si falta alguna).
- **Excluded Operations**: `shipment` excluye `count`, `createBatch`, `delete`, `getRaw`, `max`,
  `min`, `sum`, `update`, `updateAndIncrement`, `upsert` (más los ficheros single-record de
  delete/update vía `excludedFiles`). Es un log de solo `create` + `find`/`get`/`paginate`.
- **Frontend**: detalle **read-only** (no editable), badge de estado (verde `SUCCESS` / rojo `FAIL`,
  traducido) compartido entre listado y detalle, y visor JSON scrollable del payload con botón de
  copiar. La columna `payload` y la creación desde el listado están deshabilitadas a mano.
- **Drift de codegen (frontend)**: el generador deja rutas `new`/`edit` colgando hacia un
  `*-detail.component` inexistente y asume un campo `name` en la lista; ambos se corrigieron a mano
  en los generados (un `catalyst generate front --force` los re-rompe). Detalle en la nota de engram
  `codegen/frontend-log-module-drift`.
- **Pruebas sin producción**: mock offline en `Projects/mockoon/lacrem-mock.json` (SAP token +
  vista + push Lacrem); modo recomendado = SAP real (GET, inofensivo) + push al mock. Disparo único
  con `pnpm --filter aurora-back lacrem:sync:once` y `LACREM_SCHEDULER_ENABLED=false`.
