---
bounded_contexts:
  - auditing
aggregates:
  - auditing/http-communication
last_updated: 2026-12-26
keywords:
  - monitorización HTTP
  - HTTP monitoring
  - comunicación con sistemas externos
  - outbound HTTP call
  - integración declarada
  - monitored integration
  - nivel de captura
  - capture level
  - clave de negocio
  - business key
  - enmascarado
  - masked field
  - retención
  - retention purge
  - AUDITING_HTTP_COMMUNICATION_ENABLED
paths:
  - blueprint/auditing/http-communication.module.yaml
  - backend/src/@aurora/modules/http-monitor/**
  - backend/src/@app/auditing/http-communication/**
  - backend/src/@api/auditing/http-communication/**
  - backend/src/@bridges/auditing/http-communication/**
  - backend/src/@bridges/providers/auditing-http-monitor.bridge.ts
  - backend/test/acceptance/auditing/**
  - frontend/src/app/domains/admin/apps/auditing/http-communication/**
---

# Reglas de Http-Communication

> **Glosario**:
>
> - **Registro de comunicación (`auditing/http-communication`)**: fila inmutable con una llamada HTTP saliente de una integración declarada.
> - **Integración declarada**: un cliente creado con `createHttpService` o `createFetch` del contrato `AUDITING_HTTP_MONITOR`, con su `system` y su nivel.
> - **Enmascarado**: el valor aparece como `"[masked]"` en vez de su contenido.

---

## BR-AUDITING-HTTP-COMMUNICATION-001 — Solo se registran las llamadas de una integración declarada, con el nivel que declara (metadatos o payload); sin declaración no se registra nada

| Campo      | Valor                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                             |
| Severidad  | `blocking`                                                                                           |
| Origen     | `openspec/changes/archive/2026-12-19-add-http-communication-monitoring/proposal.md`                  |
| Trigger en | cualquier consumidor que cree su cliente con `createHttpService` o `createFetch` de `AUDITING_HTTP_MONITOR` |
| Efecto en  | auditing/http-communication — una fila por llamada                                                   |

Severidad `blocking`: el nivel decide qué se guarda. Un cliente de nivel `METADATA` que guardara cabeceras o cuerpos, o un cliente sin declarar que se registrara con un `system` inventado, dejaría en un log legible por `auditing.httpCommunication.get` datos que la integración nunca autorizó.

### Enunciado

Solo se registra una llamada HTTP saliente si su cliente nace de una declaración de integración (`system` en kebab-case de hasta 63 caracteres, nivel `METADATA` o `PAYLOAD` y, opcionalmente, campos de cuerpo enmascarados). El nivel `METADATA` guarda solo sistema, método, URL, estado, duración, error e identidad; el nivel `PAYLOAD` añade cabeceras y cuerpos. Una llamada hecha con cualquier otro cliente no deja registro.

### Casos exhaustivos

| #  | Situación                                                                                                          | Resultado                                                                                                                                                       |
| -- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Llamada de un `HttpService` creado con `createHttpService(declaración)`                                            | Una fila con `system`, `captureLevel`, método en mayúsculas, URL completa (`instance.getUri`), estado y duración en milisegundos no negativa                     |
| 2  | Llamada de la función creada con `createFetch(declaración)`                                                        | Una fila con los mismos campos; el método es `GET` si ni `init` ni la `Request` lo indican                                                                      |
| 3  | Llamada hecha con un cliente que no nace de una declaración (otro `HttpService`, `axios` o `fetch` global)         | No se escribe fila: el monitor solo instrumenta las instancias que crea él mismo                                                                                |
| 4  | Integración declarada con nivel `METADATA`                                                                         | Cabeceras de petición y respuesta nulas, cuerpos nulos y tamaños nulos; el cliente `fetch` ni siquiera clona la respuesta                                       |
| 5  | Integración declarada con nivel `PAYLOAD`                                                                          | Se guardan cabeceras y cuerpos de petición y respuesta (con el enmascarado y el truncado de BR-AUDITING-HTTP-COMMUNICATION-002)                                  |
| 6  | Declaración con `system` vacío, de más de 63 caracteres o que no es kebab-case                                     | Se lanza un error al crear el cliente (arranque), nombrando el sistema; no se crea ningún cliente                                                               |
| 7  | Declaración con un nivel distinto de `METADATA` y `PAYLOAD`, o con `maskedBodyFields` que no es un array de textos | Se lanza un error al crear el cliente (arranque)                                                                                                                |
| 8  | Llamada `axios` con `responseType: 'stream'` en nivel `PAYLOAD`                                                    | Se registra la llamada sin cuerpo de respuesta (el flujo no se lee para no consumirlo)                                                                          |
| 9  | Cuerpo de petición que es un flujo, `FormData` o `Blob`                                                            | El cuerpo de petición queda nulo: no se lee porque consumiría el cuerpo del llamante                                                                            |
| 10 | Credencial pasada en la opción `auth` de `axios`                                                                   | No se guarda: la fila se construye con las cabeceras de la configuración (`config.headers`), no con la opción `auth`; ni la contraseña ni su Base64 aparecen en la fila                       |
| 11 | Integraciones declaradas hoy                                                                                       | `sap` en `PAYLOAD` (enmascara `access_token`); `microsoft-graph` en `PAYLOAD` (enmascara `client_secret`, `access_token`, `refresh_token`); `google`, `anthropic` y `openai-compatible` en `METADATA` |

### Implementa

- `backend/src/@aurora/modules/http-monitor/http-monitor-declaration.function.ts:11` — `assertHttpMonitorDeclaration` valida `system`, nivel y `maskedBodyFields`; falla donde nace el error, en el constructor del consumidor.
- `backend/src/@aurora/modules/http-monitor/http-monitor.port.ts:39` — contrato `HttpMonitorDeclaration` y `HttpMonitor` (`createHttpService`, `createFetch`, `withBusinessKey`).
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.ts:135` — `createHttpService`: instancia `axios` propia con interceptores de petición y respuesta; solo ella se registra.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.ts:173` — `createFetch`: función con la firma de `fetch`; el cuerpo de petición solo se lee en `PAYLOAD` y la respuesta solo se clona en `PAYLOAD`.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.ts:253` — `captureAxios`: cuerpos solo en `PAYLOAD`; la respuesta en flujo no se lee.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.ts:45` — `toCapturedBody`: no lee flujos, `FormData` ni `Blob`.
- `backend/src/@bridges/auditing/http-communication/adapters/http-communication-record.function.ts:81` — `buildHttpCommunicationRecord`: a nivel `METADATA` no lee cabeceras ni cuerpos (líneas 88-89 y 110-112).
- `backend/src/@app/sap-integration/infrastructure/sap-http-monitor.declaration.ts:4`, `backend/src/@config/mailbox/mailbox-http-monitor.declarations.ts:6` y `:17` — declaraciones de `sap`, `google` y `microsoft-graph`.
- `backend/src/@app/tools/anthropic/infrastructure/tools-anthropic-agent-provider.service.ts:55` y `backend/src/@app/tools/openai-compatible/infrastructure/tools-openai-compatible-agent-provider.service.ts:41` — declaraciones `METADATA` de `anthropic` y `openai-compatible`.

### Tests

- `backend/src/@aurora/modules/http-monitor/http-monitor-declaration.function.spec.ts` — `accepts %j`, `rejects %s`, `names the system in the message` (casos 6 y 7).
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.axios.spec.ts` — `records a METADATA call with system, method, full URL, status and duration`; `records PAYLOAD headers (sensitive ones masked) and the serialized bodies`; `never stores an \`auth\` credential passed through the axios option`; `rejects an invalid declaration when the client is created`.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.fetch.spec.ts` — `records a PAYLOAD call: request body, response body, headers, sizes and identity`; `defaults the method to GET and takes it from a Request input`; `does not read a FormData or stream request body`; `at METADATA level makes no clone and stores no headers or bodies`.
- `backend/test/acceptance/auditing/http-communication-monitor.e2e-spec.ts` — `writes one record per call with level, identity and business key`.
- Sin test directo: el caso 3 (cliente no declarado) se deduce de que el adaptador solo instrumenta las instancias que crea.

---

## BR-AUDITING-HTTP-COMMUNICATION-002 — Las cabeceras sensibles se guardan siempre como `[masked]`; los campos de cuerpo declarados se enmascaran antes de truncar cada cuerpo a 64 KiB, y se conservan el tamaño original y la marca de truncado

| Campo      | Valor                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                             |
| Severidad  | `blocking`                                                                                           |
| Origen     | `openspec/changes/archive/2026-12-19-add-http-communication-monitoring/proposal.md`                  |
| Trigger en | integraciones declaradas en nivel `PAYLOAD`                                                          |
| Efecto en  | auditing/http-communication — `requestHeaders`, `responseHeaders`, `requestBody`, `responseBody`, tamaños y marcas de truncado |

Severidad `blocking`: el registro es legible por quien tenga `auditing.httpCommunication.get`; una credencial o un token en claro dentro de una cabecera o de un cuerpo guardado lo expondría a un lector que nunca debió verlo, y una vez escrito en la tabla no se corrige hasta que la purga lo borre.

### Enunciado

En nivel `PAYLOAD`, las cabeceras `authorization`, `proxy-authorization`, `cookie`, `set-cookie` y `x-api-key` se guardan siempre como `[masked]`, sea cual sea su capitalización, y cada clave declarada en `maskedBodyFields` se sustituye por `[masked]` a cualquier profundidad en cuerpos JSON y `application/x-www-form-urlencoded`. El enmascarado se aplica antes de truncar cada cuerpo a 65 536 bytes de UTF-8 cortados en frontera de carácter, y el registro conserva el tamaño original y si hubo truncado. Si un cuerpo no se puede enmascarar por clave y su texto nombra un campo declarado, no se guarda: el cuerpo queda nulo, el tamaño se conserva y la marca de truncado es verdadera.

### Casos exhaustivos

| #  | Situación                                                                                                                                         | Resultado                                                                                                                              |
| -- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Cabecera `authorization`, `proxy-authorization`, `cookie`, `set-cookie` o `x-api-key`, con cualquier capitalización, en petición o respuesta     | Se guarda como `[masked]`; el nombre se guarda en minúsculas                                                                           |
| 2  | Cualquier otra cabecera                                                                                                                           | Se guarda con el nombre en minúsculas; un valor en array o repetido se une con `, `; un valor nulo o indefinido se omite               |
| 3  | Nivel `METADATA`                                                                                                                                  | Ninguna cabecera ni cuerpo se guarda ni se lee                                                                                         |
| 4  | Llamada sin respuesta (estado nulo) en nivel `PAYLOAD`                                                                                            | Las cabeceras de respuesta quedan nulas                                                                                                |
| 5  | Cuerpo JSON (o con tipo `+json`, o sin tipo que parsea como objeto o array) con una clave declarada, a cualquier profundidad o dentro de arrays   | El valor de esa clave pasa a `"[masked]"`; la coincidencia de clave es exacta y distingue mayúsculas                                  |
| 6  | Cuerpo `application/x-www-form-urlencoded` con una clave declarada                                                                                | Cada aparición de la clave se guarda con `[masked]` codificado como formulario (`%5Bmasked%5D`); el orden se conserva                   |
| 7  | Cuerpo etiquetado como formulario que empieza por `{`, `[` o `<` (el cliente lo etiquetó mal)                                                     | No se trata como formulario: si es JSON se enmascara por clave; si no, aplica el caso 10                                               |
| 8  | JSON con un valor de texto sin enmascarar que nombra un campo declarado (una nota, o JSON serializado dentro de un valor)                         | Cuerpo nulo, tamaño conservado, marca de truncado verdadera                                                                            |
| 9  | Formulario con una entrada no enmascarada cuya clave o valor decodificado nombra un campo declarado (incluida una codificación porcentual)       | Cuerpo nulo, tamaño conservado, marca de truncado verdadera; el veredicto es definitivo y no se corrige mirando el texto codificado     |
| 10 | Texto que no se puede enmascarar por clave (XML, texto plano, flujo de eventos, JSON que no parsea) y que nombra un campo declarado, en claro o tras decodificar porcentajes; o texto cuya decodificación falla | Cuerpo nulo, tamaño conservado, marca de truncado verdadera (falla cerrado)                                                            |
| 11 | El mismo texto del caso 10 que no nombra ningún campo declarado                                                                                   | Se guarda tal como se recibió                                                                                                          |
| 12 | La integración no declara campos de cuerpo                                                                                                        | No hay nada que proteger: el texto, JSON o formulario se guarda tal cual, salvo el truncado                                            |
| 13 | JSON que empieza por la marca de orden de bytes (U+FEFF)                                                                                          | La marca no impide el enmascarado por clave                                                                                            |
| 14 | JSON anidado tan hondo que no se puede recorrer                                                                                                   | Cuerpo nulo, tamaño conservado, marca de truncado verdadera                                                                            |
| 15 | Cuerpo guardado de más de 65 536 bytes de UTF-8 tras enmascarar                                                                                   | Se corta a 65 536 bytes o menos, retrocediendo hasta una frontera de carácter; `size` es el tamaño original antes de enmascarar y la marca de truncado es verdadera |
| 16 | Cuerpo guardado de 65 536 bytes o menos                                                                                                           | Se guarda completo; marca de truncado falsa; `size` es su tamaño en bytes                                                              |
| 17 | Cuerpo binario (tipo que no es texto, JSON, XML ni formulario)                                                                                    | Cuerpo nulo, `size` conservado, marca de truncado falsa                                                                                |
| 18 | Cuerpo de texto de más de 8 MiB                                                                                                                   | Nunca se guarda: cuerpo nulo, `size` conservado, marca de truncado verdadera; con `fetch` la captura deja de leer y cancela su rama al pasar de 8 MiB, y el tamaño es el mayor entre lo leído y el `Content-Length` anunciado |
| 19 | Cuerpo ausente o vacío                                                                                                                            | Cuerpo y tamaño nulos (sin cuerpo); si el cuerpo existe pero tiene 0 bytes, tamaño `0`                                                 |
| 20 | Cuerpo, cabecera, URL o error con U+0000                                                                                                          | Cada U+0000 se guarda como U+FFFD, para que el lote no falle en Postgres                                                               |

### Implementa

- `backend/src/@app/auditing/http-communication/shared/functions/http-communication-text.function.ts:4` — lista fija de cabeceras sensibles y `normalizeHeaders` (línea 23): minúsculas, unión de valores y `[masked]`.
- `backend/src/@app/auditing/http-communication/shared/functions/http-communication-text.function.ts:39` — `replaceNul`: U+0000 pasa a U+FFFD.
- `backend/src/@app/auditing/http-communication/shared/functions/http-communication-body.function.ts:177` — `processBody`: clasificar, enmascarar y después truncar; falla cerrado cuando un cuerpo no enmascarable nombra un campo declarado.
- `backend/src/@app/auditing/http-communication/shared/functions/http-communication-body.function.ts:55` — `maskJsonBody`: enmascara por clave a cualquier profundidad, quita la marca de orden de bytes y veredicto `omit` si un valor nombra un campo.
- `backend/src/@app/auditing/http-communication/shared/functions/http-communication-body.function.ts:101` — `maskFormBody`: enmascara formularios y detecta el falso formulario.
- `backend/src/@app/auditing/http-communication/shared/functions/http-communication-body.function.ts:119` — `truncateUtf8`: corte a 65 536 bytes en frontera de carácter.
- `backend/src/@app/auditing/http-communication/shared/functions/http-communication-body.function.ts:137` — `namesDeclaredFieldEncoded`: comprueba el texto y su decodificación porcentual; si no decodifica, cuenta como nombrado.
- `backend/src/@app/auditing/http-communication/shared/functions/http-communication-body.function.ts:3` — `BODY_STORED_MAX_BYTES` (64 KiB) y `BODY_CAPTURE_CEILING_BYTES` (8 MiB).
- `backend/src/@bridges/auditing/http-communication/adapters/http-communication-record.function.ts:65` — `bodyColumns` aplica `processBody` con los campos declarados; las cabeceras se normalizan en las líneas 110-112.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.ts:332` — `readBody` de `fetch`: cuenta los bytes, solo retiene texto bajo el techo y cancela la rama al superarlo.

### Tests

- `backend/src/@app/auditing/http-communication/shared/functions/http-communication-text.function.spec.ts` — `always masks %s` (casos 1 y 2), `lower-cases names and joins array values`, `replaces every U+0000 with U+FFFD, which Postgres text and jsonb accept`.
- `backend/src/@app/auditing/http-communication/shared/functions/http-communication-body.function.spec.ts` — `masks nested objects and arrays at any depth, compactly`; `masks before truncating, so a secret past the cut never leaks nor survives before it`; `truncates a large JSON body to 65,536 bytes on a character boundary`; `records the size before masking, not after`; `stores only the size of a binary body`; `never stores a text body above the 8 MiB ceiling`; `omits %s that holds a declared field name, keeping its size`; `omits a form whose unmasked key or value still names a declared field`; `omits an XML string labelled as a form when it names a declared field`; `masks %s labelled as a form through the JSON path`; `masks a JSON body that starts with a byte order mark`; `gives the omit verdict instead of throwing on deeply nested JSON`; `returns null body and size 0 for an absent body`.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.axios.spec.ts` — `records PAYLOAD headers (sensitive ones masked) and the serialized bodies`; `omits a response body that cannot be masked by key and names a declared field`; `masks a JSON string posted without a Content-Type by key`; `stores U+FFFD in place of U+0000 in every string of the record`.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.fetch.spec.ts` — `truncates a large response and keeps its original size`; `stores only the size of a binary response`; `stops reading and cancels its branch once a text body passes the ceiling, while the caller still reads it all`; `uses Content-Length as the size of an oversized body when the server announced it`.
- `backend/test/acceptance/auditing/http-communication-monitor.e2e-spec.ts` — `masks the authorization header and the declared body fields, and keeps sizes`.

---

## BR-AUDITING-HTTP-COMMUNICATION-003 — Un fallo al capturar o escribir el registro nunca rompe ni retrasa la llamada real; una llamada sin contexto de petición no se registra y deja un aviso en el log

| Campo      | Valor                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                             |
| Severidad  | `blocking`                                                                                           |
| Origen     | `openspec/changes/archive/2026-12-19-add-http-communication-monitoring/proposal.md`                  |
| Trigger en | integraciones declaradas (`createHttpService`, `createFetch`)                                        |
| Efecto en  | auditing/http-communication — cola de escritura y lotes de inserción                                 |

Severidad `blocking`: el registro es de mejor esfuerzo y las integraciones (SAP, correo, modelos de IA) son el negocio. Que la monitorización rompa o retrase una llamada real, o agote el pool de conexiones esperando su propio registro, convertiría un log en una causa de caída.

### Enunciado

La captura y la escritura del registro se ejecutan fuera de la llamada real: un fallo de captura o de escritura se registra en el log de la aplicación y nunca se lanza al llamante, y el llamante no espera a que el registro se persista. Las filas se acumulan en una cola acotada que se vuelca por lotes; si la cola está llena se descartan registros y se avisa. Una llamada hecha sin contexto de petición abierto se realiza con normalidad, no se registra y deja un aviso que nombra el sistema, sin inventar una identidad.

### Casos exhaustivos

| #  | Situación                                                                                                                                          | Resultado                                                                                                                                              |
| -- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1  | Lanza una excepción cualquier bloque de captura (leer identidad, serializar, enmascarar, construir la fila)                                        | Se registra un error `HTTP capture failed for system '<system>'` con el mensaje; el llamante recibe el mismo resultado o el mismo error que sin monitor |
| 2  | Llamada `axios` correcta o con error                                                                                                               | El llamante recibe la respuesta o el error antes de que se construya la fila: la captura se difiere con `setImmediate`                                  |
| 3  | Llamada `axios` que falla (con o sin respuesta) y la captura también lanza                                                                         | El llamante recibe el error original de la llamada, no el de la captura                                                                                |
| 4  | Llamada `fetch` en nivel `PAYLOAD`                                                                                                                 | El llamante recibe la `Response` original sin consumir; la lectura de un clon y la escritura de la fila van aparte y la duración termina cuando acaba el cuerpo |
| 5  | Llamada `fetch` en nivel `METADATA`                                                                                                                | No se clona la respuesta; la fila se escribe al llegar las cabeceras                                                                                   |
| 6  | Llamada que falla sin respuesta (error de conexión)                                                                                                | Se registra con estado nulo y el mensaje de error; el llamante recibe el mismo error                                                                   |
| 7  | Llamada sin contexto de petición abierto (`RequestContextNotOpenError`)                                                                            | La llamada devuelve su resultado normal, no se escribe fila y se registra un aviso que nombra el sistema entre comillas; no se inventa identidad        |
| 8  | Llamada con contexto abierto                                                                                                                       | La identidad (actor, impersonador, tenants, correlación) se lee al empezar la llamada, en la cadena asíncrona del llamante                              |
| 9  | La fila llega al recorder                                                                                                                          | `record` es síncrono y no lanza nunca: se encola; un fallo al encolar se registra como error                                                           |
| 10 | La cola alcanza 100 filas, o pasan 2 segundos                                                                                                      | Se vuelca en trozos de 100 filas, una sentencia por trozo y de forma secuencial; solo hay un volcado a la vez, y quien lo pide mientras corre se une a él |
| 11 | La cola tiene 5 000 filas, o los cuerpos pendientes superarían 32 MiB                                                                              | La fila nueva se descarta sin afectar a la llamada; en el siguiente volcado se avisa con el número de descartadas                                       |
| 12 | Falla la inserción de un trozo                                                                                                                     | Se registra un error con el número de filas y, si existen, el `code`, `constraint`, `column` y `table` del driver; nunca la sentencia ni sus parámetros; el trozo se descarta (no se reintenta) y los siguientes se insertan |
| 13 | Cierre de la aplicación con `app.close()`                                                                                                          | Se detiene el temporizador, se espera el volcado en curso y se vuelcan las filas pendientes antes de cerrar la conexión                                 |
| 14 | Parada con SIGTERM sin los ganchos de cierre de Nest                                                                                               | Pueden perderse las filas acumuladas desde el último volcado, como mucho un intervalo (2 s)                                                            |
| 15 | La fila contiene U+0000 en URL, error, cuerpos, cabeceras, actor, correlación o clave de negocio                                                   | Cada U+0000 se guarda como U+FFFD para que el lote que contiene la fila no falle                                                                        |

### Implementa

- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.ts:387` — `guardValue`: el único lugar donde se traga un fallo de captura (se registra, no se lanza).
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.ts:378` — `detach`: la captura de `axios` se difiere con `setImmediate`.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.ts:139` — interceptores de `axios`: la identidad se lee en el de petición y el de error devuelve `Promise.reject(error)` tras diferir la captura.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.ts:176` — `createFetch`: una captura que falla devuelve el `fetch` real; la respuesta se clona y su lectura (`captureFetchResponse`, línea 295) va desacoplada.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.ts:230` — `begin`: sin contexto de petición avisa `HTTP call of system '<system>' not recorded: no request context open` y devuelve `undefined`.
- `backend/src/@app/auditing/http-communication/shared/services/auditing-http-communication-recorder.service.ts:58` — `record`: cola acotada (`RECORDER_MAX_BUFFERED_RECORDS` 5 000, `RECORDER_MAX_BUFFERED_BYTES` 32 MiB, líneas 17-21), descarte contado.
- `backend/src/@app/auditing/http-communication/shared/services/auditing-http-communication-recorder.service.ts:84` — `run`: aviso de descartadas, trozos de 100 y error sin datos del registro; `safeDriverFields` (línea 113) limita lo que se loguea.
- `backend/src/@app/auditing/http-communication/shared/services/auditing-http-communication-recorder.service.ts:46` — `onModuleInit` (temporizador de 2 s) y `beforeApplicationShutdown` (línea 51): volcado final.
- `backend/src/@bridges/auditing/http-communication/adapters/http-communication-record.function.ts:97` — `replaceNul` y `cutToLength` aplicados a la URL, el error y los identificadores.

### Tests

- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.axios.spec.ts` — `a throw inside the capture is logged and never reaches the caller`; `a throw inside the capture does not hide the original error of a failed call`; `the caller gets the response before the record is built`; `the caller of a failed call gets the error before the record is built`; `with no request context the call succeeds, nothing is recorded and one warn names the system`; `records a status-less failure with a null status and the error, and re-throws the same error`; `measures the duration up to the response, not up to the detached capture`.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor.adapter.fetch.spec.ts` — `returns the original Response, unconsumed, before the capture reads its clone`; `a throw inside the capture never reaches the caller`; `with no request context the call succeeds and nothing is recorded`; `re-throws a rejection unchanged and records a null status with the error`; `still writes the record when the caller never reads an oversized body`.
- `backend/src/@app/auditing/http-communication/shared/services/auditing-http-communication-recorder.service.spec.ts` — `record is synchronous: nothing is written until a flush runs`; `record never throws, even for a malformed record`; `flushes what is buffered every interval`; `flushes as soon as the threshold is reached, without waiting for the interval`; `inserts in chunks, one statement each, sequentially`; `runs a single flush at a time: a second request while one is in flight inserts nothing`; `drops records beyond the record bound and warns once per flush with the count`; `drops a record when the buffered bodies would exceed the byte bound`; `logs a failed insert, drops that chunk and keeps inserting the next ones`; `logs the count and the driver code of a failed insert, never the query or its parameters`; `beforeApplicationShutdown stops the timer and flushes what is pending`; `shutdown waits for a flush already in flight and then flushes the rest`.

---

## BR-AUDITING-HTTP-COMMUNICATION-004 — El registro de comunicaciones es inmutable: la API solo lee, y solo la purga por retención (`auditing.httpCommunication.retentionDays`) borra; un valor ausente o inválido no borra nada

| Campo      | Valor                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                             |
| Severidad  | `blocking`                                                                                           |
| Origen     | `openspec/changes/archive/2026-12-19-add-http-communication-monitoring/proposal.md`                  |
| Trigger en | API REST y GraphQL de auditing/http-communication; tarea programada diaria de retención              |
| Efecto en  | auditing/http-communication — filas y borrado definitivo                                             |

Severidad `blocking`: si una operación de escritura de la API pudiera alterar o borrar filas, el registro dejaría de servir como evidencia de lo que se envió a un sistema externo; una retención mal leída que borrara por defecto destruiría el historial, y una que no se ejecutara haría crecer la tabla sin límite.

### Enunciado

El módulo `auditing/http-communication` solo expone lecturas (buscar por id, buscar, obtener, paginar y contar) por REST y GraphQL, exige el permiso `auditing.httpCommunication.get` y no filtra por tenants del llamante; no existe ninguna operación de creación, actualización ni borrado en la API ni en la interfaz. La única eliminación es la purga diaria, que borra de forma definitiva las filas más antiguas que `auditing.httpCommunication.retentionDays` (30 por defecto, independiente de `auditing.retentionDays`); si el valor no es un entero de 1 o más, no se borra nada y se avisa.

### Casos exhaustivos

| #  | Situación                                                                                                                                 | Resultado                                                                                                                                  |
| -- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1  | Consulta GraphQL de lectura (`auditingFindHttpCommunicationById`, `auditingFindHttpCommunication`, `auditingGetHttpCommunications`, `auditingPaginateHttpCommunications`, `auditingCountHttpCommunication`) con `auditing.httpCommunication.get` | Se resuelve                                                                                                                                |
| 2  | Cualquier mutación GraphQL de creación, inserción, actualización, upsert o borrado del módulo                                              | No existe en el esquema: error de campo desconocido, incluso para quien tenga permisos de escritura                                         |
| 3  | Ruta REST de creación, actualización, upsert o borrado de `auditing/http-communication` (`POST create`, `PUT update`, `PUT upsert`, `DELETE`) | La ruta no existe: 404                                                                                                                     |
| 4  | Lectura sin el permiso `auditing.httpCommunication.get`                                                                                    | 403 y ninguna fila                                                                                                                         |
| 5  | Lectura con el permiso de una fila escrita por un actor de sistema sin tenants                                                             | La fila aparece: las lecturas no se acotan por los tenants del llamante (`hasTenant: false`)                                                |
| 6  | El esquema de la tabla                                                                                                                     | No tiene `updated_at` ni `deleted_at`, ni columnas de reprocesado, reintentos, etiquetas, evento o comunicación original                    |
| 7  | La tarea de retención se dispara                                                                                                           | Corre cada día a las 04:30 UTC con el nombre `auditing-http-communication-retention`, bajo un contexto de sistema declarado                  |
| 8  | Primer arranque sin la clave `auditing.httpCommunication.retentionDays`                                                                    | Se siembra con tipo `NUMBER` y valor `30`                                                                                                   |
| 9  | Reinicio con un valor que un operador cambió                                                                                               | El valor se conserva: el sembrado nunca actualiza `value` en conflicto                                                                      |
| 10 | Valor entero de 1 o más                                                                                                                    | Se borran las filas con `created_at` anterior a ahora menos esos días, y se conservan las posteriores; la referencia es el instante de escritura, no `startedAt` |
| 11 | Hay más de 5 000 filas caducadas                                                                                                           | Se borra por lotes de 5 000 ids elegidos dentro de la base de datos, sin cargar filas en la aplicación y sin `RETURNING`, hasta que un lote sea menor                |
| 12 | Cada lote                                                                                                                                  | Es una transacción corta que toma `pg_try_advisory_xact_lock` con un identificador propio, distinto del de la retención de data-change     |
| 13 | Otra instancia tiene el candado                                                                                                            | Esta instancia no borra nada y termina sin error                                                                                           |
| 14 | Valor ausente, clave inactiva, no numérico (incluido un texto como `'30'`), no entero, `0`, negativo, `NaN` o infinito                     | No se abre ninguna transacción, no se borra nada, la purga devuelve `null` y se registra un aviso que nombra `auditing.httpCommunication.retentionDays` |
| 15 | La clave se lee                                                                                                                            | En cada ejecución, antes de abrir ninguna transacción, y es la propia de las comunicaciones, no `auditing.retentionDays`                    |

### Implementa

- `blueprint/auditing/http-communication.module.yaml:189` — `excludedOperations`: `create`, `createBatch`, `delete`, `deleteById`, `update`, `updateById`, `updateAndIncrement`, `upsert` y otras; el módulo se genera solo con lecturas. `hasTenant: false` en la línea 7.
- `backend/src/@api/auditing/http-communication/resolvers/auditing-paginate-http-communications.resolver.ts:12` — `@Auth('auditing.httpCommunication.get')`; el mismo permiso en los otros cuatro resolvers y en los cinco controladores de `backend/src/@api/auditing/http-communication/controllers/`.
- `backend/src/@app/auditing/auditing.seed.ts:40` — permisos `auditing.httpCommunication.access` y `.get` (líneas 40-53) y la clave `auditing.httpCommunication.retentionDays` con valor `30` (línea 70).
- `backend/src/@api/auditing/auditing.seeder.ts:17` — `onApplicationBootstrap`: siembra con `conflictUpdateFields` sin `value`.
- `backend/src/@app/auditing/http-communication/shared/services/auditing-http-communication-retention.service.ts:44` — `purge`: `@Cron('30 4 * * *', { timeZone: 'UTC' })`, valida el valor y avisa si no es un entero de 1 o más.
- `backend/src/@app/auditing/http-communication/shared/services/auditing-http-communication-retention.service.ts:17` — `HTTP_COMMUNICATION_RETENTION_LOCK_ID`.
- `backend/src/@app/auditing/shared/functions/auditing-purge-expired.function.ts:53` — `purgeExpiredRecords`: borrado por lotes con candado de asesoramiento (`pg_try_advisory_xact_lock`, línea 74) y `DELETE ... WHERE id IN (SELECT ... LIMIT 5000)` (línea 34).
- `backend/src/@api/auditing/auditing.module.ts:46` — registro de los resolvers de lectura y del servicio de retención; el módulo no registra controladores ni resolvers de escritura.

### Tests

- `backend/test/acceptance/auditing/http-communication-read-only.e2e-spec.ts` — `GraphQL has no %s mutation, even for a holder of write permissions`; `REST has no %s %s route`; `refuses a read without auditing.httpCommunication.get (403)`; `shows a system record to a reader with the permission`; `holds no column reserved for reprocessing, retries, tags or a systems catalog`; `indexes the business key, (system, started_at) and created_at (purge)`.
- `backend/test/acceptance/auditing/http-communication-retention.e2e-spec.ts` — `seeds the key as NUMBER 30 and keeps an operator value across a reboot of the seeder`; `purges the records older than the retention and keeps the newer ones`.
- `backend/src/@app/auditing/http-communication/shared/services/auditing-http-communication-retention.service.spec.ts` — `runs daily at 04:30 UTC under its own name`; `runs under the declared system context`; `deletes nothing and warns naming the key when the value is %s`; `reads its own key, not the data-change one, before opening any transaction`; `stops without deleting when another instance holds the lock`; `deletes in batches until a batch is smaller than the batch size`; `takes its own advisory lock, distinct from the data-change one`; `deletes from the communication table with the cutoff and batch size bound, never RETURNING`.
- `backend/src/@api/auditing/auditing.seeder.spec.ts` — `seeds the retention key-value through the tools port, keyed by id`; `never updates \`value\` on conflict, so a retention an operator set survives every boot`; `seeds inside a system request context declared as auditing.seeder`.

---

## BR-AUDITING-HTTP-COMMUNICATION-005 — La monitorización solo se desactiva desde el servidor con `AUDITING_HTTP_COMMUNICATION_ENABLED=false`, leída al arrancar: las llamadas se hacen igual y no se registra ninguna; la purga sigue ejecutándose

| Campo      | Valor                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                             |
| Severidad  | `blocking`                                                                                           |
| Origen     | `openspec/changes/archive/2026-12-19-add-http-communication-monitoring/proposal.md`                  |
| Trigger en | arranque del backend (variable de entorno `AUDITING_HTTP_COMMUNICATION_ENABLED`)                                 |
| Efecto en  | auditing/http-communication — adaptador enlazado a `AUDITING_HTTP_MONITOR`                           |

Severidad `blocking`: una monitorización que se apaga en silencio por un valor mal escrito, o desde una pantalla, deja un hueco en la traza sin que nadie lo vea; por eso un valor desconocido aborta el arranque en vez de interpretarse.

### Enunciado

El backend lee `AUDITING_HTTP_COMMUNICATION_ENABLED` una sola vez al arrancar: ausente o `true` activa el registro, `false` lo desactiva y deja un aviso en el arranque, y cualquier otro valor aborta el arranque nombrando la variable y el valor. Con la monitorización desactivada los clientes monitorizados siguen haciendo la llamada real y no escriben nada; el interruptor no afecta a la auditoría de cambios ni a la purga por retención, que sigue borrando lo ya escrito.

### Casos exhaustivos

| #  | Situación                                                                                                       | Resultado                                                                                                                                             |
| -- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Variable ausente o `true`                                                                                       | Se enlaza el adaptador que registra                                                                                                                   |
| 2  | Variable `false`                                                                                                | Se enlaza el adaptador desactivado y se registra un aviso: `HTTP monitoring is disabled by AUDITING_HTTP_COMMUNICATION_ENABLED=false: no communication record is written` |
| 3  | Variable con cualquier otro valor (`yes`, vacía, `TRUE`, `1`)                                                   | El arranque falla con un error que nombra `AUDITING_HTTP_COMMUNICATION_ENABLED` y el valor recibido                                                                |
| 4  | Monitorización desactivada y una integración hace una llamada                                                   | La llamada real se hace con un `HttpService` o `fetch` planos y devuelve su resultado normal; no se escribe ninguna fila                               |
| 5  | Monitorización desactivada y `withBusinessKey(clave, fn)`                                                       | Solo ejecuta `fn` y devuelve su resultado                                                                                                             |
| 6  | Monitorización desactivada y una declaración inválida                                                           | Sigue lanzando el error al crear el cliente, para que un fallo de escritura no espere a que se active                                                  |
| 7  | Cambio del valor de la variable con la aplicación en marcha                                                     | No tiene efecto: la decisión se toma una vez, al construir el proveedor; no hay pantalla ni API para cambiarla                                         |
| 8  | Monitorización desactivada y llega la hora de la purga                                                          | La purga corre igual y borra las filas caducadas escritas antes del apagado                                                                            |
| 9  | Monitorización desactivada y `AUDITING_DATA_CHANGE_ENABLED` ausente                                                         | La auditoría de cambios (data-change) sigue escribiendo: la variable no interviene en ella                                                             |

### Implementa

- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-communication-enabled.function.ts:8` — `parseAuditingHttpCommunicationEnabled`: `undefined` o `'true'` es verdadero, `'false'` es falso, otro valor lanza.
- `backend/src/@bridges/providers/auditing-http-monitor.bridge.ts:14` — `createAuditingHttpMonitor`: elige el adaptador una vez, con el aviso de arranque; `auditingHttpMonitorBridge` (línea 24) lo enlaza a `AUDITING_HTTP_MONITOR`.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor-disabled.adapter.ts:14` — adaptador desactivado: valida la declaración, hace la llamada real y no registra.
- `backend/src/@app/auditing/http-communication/shared/services/auditing-http-communication-retention.service.ts:19` — la purga no depende del monitor y corre con el interruptor apagado.

### Tests

- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-communication-enabled.function.spec.ts` — `maps %s to %s`; `throws naming the variable and the value for %j`.
- `backend/src/@bridges/providers/auditing-http-monitor.bridge.spec.ts` — `binds the recording adapter when the variable is %s`; `binds the disabled adapter and logs exactly one warning when the variable is false`; `fails the boot on an invalid value`.
- `backend/src/@bridges/auditing/http-communication/adapters/auditing-http-monitor-disabled.adapter.spec.ts` — `createHttpService returns a plain HttpService that makes the real call`; `createFetch performs the real fetch`; `withBusinessKey just runs the function`; `still validates declarations, so a typo does not wait for the switch to be turned on`.
- `backend/test/acceptance/auditing/http-communication-monitor.e2e-spec.ts` — `makes the real calls and writes no record` (describe `AUDITING_HTTP_COMMUNICATION_ENABLED=false`).
- `backend/test/acceptance/auditing/http-communication-retention.e2e-spec.ts` — `describe.each` con `AUDITING_HTTP_COMMUNICATION_ENABLED=false`: `purges the records older than the retention and keeps the newer ones` (caso 8).
- `backend/src/@bridges/providers/auditing-data-change-writer.bridge.spec.ts` — `stays on the real adapter when only HTTP monitoring is switched off` (caso 9); `backend/src/@bridges/providers/auditing-http-monitor.bridge.spec.ts` — `stays on the recording adapter when only data-change auditing is switched off` (la independencia inversa).
