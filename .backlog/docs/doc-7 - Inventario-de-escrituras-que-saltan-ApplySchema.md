---
id: doc-7
title: Inventario de escrituras que saltan @ApplySchema
type: other
created_date: '2026-09-17 23:06'
updated_date: '2026-09-17 23:06'
---
Entregable del spike **T-111** (`tier:complex`, `mode:supervised`, milestone `m-10`). Referencias:
T-103, PR #241.

Este documento responde a las cuatro condiciones de aceptación de T-111: el inventario con fichero y
línea (§4), la validación que cada entrada se salta con su medición (§5), la propuesta de dónde debe
vivir la normalización con sus alternativas y su coste (§7, §8), y la procedencia del valor
`15:20:41` de `device.deregisteredAt` (§6).

---

## 1. El mecanismo

La validación y la normalización de la escritura viven **solo** en un decorador de método,
`@ApplySchema`, aplicado al `main()` del handler CRUD que genera el CLI. El decorador se resuelve en
`packages/core-back/src/modules/type-handlers/decorators/apply-schema.decorator.ts` como
`Format(schema)` + `Sanitize({ schema, payloadIndex, operation })`. `Sanitize` recorre el payload y
despacha, campo a campo, al type handler que corresponde a su tipo declarado
(`packages/core-back/src/modules/type-handlers/handlers/*.type-handler.ts`).

Por debajo del handler no hay nada. `<Bc><Op><Aggregate>Service.main()` solo reenvía al repositorio
(medido en `production-planning-update-production-order-position-by-id.service.ts:17-25`), y el
repositorio base `DrizzleCatalystRepository`
(`packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-catalyst.repository.ts`)
no valida.

```
transporte (controller / resolver)
        |
        v
  handler CRUD  <-- @ApplySchema + @EmitEvent
        |
        +---------------------------+
        |                           |  <-- el handler de negocio entra por aqui
        v                           v
  <Op>Service.main()          <Op>Service.main()
        |                           |
        +-----------+---------------+
                    v
   DrizzleCatalystRepository.updateById()   <-- sin validacion
                    v
                Postgres
```

Consecuencia: cualquier llamante que inyecte un servicio de escritura y lo invoque directamente
persiste un valor sin validar ni normalizar, y el tipo declarado en el YAML deja de ser un contrato.

---

## 2. Método del barrido

1. `backend/src/**/*.handler.ts`, excluidos los `.spec.ts`: **667 ficheros**.
2. Sin `@ApplySchema` ni `@Sanitize` en ninguna parte del fichero: **452**.
3. De esos, los que inyectan en el constructor un `*Create*Service`, `*Update*Service` o
   `*Upsert*Service` — servicios de escritura que llevan payload de campos, a diferencia de un
   `*Delete*Service` por id, que no tiene superficie de `FieldSchema` que saltarse: **17
   candidatos**, leídos enteros y verificados uno a uno.
4. El barrido se amplió más allá de los handlers a dos categorías que escriben por servicio por
   diseño y a las que el concepto del decorador no llega: los `WorkerHost` de BullMQ y los servicios
   del flujo de token OAuth (§4.2).
5. **No** se revisaron los 435 handlers sin decorador que solo inyectan servicios de lectura
   (`*Find*`, `*Get*`, `*Paginate*` — fuera del alcance, que es la escritura) o un `*Delete*Service`
   por id.

---

## 3. Las dos causas

El inventario mezcla dos orígenes distintos, y la diferencia es la que decide la propuesta.

### Causa 1 — esquiva deliberada

`production-planning-close-production-order-position.handler.ts:36-39` documenta por qué entra por
el servicio en vez de por el handler decorado: quería evitar `@EmitEvent`, para emitir un id desnudo
en lugar del evento estándar. No quería evitar la validación. Los dos decoradores comparten método,
así que esquivar uno esquiva el otro.

### Causa 2 — nunca estuvo decorado

La plantilla de los `additionalApis` — las APIs a medida que se declaran en el YAML —
`packages/cli/src/templates/codegen/backend/additional-@app/__module_name__/application/__additional_api_action__/__additional_api_name__.handler.ts.eta`
emite un `main(payload: <Bc>Update<Mod>ByIdInput | <Bc>Update<Mod>ByIdDto)` y **no** emite
`@ApplySchema`. Tampoco lo importa, ni importa el `FieldSchema` del agregado. Solo las plantillas de
`create`, `update` y `upsert` lo emiten.

Toda API de escritura a medida nace sin validar. Esta es la causa del único hallazgo grave del
inventario, y la mayoritaria.

---

## 4. Inventario

### 4.1 Hallazgos verificados uno a uno

Todas las rutas son relativas a `backend/src/`.

| # | Fichero:línea | Campo : tipo | Valor que escribe | Riesgo |
| --- | --- | --- | --- | --- |
| 1 | `@app/production-planning/production-order-position/application/close/production-planning-close-production-order-position.handler.ts:63-71`, `:102-110` | `endDate` : `dateTime` (posición y cabecera) | `new Date().toISOString()` | bajo |
| 2 | `@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.ts:109-122` | `endAt` : `dateTime`; `typeStop` : `enum`; `observations` : `text` | `dayjs(endAt).tz(timezone).format('YYYY-MM-DD HH:mm:ss')` | medio |
| 3 | mismo fichero, `:129-139`, `:161-173` | `totalWeight`, `totalProcessedWeight`, `totalDuration` : `int` | `(position.totalWeight ?? 0) + weight` | bajo |
| 4 | `@app/production-planning/production-order-header/application/provision/production-planning-provision-production-order-header.handler.ts:71` | `status` : `enum` | constante de enum tipada, calculada en servidor | bajo |
| 5 | `@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.ts:127-143` | `startedAt` : `dateTime`; `period`, `reservedPeriod` : `char(6)` | `new Date().toISOString()`; `payload.period` (cadena del cliente, longitud sin comprobar) | medio |
| 6 | `@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts:148-157` | `cancelledAt` : `dateTime`; `reservedPeriod` : `char(6)` | `new Date().toISOString()`; `null` | bajo |
| 7 | `@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.ts:72-75` | `retriedAt` : `dateTime` | `new Date().toISOString()` | bajo |
| 8 | `@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document.handler.ts:187-198` | `documentType` : `enum`; `supplierInvoiceDate` : `date`; `supplierInvoiceAmount` : `decimal(12,2)`; `currencyCode` : `char(3)`; `documentNumber`, `supplierInvoiceNumber` : `varchar(64)` | `payload.<campo>` sin tocar, **sin guarda en línea** | **alto** |
| 9 | `.../business-partner-portal-upload-files-supplier-document-tenant.handler.ts:136-153` | los mismos campos que #8 | igual que #8 | **alto** |
| 10 | `@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:129-140` | `expiresAt` : `dateTime` (no nulable); `codeChallenge` : `varchar(128)`; `scopes` : `json` | `new Date(Date.now() + ttlSeconds * 1000)` — un objeto `Date`, no una cadena | bajo-medio |
| 11 | `@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.ts:145-155` | `x`, `y` : `smallint`; `isFavorite` : `boolean` | `x ?? null`, `y ?? null` | bajo |
| 12 | `@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.ts:41-51` | `isFavorite` : `boolean` | `true` / `!currentFavorite` | bajo |
| 13 | `@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.ts:81` | `reportId`, `accountId` : `id`; `isFavorite` : `boolean` | literal `true` | bajo |
| 14 | `@app/reporting/report/application/update-execution-cache/reporting-update-report-execution-cache.handler.ts:83-91` | `lastRunAt` : `dateTime`; `lastRowCount` : `int` | `new Date().toISOString()`, `input.rowCount` (llamada interna) | bajo |

Notas por riesgo, para leer la tabla:

- **#8 y #9 (alto).** El tipo TypeScript declarado del propio payload admite exactamente las formas
  que la validación rechaza: `supplierInvoiceDate?: Date | string | null` y
  `supplierInvoiceAmount?: number | null`. No hay ninguna guarda en el cuerpo de los dos handlers
  para esos tres campos, a diferencia de #11, que valida a mano el formato UUID, el `appId`
  duplicado y los límites de `smallint` antes de escribir. El endpoint es la subida del portal de
  proveedores: lo alcanza una cuenta externa. §5 lo mide.
- **#2 (medio).** La cadena con espacio y sin `Z` es la única forma que `sanitize()` reinterpreta
  como hora local y desplaza. Saltarse el decorador es hoy lo que **evita** ese desplazamiento, por
  casualidad y no por contrato declarado. §5 lo mide, y §10 lo registra como defecto aparte.
- **#5 (medio).** `char.type-handler.ts` exige longitud exactamente igual a `maxLength`. Nada en el
  handler comprueba `payload.period.length`, así que un `'2026-09'` de 7 caracteres llega a una
  columna `char(6)`: el fallo se traslada del 400 limpio de la aplicación al driver de Postgres.
- **#1, #3, #4, #6, #7, #10 a #14 (bajo).** El literal concreto que el código escribe hoy pasa la
  validación: son valores calculados en servidor (`new Date().toISOString()`) o ya protegidos por
  guardas en línea. El riesgo aquí no es un valor malo observable, sino que la ausencia del
  decorador es un invariante que nadie sostiene: la siguiente edición que deje de llamar a
  `.toISOString()` persiste en silencio.

### 4.2 Categorías sistémicas

No se desglosan línea a línea. El patrón es uniforme, son unas 35 llamadas de escritura en 12
ficheros, y en todas ellas el valor lo calcula el servidor, no el cliente. El desglose completo, si
alguna vez hace falta, es un barrido aparte.

**A. Flujo de emisión de token OAuth.** `@app/o-auth/flows/application/create-token/services/o-auth-create-token-{password,refresh,authorization-code}.service.ts`,
`.../impersonate-token/services/o-auth-create-impersonate-token.service.ts` y
`.../revoke-token/services/o-auth-revoke-token.service.ts` son servicios `@Injectable()` planos, no
handlers, y llaman directamente a `createAccessToken.main()`, `createRefreshToken.main()` y
`createCredential.main()`. Cada access token, refresh token y fila de credencial que emite cualquier
tipo de concesión se escribe sin `FieldSchema`. Es arquitectónico, por el patrón de handler
compuesto, no el descuido de un fichero. La superficie explotable de este flujo es el `expiresAt` de
#10.

**B. Workers BullMQ de `biller`.** `@app/biller/billing-run/application/workers/biller-{customer,cycle,invoice,pdf,remittance,sync}-worker.ts`
y `biller-worker-failure-recorder.service.ts` extienden `WorkerHost`, no un handler de Catalyst. Todo
el pipeline asíncrono de facturación escribe por `*Service.main()` sin decorador en ninguna parte de
la cadena. Valores representativos: `billedAt: new Date().toISOString()`
(`biller-customer-worker.ts:219`, `dateTime`), `generatedAt: new Date().toISOString()`
(`biller-remittance-worker.ts:75`, `dateTime`), `issuedAt: new Date().toISOString().slice(0, 10)`
(`biller-customer-worker.ts:205`, `date` — este está construido a mano para cumplir el contrato
`YYYY-MM-DD` del tipo), `retriedAt: new Date().toISOString()` (`biller-customer-worker.ts:272`).

---

## 5. Mediciones

Script desechable, fuera del repositorio. Alimenta el `sanitizeRecord` **real**
(`packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts`, la función que
ejecuta `@Sanitize`) con entradas del `FieldSchema` **real** copiadas literalmente de
`backend/src/@app/business-partner-portal/supplier-document/domain/business-partner-portal-supplier-document.field-schema.ts`,
y con los valores que el camino de #8 y #9 admite hoy.

Comando:

```
cd <worktree>
npx tsx <scratchpad>/t111-verify.ts
```

Salida, sin los avisos de npmrc:

```
===== A) Lo que @ApplySchema habria hecho con el payload esquivado =====

[control - todos los valores legales]
  in : {"documentType":"INVOICE","supplierInvoiceDate":"2026-09-17","supplierInvoiceAmount":1234.56,"currencyCode":"EUR"}
  out: {"documentType":"INVOICE","supplierInvoiceDate":"2026-09-17","supplierInvoiceAmount":1234.56,"currencyCode":"EUR"}
  errorSink: []

[el campo date recibe un instante ISO completo]
  in : {"supplierInvoiceDate":"2026-09-17T15:20:41.123Z"}
  THROWS: Bad Request Exception

[el campo date recibe un objeto Date]
  in : {"supplierInvoiceDate":"2026-09-17T15:20:41.123Z"}
  THROWS: Bad Request Exception

[decimal con escala 3 sobre decimals [12, 2]]
  in : {"supplierInvoiceAmount":1234.567}
  THROWS: Bad Request Exception

[enum con valor fuera de enumOptions]
  in : {"documentType":"NOT_A_REAL_TYPE"}
  THROWS: Bad Request Exception

[char de 4 sobre maxLength 3]
  in : {"currencyCode":"EURO"}
  THROWS: Bad Request Exception


===== B) DateTimeTypeHandler.sanitize() sobre una cadena con espacio =====
  desfase del proceso (minutos, getTimezoneOffset): -120
  "2026-09-17 18:33:17"
    validate -> ACCEPTED
    sanitize -> "2026-09-17T16:33:17.000Z"
  "2026-09-17T18:33:17Z"
    validate -> ACCEPTED
    sanitize -> "2026-09-17T18:33:17.000Z"
```

Lectura de (A): cinco valores que el camino esquivado persiste hoy tal cual, y que el camino decorado
habría devuelto como 400. Los dos primeros son la misma forma que el tipo del payload declara
legal (`Date | string | null`), así que no hacen falta valores raros: basta un cliente que envíe la
fecha con hora, como haría un `<input type="datetime-local">`.

Lectura de (B): el desplazamiento es real y no depende del hallazgo #2. Con `Z` la cadena no se
toca; sin `Z` se reinterpreta como hora local y se desplaza el desfase del servidor, aquí dos horas.
Es un defecto propio del type handler, y §10 le da tarea.

**Corrección a una medición previa.** Una primera pasada del barrido construyó las `options` a mano
y usó una lista de `enumOptions` inventada de tres valores, entre ellos un `DELIVERY_NOTE` que no
existe. La lista real de `documentType` tiene cinco: `INVOICE`, `CREDIT_NOTE`, `DEBIT_NOTE`,
`PROFORMA`, `OTHER`. El rechazo se sostiene porque `NOT_A_REAL_TYPE` está fuera de las dos listas,
pero la salida de esta sección es la del esquema real y sustituye a la anterior.

---

## 6. Procedencia del `15:20:41` de `device.deregisteredAt`

**Importación externa, no un camino del código que se salte la validación.** Confianza alta.

- El campo se declara `type: date`, nulable, en `blueprint/biller/device.aurora.yaml:121-124`, y así
  aparece en `backend/src/@app/biller/device/domain/biller-device.field-schema.ts:82-85`.
- `date.type-handler.ts` valida contra `/^(\d{4})-(\d{2})-(\d{2})$/` anclado y no declara
  `sanitize`. Un valor con hora falla siempre, en `create` y en `update`. No puede atravesar
  `@ApplySchema`.
- Los cuatro handlers de escritura de `biller/device` llevan el decorador:
  `biller-create-device.handler.ts:22`, `biller-create-devices.handler.ts:20`,
  `biller-update-device-by-id.handler.ts:22`, `biller-update-devices.handler.ts:22`.
- Ningún handler de negocio, subscriber, saga, cron, seeder, controller ni resolver escribe el campo:
  dos funciones del calculador de facturación y un worker solo lo leen. Ninguna migración ni
  procedimiento del BC `tools` inserta datos en `biller_device`; todo `.sql` que toca la tabla es DDL.
- Historia de la columna: nace `timestamp with time zone` el 2026-09-03
  (`20260903214717_add-biller-master-data-tables/migration.sql:49`) y pasa a `date` el 2026-09-16 con
  `ALTER ... SET DATA TYPE date USING (col AT TIME ZONE 'UTC')::date`
  (`20260916230702_date-columns-to-real-date/migration.sql`), que truncó la hora de toda fila
  existente. Hoy la columna es `date` y no puede contener `15:20:41`.
- Filas, por `pnpm db:query`, solo recuentos: 18 dispositivos, 7 con `deregisteredAt`. Las 18
  comparten el mismo segundo de `created_at`, `2026-09-15 22:58:17 GMT+0200` — huella de un único
  insert en lote, un día antes del endurecimiento de la columna. Las 18 filas coinciden con el
  tamaño del conjunto entregado que documenta
  `openspec/changes/archive/2026-09-04-add-biller-master-data/design.md` (D16), que mapea
  `deregisteredAt` desde `Fecha_Baja_PAN` de `Excel_datos_anonimizado_avvale.xlsx`.
  `blueprint/biller/CONTEXT.md` declara la importación del Excel fuera de alcance, y no está
  implementada en el repositorio.

Lo que no se puede probar desde aquí: el script del insert en lote del 2026-09-15 no está en el
repositorio, así que el origen literal de la cadena no se puede exhibir. Lo que sí queda probado es
su origen estructural: externo, antes de cualquier validación.

---

## 7. Alternativas para dónde debe vivir la normalización

```
transporte
    |
    v
handler CRUD  <-- @ApplySchema + @EmitEvent (hoy)   [A] la plantilla lo emite tambien en additionalApis
    |
    +-------------------------+
    |                         |  <-- el handler de negocio entra aqui
    v                         v
  <Op>Service.main()     <Op>Service.main()          [C] el saneado vive aqui
    |                         |
    +-----------+-------------+
                v
  DrizzleCatalystRepository.updateById()              [B] el saneado vive aqui
                v
             Postgres
```

### La restricción que limita a B y a C

Bajar el saneado a un punto de paso obligado no es aditivo. Si `@ApplySchema` sigue en el handler, el
saneado corre dos veces. Para un campo `password` eso son dos hashes bcrypt encadenados, y el login
deja de funcionar. Marcar el payload como «ya saneado» no lo salva: el handler de `update` construye
`dataToUpdate = Obj.diffAtomic(payload, existing)`, un objeto nuevo, y cualquier marca se pierde
justo ahí. B y C obligan a **quitar** el saneado del handler, no solo a añadirlo abajo.

### Comparación

| | Qué cierra | Coste | Qué deja abierto |
| --- | --- | --- | --- |
| **A** Plantilla del generador | La causa 2, en todo lo que se genere desde ya; lo existente, al regenerar | Una plantilla `.eta`. Sin tocar `core-back`, sin doble aplicación | Es convención, no garantía. La causa 1 sigue |
| **C** Saneado en el servicio | Los 14 hallazgos y las dos categorías. Capa de aplicación, sin inversión de capas | Quitar `Sanitize` del handler CRUD, plantilla del servicio, `core-back`, y regenerar todos los módulos | Quien inyecte el repositorio directamente |
| **B** Saneado en el repositorio | Todo camino, sin excepción | El de C, y además una `BadRequestException` lanzada desde la capa de persistencia, que contradice Hexagonal | Nada, al precio de la capa |

---

## 8. Decisión

Tomada por el responsable del tablero: **A. C y B se descartan.**

Razón registrada: A cierra la causa que produjo el único hallazgo grave, cuesta una plantilla y no
arrastra la cirugía del doble saneado. C se descarta por YAGNI (2026-09-18, T-118 archivada): ningún
incidente la respalda. El `15:20:41` vino de una importación externa (§6), los hallazgos de riesgo
alto y medio nacen de la causa 2, que A cierra, y lo que queda escribe valores calculados en
servidor sin ningún valor malo observable. Su coste es abrir `core-back`, quitar `Sanitize` de todos
los handlers CRUD y regenerar todos los módulos. Si una escritura por servicio produce un valor malo
real, se arregla ese campo en ese momento. B compra la garantía poniendo la validación en
infraestructura, y ese precio no se paga.

T-111 no implementa ninguna de las tres. Su alcance termina en este documento.

---

## 9. Lo que no se pudo medir

- **Si un objeto `Date` crudo (#10, `expiresAt`) persiste igual que la cadena que `sanitize()`
  habría producido.** La capa de type handlers no toca la base de datos; haría falta una escritura
  real contra `o_auth.authorization_code` y comparar la columna por los dos caminos. El spike es de
  solo lectura.
- **El desglose línea a línea de las categorías A y B** (§4.2). Unas 35 llamadas en 12 ficheros, con
  patrón uniforme y valores calculados en servidor. Es un barrido aparte, no algo que este spike
  deje a medias.
- **El origen literal del `15:20:41`** (§6). El script del insert en lote no está en el repositorio.

---

## 10. Seguimiento

Tareas creadas desde este documento. Todas son supervisadas: ninguna es despachable.

| Tarea | Qué hace | Milestone | Por qué no va aquí |
| --- | --- | --- | --- |
| **T-117** (A) | La plantilla de `additionalApis` emite `@ApplySchema` con el `FieldSchema` del agregado | m-12 «Integridad de la escritura» | Cambia el contrato de generación: recorre la Puerta de Artefactos Arquitectónicos en su propia sesión |
| **T-118** (C) | Archivada por YAGNI (§8) | — | — |
| **T-119** | Corrige el desplazamiento horario de `DateTimeTypeHandler.sanitize()` con cadenas sin zona (§5, bloque B) | m-10 «Taxonomía de tipos fecha» | Defecto propio del type handler, independiente de la esquiva; también en `core-back` |
| **T-120** | Archivada por YAGNI: de los 32 handlers ya generados, el decorador solo protege a #8 y #9, y rompe `biller/launch-billing-run`, cuyo payload lleva dos claves `readOnly` | — | — |

Abierto: #8 y #9 siguen sin `@ApplySchema`. Los hereda la revisión de `business-partner-portal`. Si
esos dos handlers se ajustan a mano y no se regeneran, el decorador no llega solo: se añade en esa
revisión, con `BusinessPartnerPortalSupplierDocumentFieldSchema`.
