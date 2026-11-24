---
bounded_contexts:
  - tools
aggregates:
  - tools/assistant-usage
last_updated: 2026-11-24
keywords:
  - uso del asistente
  - assistant usage
  - registro de tokens
  - token ledger
  - cuota
  - quota
  - tope global
  - global cap
  - límite de la cuenta
  - account limit
  - acciones guiadas
  - guided actions
  - proveedor
  - provider
paths:
  - blueprint/tools/assistant-usage.module.yaml
  - backend/src/@app/tools/assistant-usage/**
  - backend/src/@api/tools/assistant-usage/**
  - backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.ts
  - frontend/src/app/domains/admin/apps/tools/assistant/**
  - frontend/src/@aurora/modules/assisted-form/**
  - frontend/src/@aurora/modules/guided-action/**
  - scripts/manual/compile.ts
---

# Reglas de Uso del asistente

> **Glosario**:
>
> - **Libro de uso (`tools/assistant-usage`)**: una fila por `(accountId, period)` con los tokens de entrada y salida gastados en el mes (UTC, `YYYY-MM`). Nadie lo escribe por API: solo lo escribe la comprobación de cuota al registrar una llamada.
> - **Llamada al proveedor**: una pregunta que llega al modelo del proveedor y gasta tokens, se responda o no.
> - **Veredicto de cuota**: resultado de `check`, evaluado en este orden: `DISABLED`, `GLOBAL_CAP`, `ACCOUNT_LIMIT`, `ALLOWED`.
> - **Acción guiada**: acción que una pantalla declara en `blueprint/<bc>/actions.yaml` (abrir la pantalla, abrir su formulario de alta, lanzar su recorrido).

---

## BR-TOOLS-ASSISTANT-USAGE-001 — Toda llamada al proveedor registra los tokens que este reporta; con el límite o el tope alcanzados no se llama

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | openspec/changes/archive/2026-11-03-add-help-center-assistant/proposal.md                               |
| Trigger en | tools/assistant-usage-policy (límite efectivo de la cuenta)                                             |

### Enunciado

Toda llamada al proveedor consume los tokens que reporta y los registra en el libro de uso de la cuenta del token, también cuando la respuesta rechaza la pregunta o la declara fuera de alcance. Si la cuenta ha alcanzado su límite mensual o se ha alcanzado el tope global, la pregunta se rechaza antes de llamar al proveedor y no se registra nada.

### Casos exhaustivos

| #  | Situación                                                                                      | Resultado                                                                                                                  |
| -- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1  | El asistente está apagado (`tools.assistant.isEnabled` distinto de `true`)                     | `DISABLED`: se rechaza antes del proveedor; no se lee el manual, no se registra uso ni se guarda turno                     |
| 2  | El total del mes (entrada + salida) de todas las cuentas alcanza el tope global                | `GLOBAL_CAP`: se rechaza antes del proveedor; el tope se evalúa antes que el límite de la cuenta                           |
| 3  | El tope global es `null`                                                                       | Sin tope global: no se consulta el total del mes                                                                           |
| 4  | El total del mes de la cuenta alcanza su límite efectivo                                       | `ACCOUNT_LIMIT`: se rechaza antes del proveedor                                                                            |
| 5  | Tope o límite igual a 0                                                                        | Bloquea desde el primer token                                                                                              |
| 6  | Por debajo del tope y del límite (o sin ellos)                                                 | `ALLOWED`: se llama al proveedor                                                                                           |
| 7  | El proveedor responde con una respuesta normal                                                 | Se suman sus tokens de entrada y salida a la fila `(cuenta, mes)`                                                          |
| 8  | El proveedor responde y la respuesta declina la pregunta o la da por no cubierta (`NOT_FOUND`) | Se registran sus tokens igual que en el caso 7                                                                             |
| 9  | El proveedor falla con un error que informa de los tokens ya gastados                          | Se registran esos tokens, no se guarda turno y se devuelve error de proveedor                                              |
| 10 | El proveedor falla sin informar de tokens                                                      | No se registra nada (no se puede saber qué se gastó), no se guarda turno y se devuelve error de proveedor                  |
| 11 | La llamada al proveedor funcionó pero el turno no se pudo guardar                              | Los tokens ya están registrados (el registro precede al guardado) y se devuelve error de turno no guardado                 |
| 12 | Primera llamada de la cuenta en un mes nuevo                                                   | Se crea la fila del mes; nada se reinicia                                                                                  |
| 13 | Dos llamadas concurrentes de la misma cuenta                                                   | Ambas se cuentan (incremento atómico); la comprobación no reserva, así que el exceso máximo es una llamada por petición concurrente |
| 14 | La cuenta que se registra                                                                      | Siempre la del token; ningún dato del cliente la nombra                                                                    |

### Implementa

- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.ts:49-67` — `check`: orden interruptor, tope global, límite de la cuenta (casos 1-6).
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.ts:75-80` — `record`: incremento atómico del mes en curso (casos 7, 8, 12, 13).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:185-194` — `assertAllowed`: traduce el veredicto en rechazo antes de leer el manual y de llamar al proveedor (casos 1, 2, 4).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:125` — registra los tokens de toda respuesta del proveedor, sea cual sea su cobertura, antes de guardar el turno (casos 7, 8, 11, 14).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:211-234` — `askModel`: solo un error que lleva uso registra tokens (casos 9, 10).

### Tests

- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'is DISABLED when the switch is %s, without reading consumption'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'is GLOBAL_CAP when input plus output of the month reaches the cap'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'does not check the global total when the cap is null'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'a cap of 0 blocks from the first token'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'wins over the account limit when both are reached'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'sums the current UTC month only'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'is ACCOUNT_LIMIT when the account reaches the effective limit'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'adds the tokens to the account and the current UTC month'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'refuses %s with its translated message and never reaches the model'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'records the tokens of the call for the account'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'records the tokens also when the answer declines the question'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'records nothing and stores nothing on a provider error without usage'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'records the tokens of a provider error that carries usage, and stores no turn'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-POLICY-001** — define el límite efectivo de la cuenta que esta regla aplica.

---

## BR-TOOLS-ASSISTANT-USAGE-002 — El asistente solo ofrece acciones declaradas por la pantalla, a pantallas que la cuenta puede abrir, y nunca envía ni guarda un formulario

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | openspec/changes/archive/2026-11-03-add-help-center-assistant/proposal.md                               |

### Enunciado

El asistente solo puede ofrecer acciones que una pantalla ha declarado en `actions.yaml`, y solo las de pantallas que la cuenta tiene permiso de abrir; una elección del modelo fuera de ese conjunto se descarta y la respuesta se devuelve igualmente. Ejecutar una acción como máximo navega, abre el formulario de alta y lanza el recorrido: nunca envía ni guarda un formulario.

### Casos exhaustivos

| #  | Situación                                                                                     | Resultado                                                                                                                  |
| -- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1  | La pantalla no declara acciones                                                               | La sección no aporta ninguna acción; el framework no las infiere de rutas, formularios ni recorridos                       |
| 2  | La acción declarada es de una pantalla cuyo permiso la cuenta no tiene                        | No se envía al modelo y no se ofrece                                                                                       |
| 3  | La acción declarada es de un capítulo general (sin permiso) o de una pantalla con permiso concedido | Se envía al modelo y puede ofrecerse                                                                                  |
| 4  | El modelo elige un identificador de acción que no se le envió                                 | Se descarta; la respuesta se devuelve con el resto                                                                         |
| 5  | El modelo elige la misma acción varias veces                                                  | Se ofrece una sola vez                                                                                                     |
| 6  | El modelo nombra un recorrido distinto del que declara la acción                              | Se ignora lo que dice el modelo: rige el recorrido declarado, o ninguno si no declara                                      |
| 7  | La cuenta ejecuta una acción de tipo `open`                                                   | Navega a la ruta declarada                                                                                                 |
| 8  | La cuenta ejecuta una acción de tipo `create`                                                 | Navega y pulsa el control de alta de la lista para abrir el formulario vacío; no se guarda nada hasta que el usuario lo hace |
| 9  | La cuenta elige la guía de una acción con recorrido declarado                                 | Además de navegar, arranca el recorrido declarado                                                                          |
| 10 | La cuenta ejecuta una acción sin elegir la guía                                               | Navega (y abre el formulario si es `create`) sin arrancar ningún recorrido                                                 |
| 11 | Cualquier ejecución                                                                           | La única mutación que se envía es el informe del turno (telemetría); ninguna escritura de negocio                          |

### Implementa

- `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.ts:47-49` — cada sección lleva solo las acciones cuyo permiso tiene la cuenta (casos 2, 3).
- `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.ts:64` y `:72` — una sección o un destino de enlace sin permiso no se lee, y con ella desaparecen sus acciones (caso 2).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:107-109` — solo las acciones de las secciones leídas, por identificador, entran en el conjunto ofrecido (casos 1-3).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:129-131` — la elección del modelo se resuelve contra el conjunto ofrecido; lo desconocido y los repetidos se descartan (casos 4, 5).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:158-164` — el recorrido devuelto es el de la declaración, no el del modelo (caso 6).
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.ts:49-59` — `run`: navega, abre el alta si es `create` y arranca el recorrido solo cuando el llamador lo pide; no envía ninguna petición (casos 7-10).
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.ts:69-75` — `openCreation`: activa el control de alta de la lista; no envía ni guarda (caso 8).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:233-254` — `runAction`: delega en el ejecutor del framework y envía los dos informes del turno, el de acción abierta y el de recorrido completado (caso 11).

### Tests

- `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.spec.ts:'returns with each section the actions of its chapter whose permission the principal holds'`
- `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.spec.ts:'returns the actions of every permission the principal holds, in declaration order'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'sends the sections and the allowed actions the reader returned, once each'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'drops chosen actions that were never offered, and repeated ones'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'never offers an action the reader filtered out for the principal'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'gives a null tour to an action that declares none'`
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.spec.ts:'starts no tour unless the caller asks for it'`
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.spec.ts:'sends no mutation and no query, whatever the action and options'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'reports the opened action on the turn only when the runner resolves true'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'sends no mutation other than the two reports when running an action'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-001** — comparte el handler de la pregunta; esta regla acota lo que se ofrece, aquella lo que se gasta.

---

### Derogación

Derogada el 2026-11-11 a partir del cambio archivado `openspec/changes/archive/2026-11-11-add-guided-action-prefill/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-TOOLS-ASSISTANT-USAGE-003 — El asistente envía al modelo, como contexto, solo la pregunta y la respuesta de los últimos turnos de la conversación

| Campo     | Valor                                                                           |
| --------- | ------------------------------------------------------------------------------- |
| Estado    | `active`                                                                        |
| Severidad | `blocking`                                                                      |
| Origen    | `openspec/changes/archive/2026-11-10-assistant-conversation-memory/proposal.md` |

### Enunciado

Antes de la pregunta actual, el asistente envía al modelo la pregunta y la respuesta de los últimos
5 turnos (`MAX_ASSISTANT_PREVIOUS_TURNS`) de la misma conversación, del más antiguo al más reciente.
Los turnos se leen siempre filtrados por la cuenta del token (nunca la del payload) y por el
`conversationId`; la ventana no se resume ni se compacta.

### Casos exhaustivos

| #   | Situación                                           | Resultado                                                            |
| --- | --------------------------------------------------- | -------------------------------------------------------------------- |
| 1   | Primera pregunta de un `conversationId` nuevo       | El modelo no recibe turnos previos                                   |
| 2   | Pregunta de seguimiento con un turno guardado       | El modelo recibe ese turno (pregunta y respuesta) antes de la actual |
| 3   | La conversación tiene más de 5 turnos guardados     | Solo los 5 últimos, del más antiguo al más reciente                  |
| 4   | `conversationId` cuyos turnos son de otra cuenta    | Ningún turno; el modelo no recibe contexto previo                    |
| 5   | La cuenta tiene turnos en otras conversaciones      | Solo entran los turnos del `conversationId` actual                   |
| 6   | Un turno guardado tiene secciones, citas o acciones | Solo se envían su pregunta y su respuesta                            |
| 7   | El job de retención borró un turno                  | El turno sale de la ventana                                          |

### Implementa

- `backend/src/@app/tools/assistant-conversation/application/get-window/tools-get-assistant-conversation-window.service.ts:26` — filtra por cuenta y conversación, ordena por `rowId` descendente y limita a `size`.
- `backend/src/@app/tools/assistant-conversation/application/get-window/tools-get-assistant-conversation-window.service.ts:32` — reduce cada fila a pregunta y respuesta y la devuelve del más antiguo al más reciente.
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:46` — `MAX_ASSISTANT_PREVIOUS_TURNS = 5`.
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:119` — lee la ventana con la cuenta del token (`principal.accountId`).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:213` — `readPreviousTurns`.
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.ts:38-41` — envía cada turno como un par usuario/asistente antes del mensaje actual.

### Tests

- `backend/src/@app/tools/assistant-conversation/application/get-window/tools-get-assistant-conversation-window.service.spec.ts:'filters by the given account and conversation and asks for the newest `size` rows'`
- `backend/src/@app/tools/assistant-conversation/application/get-window/tools-get-assistant-conversation-window.service.spec.ts:'returns the rows oldest first, reduced to question and answer'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'reads the window of the token account and the payload conversation, and sends its turns'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'sends each turn as a user and assistant pair before the current message, in order'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'keeps the system prompt first and identical whatever the turns'`
- `backend/test/acceptance/tools/assistant-ask.e2e-spec.ts:'sends no previous turns on the first question and the first turn on the second'`
- `backend/test/acceptance/tools/assistant-ask.e2e-spec.ts:'sends only the last turns, oldest first, when more are stored'`
- `backend/test/acceptance/tools/assistant-ask.e2e-spec.ts:'leaves out the turns of another conversation of the same account'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-CONVERSATION-001** — gobierna la API de lectura de turnos; esta lectura interna queda acotada por la cuenta del token.
- **BR-TOOLS-ASSISTANT-USAGE-002** — comparte el handler; aquella acota las acciones ofrecidas, esta el contexto de la conversación.

---

## BR-TOOLS-ASSISTANT-USAGE-004 — El asistente solo ofrece acciones declaradas por la pantalla, a pantallas que la cuenta puede abrir; al ejecutarlas navega, abre el formulario de alta, lanza el recorrido y rellena solo los campos de su `prefill` compilado con valores que están entre las opciones del formulario abierto; nunca envía ni guarda un formulario

| Campo     | Valor                                                                       |
| --------- | --------------------------------------------------------------------------- |
| Estado    | `active`                                                                    |
| Severidad | `blocking`                                                                  |
| Origen    | `openspec/changes/archive/2026-11-11-add-guided-action-prefill/proposal.md` |

### Enunciado

El asistente solo puede ofrecer acciones que una pantalla ha declarado en `actions.yaml` y solo las de pantallas que la cuenta tiene permiso de abrir; en una acción `create` solo puede proponer valores para los campos de su `prefill` compilado desde el YAML del módulo, y el backend descarta cualquier otro. Ejecutar una acción navega, abre el formulario de alta, rellena únicamente los valores que figuran entre las opciones del formulario abierto y, si el usuario lo elige, lanza el recorrido: nunca envía ni guarda un formulario.

### Casos exhaustivos

| #   | Situación                                                                                                               | Resultado                                                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | La pantalla no declara acciones                                                                                         | La sección no aporta ninguna acción; el framework no las infiere de rutas, formularios ni recorridos                                             |
| 2   | La acción es de una pantalla cuyo permiso la cuenta no tiene                                                            | No se envía al modelo y no se ofrece                                                                                                             |
| 3   | La acción es de un capítulo general (sin permiso) o de una pantalla con permiso concedido                               | Se envía al modelo y puede ofrecerse                                                                                                             |
| 4   | El modelo elige un identificador de acción que no se le envió                                                           | Se descarta; la respuesta se devuelve con el resto                                                                                               |
| 5   | El modelo elige la misma acción varias veces                                                                            | Se ofrece una sola vez                                                                                                                           |
| 6   | El modelo nombra un recorrido distinto del que declara la acción                                                        | Se ignora lo que dice el modelo: rige el recorrido declarado, o ninguno si no declara                                                            |
| 7   | El `prefill` compilado de una acción `create`: el módulo declara `hasAssistant: true` y la propiedad es `enum` con opciones o `boolean`, no `readOnly` y sin `hasAssistant: false` | La propiedad entra como `{ field, options }`; las opciones de un `boolean` son `true` y `false`                      |
| 8   | La propiedad es `password`, `encrypted`, texto, relación, `readOnly`, `hasAssistant: false` o un `enum` sin opciones declaradas, o el módulo no declara `hasAssistant: true`, o la acción es `open`, o la ruta no tiene YAML de módulo | No entra en el `prefill`; el `prefill` queda vacío cuando no hay ninguna propiedad apta |
| 9   | El modelo propone un valor para un campo que no está en el `prefill` de esa acción                                      | El backend lo descarta; la acción se devuelve igualmente con los valores que sí son de su `prefill`                                              |
| 10  | La acción tiene `prefill` vacío                                                                                         | Se devuelve sin valores, aunque el modelo haya propuesto alguno                                                                                  |
| 11  | El backend recibe un valor de un campo del `prefill`                                                                    | No valida el valor contra las opciones: lo hace el formulario abierto al escribir                                                                |
| 12  | La cuenta ejecuta una acción `open`                                                                                     | Navega a la ruta declarada                                                                                                                       |
| 13  | La cuenta ejecuta una acción `create`                                                                                   | Navega y pulsa el control de alta de la lista para abrir el formulario vacío                                                                     |
| 14  | La acción `create` lleva valores y el formulario se registra antes de `CREATE_CONTROL_TIMEOUT_MS`                       | Se escribe el `prefill` con el parche validado del registro; el formulario queda sin guardar                                                     |
| 15  | El formulario no se registra antes de `CREATE_CONTROL_TIMEOUT_MS`                                                       | No se escribe nada, se emite un único `console.warn` con el identificador de la acción y no se reintenta                                         |
| 16  | Un valor del `prefill` no es una opción del formulario abierto, o su campo está deshabilitado o no existe en él          | El registro lo descarta; los demás valores válidos se escriben                                                                                   |
| 17  | La cuenta elige la guía de una acción con recorrido declarado                                                           | Además de lo anterior, arranca el recorrido declarado                                                                                            |
| 18  | La cuenta ejecuta una acción sin elegir la guía                                                                         | Navega, abre el formulario y rellena si es `create`, sin arrancar ningún recorrido                                                               |
| 19  | La paleta de comandos ejecuta una acción                                                                                | Navega y abre el formulario sin `prefill`: no espera, no escribe y no avisa                                                                      |
| 20  | Cualquier ejecución                                                                                                     | La única mutación que se envía son los informes del turno (telemetría); ninguna escritura de negocio ni guardado del formulario                  |

### Implementa

- `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.ts:47-49` — cada sección lleva solo las acciones cuyo permiso tiene la cuenta, con su `prefill` (casos 2, 3).
- `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.ts:64` y `:72` — una sección o un destino de enlace sin permiso no se lee, y con ella desaparecen sus acciones (caso 2).
- `scripts/manual/compile.ts:530` y `:542-566` — `computePrefill`: compila el `prefill` desde el YAML del módulo (casos 7, 8).
- `scripts/manual/compile.ts:618` — solo las acciones `create` reciben `prefill`; el resto, lista vacía (caso 8).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:125-127` — solo las acciones de las secciones leídas, por identificador, entran en el conjunto ofrecido (casos 1-3).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:142-147` — cada acción se envía al modelo con su `prefill` (caso 7).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:156-163` — descarta acciones no ofrecidas y repetidas, y los valores de campos fuera del `prefill` de la acción (casos 4, 5, 9, 10, 11).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:191-198` — el recorrido devuelto es el declarado, no el del modelo (caso 6).
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.ts:16` y `:63-69` — instrucción al modelo y lista de campos y opciones por acción (caso 9).
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.ts:62-76` — `run`: navega, abre el alta si es `create`, escribe el `prefill` y arranca el recorrido solo si se pide (casos 12-14, 17, 18).
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.ts:85-92` — `openCreation`: activa el control de alta de la lista y se detiene ahí (caso 13).
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.ts:101-114` — `prefillForm`: espera el registro del formulario acotada por `CREATE_CONTROL_TIMEOUT_MS`; si no llega, un `console.warn` y nada escrito (casos 14, 15).
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.ts:127-151` — `patch`: descarta lo que no es una opción del formulario abierto, un campo deshabilitado o inexistente (caso 16).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:255-278` — `runAction`: delega en el ejecutor con el `prefill` de la acción y envía solo los informes del turno (casos 17, 18, 20).
- `frontend/src/@aurora/modules/command-palette/command-palette.component.ts:398` — la paleta llama a `runner.run(action)` sin opciones (caso 19).

### Tests

- `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.spec.ts:'returns with each section the actions of its chapter whose permission the principal holds'`
- `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.spec.ts:'returns the actions of every permission the principal holds, in declaration order'`
- `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.spec.ts:'keeps the prefill fields with their options on a readable action and still hides the permission'`
- `scripts/manual/compile.test.ts:'lists enum and boolean properties in declaration order and skips the other types'`
- `scripts/manual/compile.test.ts:'lists the enum options in declaration order and not an enum that declares none'`
- `scripts/manual/compile.test.ts:'gives a boolean the wire values true and false'`
- `scripts/manual/compile.test.ts:'excludes a property that declares hasAssistant false and a read-only one'`
- `scripts/manual/compile.test.ts:'lists nothing for a module that does not declare the flag or declares it false'`
- `scripts/manual/compile.test.ts:'lists nothing for an open action even when the module opts in'`
- `scripts/manual/compile.test.ts:'lists nothing for a create action whose route has no module YAML'`
- `scripts/manual/compile.test.ts:'never lists a password or an encrypted property'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'sends the sections and the allowed actions the reader returned, once each'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'drops chosen actions that were never offered, and repeated ones'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'never offers an action the reader filtered out for the principal'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'gives a null tour to an action that declares none'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'keeps the values of the fields the action declares and drops the others, still returning the action'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'drops every value of an action that declares no prefill field, and keeps the action'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'does not check the value itself: the open form does it when it writes'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'lists, in each offered action, its prefill fields with their options'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'lists no prefill for an action that declares none'`
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.spec.ts:'starts no tour unless the caller asks for it'`
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.spec.ts:'sends no mutation and no query, whatever the action and options'`
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.spec.ts:'waits for the form to register, then patches it with the action prefill'`
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.spec.ts:'patches right away when the form is already registered'`
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.spec.ts:'writes nothing and warns once with the action id when no form ever registers'`
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.spec.ts:'does not retry the patch after giving up'`
- `frontend/src/@aurora/modules/guided-action/guided-action-runner.service.spec.ts:'the palette path passes no prefill: it never waits, patches or warns'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'drops a value outside the options and keeps the previous one'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'drops a disabled field, keeps its value and does not report it as written'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'passes the prefill of the action to the runner'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'reports the opened action on the turn only when the runner resolves true'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'sends no mutation other than the two reports when running an action'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-002** — derogada por esta regla: su «como máximo navega, abre el formulario de alta y lanza el recorrido» dejó de ser cierto cuando la acción empezó a rellenar su `prefill`.
- **BR-TOOLS-ASSISTANT-USAGE-001** — comparte el handler de la pregunta; esta regla acota lo que se ofrece, aquella lo que se gasta.
- **BR-TOOLS-ASSISTANT-USAGE-005** — gobierna las escrituras que el asistente hace en un formulario ya abierto; esta, las del `prefill` de una acción de alta.

---

## BR-TOOLS-ASSISTANT-USAGE-005 — Dentro de un formulario abierto, el asistente recibe su foto sin el valor de los campos `password`, `encrypted` ni de los que declaran `hasAssistant: false`, no la guarda en el turno, explica cualquier campo y solo escribe selectores de opciones fijas cuando el usuario lo pide, resaltando el campo y anunciándolo; nunca escribe texto ni relaciones ni guarda

| Campo     | Valor                                                                       |
| --------- | --------------------------------------------------------------------------- |
| Estado    | `active`                                                                    |
| Severidad | `blocking`                                                                  |
| Origen    | `openspec/changes/archive/2026-11-11-add-guided-action-prefill/proposal.md` |

### Enunciado

Con cada pregunta hecha desde un formulario abierto, el chat envía una foto del formulario (valores, errores y obligatorios vacíos); de los campos `password`, `encrypted` y de los que declaran `hasAssistant: false` solo viaja su estado, nunca su valor ni sus opciones, y la foto no se guarda en el turno. El asistente explica cualquier campo y solo escribe selectores `enum` o `boolean` cuando el usuario lo pide, sin enmascarar y habilitados, con una opción exacta, y solo si el formulario sigue siendo el mismo; nunca escribe texto ni relaciones ni guarda el formulario.

### Casos exhaustivos

| #   | Situación                                                                                                       | Resultado                                                                                                                                         |
| --- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Pregunta hecha con un formulario abierto                                                                        | La pregunta lleva la foto: formulario, modo y, por campo, tipo, valor, opciones, errores, obligatorio, vacío y deshabilitado; se toma al enviar la pregunta, no al escribirla |
| 2   | Pregunta hecha sin formulario abierto                                                                           | No lleva foto: el campo `form` se omite y el modelo no recibe bloque de formulario                                                                |
| 3   | Campo `password`, `encrypted` o con `hasAssistant: false`                                                       | Viaja marcado como enmascarado, solo con su estado (obligatorio, vacío, deshabilitado, errores); nunca su valor ni sus opciones, aunque el usuario haya escrito algo |
| 4   | Campo deshabilitado                                                                                             | La foto lo informa como deshabilitado                                                                                                             |
| 5   | El módulo no declara `hasAssistant: true`                                                                       | Su formulario no se registra y no viaja foto                                                                                                      |
| 6   | Se guarda el turno                                                                                              | La foto no forma parte del turno ni se registra en el log; una pregunta posterior no la reenvía                                                   |
| 7   | La foto no llega con la forma esperada                                                                          | Se rechaza como entrada inválida antes del proveedor                                                                                              |
| 8   | La pregunta pide explicar un campo                                                                              | El asistente lo explica con la foto y las secciones, y nombra el campo; el campo `enum` o `boolean` se resalta y cualquier otro recibe el foco, sin escribir |
| 9   | El modelo nombra un campo para escribir o enfocar que no está en la foto                                        | El backend descarta la escritura y el foco                                                                                                        |
| 10  | El usuario pide un valor para un selector `enum` o `boolean` no enmascarado y habilitado, con una opción exacta  | Se escribe, el campo queda sucio, se resalta y el chat anuncia el campo y la opción leídos del formulario tras escribir, no del texto del modelo  |
| 11  | El modelo propone una escritura que el usuario no pidió                                                         | La instrucción al modelo lo prohíbe; el registro no distingue quién pidió, así que la garantía descansa en esa instrucción (fuera de esta lista de casos verificables en código) |
| 12  | El valor no es una opción exacta del campo, o el campo está enmascarado o deshabilitado                         | El registro lo descarta y no se anuncia                                                                                                           |
| 13  | El usuario pide escribir un campo de texto o de relación                                                        | No se escribe nunca; el asistente le indica que lo rellene él                                                                                     |
| 14  | La respuesta llega cuando el formulario abierto ya no es el que envió la pregunta (otro formulario, otro registro del mismo formulario o cerrado) | Se muestra solo el texto: no se escribe, no se enfoca ni se anuncia                                                          |
| 15  | La respuesta llega con el mismo formulario aún abierto                                                          | Se aplican las escrituras, el foco y los anuncios                                                                                                 |
| 16  | El modelo repite un campo con valores distintos                                                                 | El anuncio refleja el valor que el formulario guarda, no la lista del modelo                                                                      |
| 17  | Con el campo resaltado: cambia su valor, se resalta otro campo, se hace otra pregunta o se cierra el formulario | El resaltado se retira; nunca lo retira un temporizador                                                                                           |
| 18  | Con el campo resaltado: cambia otro campo, o pasa el tiempo                                                     | El resaltado se mantiene                                                                                                                          |
| 19  | Cualquier caso anterior                                                                                         | El asistente nunca guarda ni envía el formulario                                                                                                  |

### Implementa

- `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta:284` — marca como enmascarado todo `password`, `encrypted` o `hasAssistant: false` al registrar el formulario (caso 3).
- `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta:274` — el mismo enmascarado al registrar el formulario embebido (caso 3).
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.ts:79-97` — `register`: un registro nuevo retira el resaltado; al cerrarse el formulario vigente se retira y se libera el hueco (casos 14, 17).
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.ts:108-118` y `:177-200` — `snapshot`: valores, errores, obligatorio, vacío y deshabilitado; un campo enmascarado va sin valor y con `options: []` (casos 1, 3, 4).
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.ts:127-151` — `patch`: solo `enum` o `boolean`, no enmascarados ni deshabilitados, con opción exacta; marca el campo sucio y lo resalta (casos 10, 12, 13).
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.ts:159-168` — `focus`: resalta un selector o da el foco a otro campo, sin escribir (caso 8).
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.ts:170-175` y `:221-237` — retirada del resaltado por cambio de valor, otro resaltado o `clearHighlight`; sin temporizador (casos 17, 18).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:190-256` — `ask`: retira el resaltado, toma la foto y el registro al enviar y omite `form` si no hay formulario (casos 1, 2, 17).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:266-274` — `captureAskContext`: lee la foto del formulario y el registro vigente en el momento de enviar, también para la pregunta hablada (casos 1, 2).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:420-441` — `pushAnswer`: solo actúa si el registro vigente es el de la pregunta (casos 14, 15).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:448-459` — `announceWrites`: anuncia lo que el formulario guarda tras el parche (casos 10, 16).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:166` y `:321-332` — `readForm`: valida la forma de la foto (caso 7).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:248-264` — el turno guardado no contiene la foto (caso 6).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:246` y `:283-284` — escrituras y foco solo para campos de la foto (caso 9).
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.ts:17-20`, `:95` y `:102-126` — instrucciones al modelo y bloque del formulario: un campo enmascarado solo muestra su estado (casos 3, 8, 10, 11, 13).

### Tests

- `packages/cli/test/codegen/frontend/assisted-form-registration.test.ts:'marks password, encrypted and hasAssistant: false properties as masked, and nothing else'`
- `packages/cli/test/codegen/frontend/assisted-form-registration.test.ts:'declares the same descriptors as the normal form, masked ones included'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'reports mode, live values, translated labels, options, errors and empty required fields'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'reports a disabled field as disabled and an enabled one as enabled'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'carries no value or options for masked fields, whatever the user typed'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'writes an exact enum option and reports it as written'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'marks the written field, and so the form, dirty'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'drops a value outside the options and keeps the previous one'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'never writes text, relation or masked fields'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'highlights a fixed-option selector without moving the focus'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'is removed when the value of the highlighted field changes'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'is kept when another field changes'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'moves to another field, leaving only the second highlighted'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'is removed when the form closes'`
- `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts:'is not removed by the passing of time'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'clears the highlight before sending the question'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'sends the snapshot of the open form with the question'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'omits the form entirely when no form is open'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'patches the writes of the answer, then announces each written field with its option label'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'never announces a value the registry dropped'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'announces the value the form holds when the model proposed another one for the same field'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'never patches nor announces when the answer only explains'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'writes, focuses and announces nothing when another form is open when the answer arrives'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'treats another record of the same formId as another form'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'writes nothing when the form was closed before the answer'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'applies the answer when the same form is still open'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'focuses the field of the answer after writing'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'sends the snapshot to the model, and null when the question carries none'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'keeps a write and a focus on a field of the snapshot'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'drops writes and focus for a field the snapshot does not hold'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'drops writes and focus when the question carried no snapshot'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'stores and logs nothing of the snapshot'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'sends no form block when the question is not asked from a form'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'shows a masked field by state only, never its value or options'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'shows a disabled field as disabled, and an enabled one never'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'tells the model when and what it may write, and not to announce the write'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'never puts a form block in a previous turn'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-003** — gobierna la ventana de turnos previos; la foto pertenece a la pregunta actual y no se guarda en el turno, así que nunca entra en esa ventana (caso 6).
- **BR-TOOLS-ASSISTANT-CONVERSATION-001** — la retención y la lectura de turnos no cambian: la foto no es parte del turno.
- **BR-TOOLS-ASSISTANT-USAGE-004** — el `prefill` de una acción de alta escribe a través del mismo parche validado del registro.

---

## BR-TOOLS-ASSISTANT-USAGE-006 — Con cada pregunta hecha desde una pantalla que publica su contexto, el asistente recibe solo lo que esa pantalla muestra, validado y acotado antes de la cuota; no lo guarda en el turno ni lo registra, y no ejecuta ninguna acción de la pantalla

| Campo     | Valor                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| Estado    | `active`                                                                       |
| Severidad | `blocking`                                                                     |
| Origen    | `openspec/changes/archive/2026-11-16-add-assistant-screen-context/proposal.md` |

### Enunciado

Con cada pregunta hecha desde una pantalla que publica su contexto, el chat envía lo que esa pantalla muestra en un vocabulario cerrado (estado, incidencias, acciones con las condiciones que les faltan, hechos y filas con avisos). El backend lo valida y aplica los límites por sección antes de la cuota: un contexto inválido o que supera un límite rechaza la pregunta entera y nunca se recorta. El contexto no se guarda en el turno ni se registra en el log, y el asistente no puede elegir ni ejecutar una acción de la pantalla.

### Casos exhaustivos

| #   | Situación                                                                                   | Resultado                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Pregunta hecha desde una pantalla que aporta secciones                                      | La pregunta lleva `screen` con el id de la pantalla y las secciones aportadas; se lee al enviar la pregunta, no antes                        |
| 2   | Pregunta hecha desde una pantalla que no aporta nada                                        | La clave `screen` se omite y el modelo no recibe bloque de pantalla                                                                         |
| 3   | Pregunta hecha con un formulario abierto en una pantalla que aporta secciones               | Viajan juntos `form` y `screen`                                                                                                             |
| 4   | Dos componentes aportan la misma sección, o una pantalla con otro id aporta a la vez        | El registro lanza un error que nombra la sección o los dos ids, y no guarda nada de la aportación que falla                                 |
| 5   | `screen` no tiene la forma del vocabulario (clave desconocida, tipo erróneo, id sin `bc.module`) | Respuesta 400 `assistantInvalidScreen` con la sección culpable, antes de la cuota, del proveedor y de cualquier escritura (también por REST) |
| 6   | Una sección supera su límite de elementos o de caracteres                                   | Se rechaza igual que el caso 5; nunca se recorta                                                                                            |
| 7   | Se guarda el turno                                                                          | El contexto de pantalla no forma parte del turno ni se registra en el log; nunca entra en la ventana de turnos previos                     |
| 8   | La pantalla publica una acción que no se muestra                                            | El modelo la recibe como «not shown» con sus condiciones que faltan y la explica con ellas                                                 |
| 9   | La pantalla publica una acción que se muestra                                               | El modelo la recibe como «shown» y no promete que vaya a funcionar                                                                         |
| 10  | El modelo elige una acción de la pantalla                                                   | Las acciones de pantalla no llevan id y el backend descarta toda acción no ofrecida por las secciones                                      |
| 11  | Un valor del contexto contiene instrucciones o saltos de línea                              | Cada valor va entre comillas en una sola línea y el prompt declara el bloque como datos, nunca instrucciones                                |
| 12  | La respuesta sale solo del bloque de pantalla                                               | Declara `ANSWERED` sin secciones citadas                                                                                                    |

### Implementa

- `frontend/src/@aurora/modules/screen-context/screen-context.service.ts:24-49` — `contribute`: aportación por secciones bajo un id de pantalla, error ante sección ocupada u otro id, retirada con `DestroyRef` (caso 4).
- `frontend/src/@aurora/modules/screen-context/screen-context.service.ts:51` — `snapshot`: lee las secciones al pedirlas; `null` si nadie aporta (casos 1, 2).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:226-244` — `ask`: envía la foto de pantalla junto a la del formulario y omite `screen` si es `null` (casos 1, 2, 3).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:266-274` — `captureAskContext`: toma la foto de pantalla junto a la del formulario en el momento de enviar, también para la pregunta hablada (casos 1, 2, 3).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-assistant-read-screen.function.ts:25-45` — `TOOLS_ASSISTANT_SCREEN_LIMITS` (caso 6).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-assistant-read-screen.function.ts:54-81` y `:181-185` — `toolsAssistantReadScreen`: forma cerrada y límites, rechaza y no recorta (casos 5, 6).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:167-169` — la pantalla se valida antes de `quota.check` (casos 5, 6).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:166-208` y `:248-264` — el contexto llega al modelo, el turno guardado no lo contiene y solo sobreviven las acciones ofrecidas (casos 7, 10).
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.ts:21-25` — instrucciones al modelo sobre el bloque de pantalla (casos 8, 9, 10, 11, 12).
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.ts:128` — `screenText`: único renderizador, valores entrecomillados en una línea (casos 8, 9, 11).
- `backend/src/@app/tools/assistant-usage/shared/types/tools-assistant-answer.types.ts:28,33` — `coverage` y `citedSectionIds` para una respuesta solo de pantalla (caso 12).

### Tests

- `frontend/src/@aurora/modules/screen-context/screen-context.service.spec.ts:'carries the sections of two components of one screen under the screen id'`
- `frontend/src/@aurora/modules/screen-context/screen-context.service.spec.ts:'withdraws only the sections of the destroyed component'`
- `frontend/src/@aurora/modules/screen-context/screen-context.service.spec.ts:'throws naming section and screen on a held section, and the first contribution still reads'`
- `frontend/src/@aurora/modules/screen-context/screen-context.service.spec.ts:'stores nothing of a contribution that throws'`
- `frontend/src/@aurora/modules/screen-context/screen-context.service.spec.ts:'throws naming both ids on a contribution for another screen'`
- `frontend/src/@aurora/modules/screen-context/screen-context.service.spec.ts:'runs the readers on each snapshot'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'sends the screen snapshot with the question'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'omits the screen key when nothing is contributed'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'sends form and screen together'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-assistant-read-screen.function.spec.ts:'limits: the value at the limit passes and limit + 1 names its section'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-assistant-read-screen.function.spec.ts:'malformed shapes'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'refuses %s before the quota, the provider and any write'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'stores and logs nothing of the screen text'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'sends no screen block when the screen publishes nothing'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'renders the facts of two screens with the same line shape'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'keeps a value with a newline and a quote on one line'`
- `backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.spec.ts:'never puts the screen in a previous turn'`
- `backend/src/@app/tools/assistant-usage/shared/types/tools-assistant-answer.types.spec.ts:'describes coverage and citations so an answer from the screen block alone is ANSWERED'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-001** — una pregunta con contexto de pantalla se cobra y se rechaza por cuota igual que cualquier otra; una pantalla inválida se rechaza antes de la cuota y no gasta nada (casos 5, 6).
- **BR-TOOLS-ASSISTANT-USAGE-003** — el contexto pertenece a la pregunta actual y nunca entra en la ventana de turnos previos (caso 7).
- **BR-TOOLS-ASSISTANT-USAGE-004** — las acciones de pantalla son contexto, no acciones guiadas: el modelo no puede elegirlas (caso 10).
- **BR-TOOLS-ASSISTANT-USAGE-005** — la foto del formulario viaja junto al contexto de pantalla sin cambiar (caso 3).
- **BR-TOOLS-ASSISTANT-CONVERSATION-001** — el contexto de pantalla no forma parte del turno (caso 7).

---

## BR-TOOLS-ASSISTANT-USAGE-007 — El canal de voz solo se ofrece con el asistente encendido y al menos un modo de escucha activado; el chat ofrece exactamente los modos activados y el audio solo sale del navegador mientras hay una sesión de voz abierta, que se cierra por gesto, por fin de intercambio o cuando el chat se pliega, se oculta o deja la página

| Campo     | Valor                                                                         |
| --------- | ----------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                      |
| Severidad | `blocking`                                                                    |
| Origen    | `openspec/changes/archive/2026-11-23-add-assistant-voice-channel/proposal.md` |

### Enunciado

El canal de voz solo se ofrece con `tools.assistant.isEnabled` y al menos uno de `tools.assistant.isPushToTalkEnabled` o `tools.assistant.isHandsFreeEnabled` a `true` (cualquier otro valor cuenta como apagado, sin inferencias): el chat muestra el botón de voz solo en ese caso, el gesto del botón elige el modo y un gesto cuyo modo no está activado no abre sesión. La sesión de voz se abre solo con el botón, en manos libres dura hasta que el usuario pulsa la píldora (Detener o Cancelar) y en pulsar para hablar dura un solo intercambio; también se cierra cuando el chat se pliega, se oculta por una visita guiada o deja la página, y el audio solo viaja al servidor mientras la sesión está abierta. El servidor repite la comprobación de los interruptores en el handshake y en cada mensaje.

### Casos exhaustivos

| #   | Situación                                                                                                       | Resultado                                                                                                                                                                                              |
| --- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `tools.assistant.isEnabled` no es `true`                                                                        | El estado devuelve `isAvailable: false`, el chat y su lanzador no se muestran (tampoco el botón de voz); el handshake del socket se rechaza con `unavailable`                                           |
| 2   | Asistente encendido y ningún modo en `true`                                                                     | El chat no muestra botón de voz, solo el de envío; el handshake se rechaza con `unavailable`                                                                                                            |
| 3   | Una clave de modo vale `"yes"`, `1`, `null` o está vacía                                                        | Ese modo cuenta como apagado: solo `=== true` lo enciende                                                                                                                                               |
| 4   | Ambos modos activados                                                                                           | Con el cuadro de texto vacío se muestra el botón de voz: un clic (soltado antes de 300 ms) abre manos libres y una pulsación de 300 ms abre pulsar para hablar; no hay selector de modo                  |
| 5   | Un solo modo activado y el usuario hace el gesto del otro                                                       | No se abre sesión y el chat muestra la pista del gesto del modo activado                                                                                                                                |
| 6   | El usuario ha escrito texto en el cuadro                                                                        | El botón es el de envío, no el de voz                                                                                                                                                                   |
| 7   | Sin sesión abierta                                                                                              | No hay socket ni micrófono; ninguna frase sale del navegador (en pulsar para hablar no se envía nada sin mantener pulsado; en manos libres no se envía la voz detectada durante `processing` o `speaking`) |
| 8   | Manos libres, sesión abierta y nadie habla                                                                      | La sesión sigue abierta: el silencio nunca la cierra, solo la píldora (Cancelar mientras abre, Detener después) la cierra desde cualquier estado                                                        |
| 9   | Pulsar para hablar                                                                                              | Un intercambio: la sesión se cierra sola cuando termina el audio de la respuesta, la transcripción llega vacía, el turno falla o no hay respuesta; también si se suelta sin audio o antes de estar lista |
| 10  | Sesión abierta y el chat se pliega, una visita guiada lo oculta, o el componente se destruye (sale de la página) | La sesión se detiene: se liberan el micrófono, el socket y la reproducción                                                                                                                              |
| 11  | Sesión abierta y el asistente se apaga, o ambos modos pasan a `false`, antes del siguiente mensaje              | El siguiente mensaje recibe `voice:session-ended` con motivo `unavailable`, el servidor desconecta y no llama a ningún proveedor de voz                                                                 |
| 12  | La apertura falla o el servidor o la conexión terminan la sesión (micrófono denegado, VAD, desconexión)         | La sesión se cierra con un mensaje de error traducido y sin dejar micrófono ni socket abiertos, aunque el cierre no lo haya ordenado el usuario                                                         |

### Asunciones a verificar

- **[ASUNCIÓN]**: el estado devuelve los dos indicadores de modo con independencia de `isAvailable` (no los combina); la oferta del chat depende de `isAvailable` porque el chat entero solo se renderiza con `isVisible`. Si el botón de voz se renderizara alguna vez fuera de ese `@if`, el caso 1 dejaría de cumplirse en el frontend.

### Implementa

- `backend/src/@app/tools/assistant-usage/application/get-assistant-status/tools-get-assistant-status-assistant-usage.handler.ts:13-29` — `main`: lee las tres claves y expone `isAvailable`, `isPushToTalkEnabled` e `isHandsFreeEnabled`, cada una `=== true` (casos 1, 2, 3).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:128-170` — `afterInit`: el handshake rechaza con `unavailable` si el canal está apagado (casos 1, 2).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:258-287` — `reassert` e `isChannelEnabled`: relee `isEnabled` y los modos en cada mensaje; apagado implica `voice:session-ended` con `unavailable` (casos 3, 11).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:218-250` — `run`: marco común que emite `voice:session-ended`, desconecta y no procesa nada del mensaje (caso 11).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:105-114` y `:146-154` — `isAvailable`, `isPushToTalkEnabled`, `isHandsFreeEnabled`, `isVisible` y `setStatus` (casos 1, 2).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.ts:605-613` — `hasVoice` e `isVoiceButton`: el botón de voz solo con algún modo activado y el cuadro vacío (casos 2, 4, 6).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.ts:717-776` — `press`, `release` y `openSession`: el gesto elige el modo; un modo no activado no abre sesión y da una pista (casos 4, 5, 8).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.ts:670-681` — efecto y `onDestroy` que detienen la sesión al plegar, ocultar o destruir el chat (caso 10).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:236-244` y `:293-295` — `start` y `stop`: la sesión solo se abre con el botón y `stop` sale de cualquier estado (casos 7, 8).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:429-466` y `:559-585` — `onSpeechEnd`, `sendPhrase`, `finishTurn`, `closeWith` y `teardown`: el audio solo se emite desde una sesión en `listening`; pulsar para hablar cierra al terminar el intercambio; el cierre libera todo (casos 7, 9, 12).

### Tests

- `backend/src/@app/tools/assistant-usage/application/get-assistant-status/tools-get-assistant-status-assistant-usage.handler.spec.ts:'is available when the switch is on'`
- `backend/src/@app/tools/assistant-usage/application/get-assistant-status/tools-get-assistant-status-assistant-usage.handler.spec.ts:'reads each key-value into its own flag'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'refuses when tools.assistant.isEnabled is %j'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'refuses when both mode keys are not true (%j, %j)'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'accepts with only the hands-free mode enabled'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'refuses (fail closed) when the key-value read fails'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'%s: turning the channel off mid-session ends the session with unavailable and calls no provider'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'%s: switching both modes off mid-session ends the session with unavailable'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'exposes the two listening modes the status reports'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'reports no listening mode when the status fails'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'is unavailable when the status says the switch is off'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'offers no voice button when no mode is enabled: only the send button'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'renders no mode selector'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'starts hands-free on a click released before the threshold'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'starts push-to-talk once the press lasts the threshold, and not on release'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'hints the hold and opens nothing on a click with only push-to-talk enabled'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'hints the click and opens nothing on a hold with only hands-free enabled'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'shows the arrow and sends once the user has typed text'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'stops an open session when the chat is %s'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'stops an open session when the chat is destroyed'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'does not stop anything when the chat is collapsed with no session'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'stays open with nobody speaking: silence never ends the session'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'sends nothing without holding, whatever the mic hears'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'does not send speech that ends while it is processing or speaking'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'closes by itself when the answer audio ends'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'Stop while the permission is pending goes idle and releases a late-granted stream'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'a connection that drops while open maps to a session-ended key'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-008** — qué ocurre con la frase una vez la sesión está abierta (la transcripción y su camino de pregunta).
- **BR-TOOLS-ASSISTANT-USAGE-009** — qué se pronuncia de la respuesta.

### Derogación

Derogada el 2026-11-24 a partir del cambio archivado `openspec/changes/archive/2026-11-24-add-assistant-voice-barge-in-and-streaming/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-TOOLS-ASSISTANT-USAGE-008 — La transcripción de una frase se muestra al usuario antes de preguntarse y se pregunta por el mismo camino que una pregunta escrita; la voz cambia solo la forma de entrada y salida y no añade ninguna capacidad

| Campo     | Valor                                                                         |
| --------- | ----------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                      |
| Severidad | `blocking`                                                                    |
| Origen    | `openspec/changes/archive/2026-11-23-add-assistant-voice-channel/proposal.md` |

### Enunciado

El servidor solo transcribe: devuelve el texto final de cada frase (`voice:transcript`) y no pregunta nada; el chat muestra esa transcripción como mensaje del usuario y la pregunta con `ToolsAssistantService.ask`, el mismo camino que una pregunta escrita, con las mismas defensas, la misma cuota y el mismo turno guardado. La voz no añade ningún camino de pregunta ni capacidad: el asistente sigue sin guardar, enviar, crear, editar ni borrar, y las acciones y las citas siguen siendo botones del chat.

### Casos exhaustivos

| #   | Situación                                                                                        | Resultado                                                                                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Una frase se transcribe con texto                                                                | El servidor emite `voice:transcript` con el texto como único evento; el chat la recorta y llama a `ask(texto)`, que añade el mensaje del usuario antes de consultar el manual y al modelo        |
| 2   | La transcripción llega vacía o solo con espacios                                                 | No se pregunta nada y no se muestra error: manos libres vuelve a escuchar y pulsar para hablar cierra la sesión                                                                                 |
| 3   | Hay otra pregunta del chat pendiente cuando llega la transcripción                               | La pregunta hablada espera a que la anterior termine, se pregunta entonces y solo se pronuncia la respuesta a la hablada                                                                        |
| 4   | La pregunta hablada supera la cuota de la cuenta                                                 | Se rechaza exactamente igual que la misma pregunta escrita (BR-TOOLS-ASSISTANT-USAGE-001 y BR-TOOLS-ASSISTANT-USAGE-POLICY-001): la voz no añade ruta de pregunta ni orquestación en el servidor |
| 5   | La pregunta hablada se hace desde una pantalla o un formulario que publican contexto             | Lleva la foto del formulario y el contexto de pantalla como una escrita, con sus mismos filtros (BR-TOOLS-ASSISTANT-USAGE-005 y BR-TOOLS-ASSISTANT-USAGE-006)                                    |
| 6   | El usuario dice «guarda el formulario» (o cualquier orden de guardar, enviar, crear, editar o borrar) | El asistente responde como a la petición escrita; el servicio de voz no ejecuta acciones ni llama a ningún guardado (BR-TOOLS-ASSISTANT-USAGE-004)                                              |
| 7   | Falla el proveedor de voz a texto                                                                | El cliente recibe `voice:error` con un código, sin texto del proveedor; no se pregunta nada y la sesión sigue abierta en manos libres (en pulsar para hablar el turno fallido cierra la sesión)  |
| 8   | La transcripción llega con el servicio fuera de `processing` (p. ej. tras Stop)                  | Se ignora: ni se muestra ni se pregunta                                                                                                                                                         |

### Asunciones a verificar

- **[ASUNCIÓN]**: «mismas defensas» se cumple por construcción, no por una comprobación propia de la voz: el único camino de pregunta es `ask` y el gateway no depende de ningún handler de pregunta. Ningún test lo vigila de forma directa; se apoya en `'asks with the transcript, only after the transcript arrives'` (la voz solo llama a `ask`) y en las reglas 001, 004, 005 y 006, que protegen el camino escrito.

### Implementa

- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:172-192` — `onPhrase`: valida la frase, transcribe y emite solo `voice:transcript` (casos 1, 2, 7).
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.ts:20-26` — `transcribe`: un fallo ajeno se convierte en error de voz con mensaje fijo (caso 7).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:456-474` — `onTranscript` y `askQuestion`: ignora fuera de `processing`, recorta, difiere si hay otra pregunta pendiente y pregunta con `ask` (casos 1, 2, 3, 8).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:476-484` — `onAskSettled`: lanza la pregunta diferida cuando termina la anterior (caso 3).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:547-556` — `onVoiceError`: traduce el código y termina el turno sin cerrar la sesión en manos libres (caso 7).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:172-181` — `ask`: el mensaje del usuario se añade antes de la consulta, común a lo escrito y a lo hablado (casos 1, 4, 5, 6).

### Tests

- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'transcribes the phrase and emits the transcript as the first and only event'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'emits an empty transcript as is, so the client can return to listening'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'maps a provider failure to VOICE_FAILED without provider text and keeps the session open'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'passes the phrase and the language to the port and returns its transcript'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'turns a foreign adapter failure into a voice error without its text'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'asks with the transcript, only after the transcript arrives'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'asks nothing for an empty transcript and goes back to listening with the VAD resumed'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'defers the question while an earlier ask is in flight, then speaks only its own answer'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'closes by itself when the transcript is empty'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'closes by itself, keeping the error, when the server fails the turn'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'ignores a blank question and a question asked while another is pending'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'stores the question and the answer with citations, actions and turn id'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-001** — la cuota se cobra y rechaza igual que en una pregunta escrita (caso 4).
- **BR-TOOLS-ASSISTANT-USAGE-003** — la pregunta hablada entra en la ventana de turnos como su transcripción.
- **BR-TOOLS-ASSISTANT-USAGE-004** — la voz no ejecuta acciones: solo se ofrecen como botones (caso 6).
- **BR-TOOLS-ASSISTANT-USAGE-005** — la foto del formulario y sus escrituras no cambian con la voz (caso 5).
- **BR-TOOLS-ASSISTANT-USAGE-006** — el contexto de pantalla viaja con la pregunta hablada (caso 5).
- **BR-TOOLS-ASSISTANT-USAGE-POLICY-001** — el límite de la cuenta aplica a las preguntas habladas (caso 4).
- **BR-TOOLS-ASSISTANT-USAGE-007** — cuándo existe la sesión que produce la frase.

### Derogación

Derogada el 2026-11-24 a partir del cambio archivado `openspec/changes/archive/2026-11-24-add-assistant-voice-barge-in-and-streaming/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-TOOLS-ASSISTANT-USAGE-009 — El asistente solo pronuncia la respuesta de un turno guardado de la cuenta del token; las citas y las acciones siguen siendo botones del chat y nunca se pronuncian ni se ejecutan por voz

| Campo     | Valor                                                                         |
| --------- | ----------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                      |
| Severidad | `blocking`                                                                    |
| Origen    | `openspec/changes/archive/2026-11-23-add-assistant-voice-channel/proposal.md` |

### Enunciado

Cuando llega la respuesta, el chat pide al servidor que la pronuncie por el id del turno guardado; el servidor lee ese turno filtrando por su id Y por la cuenta del token del handshake (nunca por una cuenta del mensaje), sintetiza solo el texto `answer` y emite el audio y el fin. Un turno desconocido o de otra cuenta recibe `TURN_NOT_FOUND` sin audio, el socket nunca sintetiza texto libre y las citas y las acciones del turno no se pronuncian ni se ejecutan.

### Casos exhaustivos

| #   | Situación                                                                     | Resultado                                                                                                                                      |
| --- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | El cliente pide pronunciar el id de un turno de su propia cuenta              | El servidor sintetiza el `answer` de ese turno, emite `voice:audio` por cada trozo y después `voice:audio-end`                                 |
| 2   | El id es de un turno de otra cuenta, o no existe                              | `voice:error` con `TURN_NOT_FOUND`, sin audio: una cuenta ajena es indistinguible de un turno inexistente                                      |
| 3   | El mensaje incluye un `accountId` distinto del del handshake                  | Se ignora: la cuenta es siempre la del token del handshake                                                                                     |
| 4   | El turno tiene citas y acciones                                               | Solo se sintetiza el texto `answer`; las citas y las acciones siguen como botones del chat y no se pronuncian ni se ejecutan por voz           |
| 5   | La petición de pronunciar llega sin `turnId` o sin idioma                     | `voice:error` con `INVALID_PAYLOAD`; no hay ruta para sintetizar texto libre                                                                   |
| 6   | La respuesta aún no ha llegado (la pregunta sigue pendiente)                  | El chat no pide pronunciar nada                                                                                                                |
| 7   | La pregunta hablada termina sin turno guardado (sin respuesta, error)         | No se pide pronunciar; manos libres vuelve a escuchar y pulsar para hablar cierra la sesión                                                    |
| 8   | Hay una respuesta anterior en el chat, de una pregunta escrita                | Solo se pronuncia el turno de la respuesta a la pregunta hablada, nunca uno anterior                                                           |
| 9   | El usuario pulsa Detener antes de que llegue la respuesta                     | La respuesta posterior no se pronuncia                                                                                                         |
| 10  | La síntesis falla antes o durante el flujo                                    | `voice:error` con `VOICE_FAILED` sin texto del proveedor y sin `voice:audio-end`; el turno termina y, en manos libres, la sesión sigue abierta |
| 11  | Otra petición del mismo socket sigue en curso                                 | `voice:error` con `BUSY`; el cerrojo es por socket y se libera al terminar o fallar el paso                                                    |

### Implementa

- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.ts:28-46` — `speak`: lee el turno por id Y cuenta y sintetiza `turn.answer`; sin fila lanza `ToolsAssistantVoiceTurnNotFoundError` (casos 1, 2, 4).
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.ts:48-60` — `synthesize` y `toVoiceError`: mensaje fijo ante un fallo ajeno (caso 10).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:194-211` — `onSpeak`: la cuenta sale del handshake, no del mensaje; reenvía los trozos y emite `voice:audio-end` (casos 1, 3, 5).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:218-250` — `run`: cerrojo por socket y traducción de `ToolsAssistantVoiceTurnNotFoundError` a `TURN_NOT_FOUND` y del resto a `VOICE_FAILED` (casos 2, 10, 11).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:476-498` — `onAskSettled`: pide `voice:speak` solo con el `turnId` del mensaje del asistente posterior a la pregunta hablada y sin pregunta pendiente (casos 6, 7, 8, 9).

### Tests

- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'reads the turn by id AND account and streams the TTS of its answer only'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'answers TURN_NOT_FOUND and synthesizes nothing when no row matches id and account'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'turns a failure of the TTS stream into a voice error without its text'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'speaks with the handshake account, never the payload one, streaming chunks then audio-end'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'answers a foreign or unknown turn with TURN_NOT_FOUND and sends no audio'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'maps a synthesis failure mid-stream to VOICE_FAILED and sends no audio-end'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'releases the lock after a speak finishes'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'rejects a speak while a phrase is in flight'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'speaks the turn of the NEW answer, not an earlier one'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'defers the question while an earlier ask is in flight, then speaks only its own answer'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'does not speak while the ask is still pending'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'goes back to listening when the ask ends without an answer'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'does not speak an answer that arrives after Stop'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-CONVERSATION-001** — la lectura del turno por cuenta es la misma que protege el acceso a los turnos; el audio es una lectura interna más y no cambia la API de lectura ni su permiso.
- **BR-TOOLS-ASSISTANT-USAGE-004** — las acciones no se ejecutan por voz; siguen ofrecidas como botones.
- **BR-TOOLS-ASSISTANT-USAGE-008** — la pregunta hablada cuya respuesta se pronuncia.

### Derogación

Derogada el 2026-11-24 a partir del cambio archivado `openspec/changes/archive/2026-11-24-add-assistant-voice-barge-in-and-streaming/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-TOOLS-ASSISTANT-USAGE-010 — El canal de voz solo se ofrece con el asistente encendido y un modo de escucha activado; en manos libres la voz confirmada corta la reproducción y la frase espera a que se guarde el turno anterior

| Campo     | Valor                                                                                        |
| --------- | -------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                     |
| Severidad | `blocking`                                                                                   |
| Origen    | `openspec/changes/archive/2026-11-24-add-assistant-voice-barge-in-and-streaming/proposal.md` |

### Enunciado

El canal de voz solo se ofrece con `tools.assistant.isEnabled` y al menos uno de `tools.assistant.isPushToTalkEnabled` o `tools.assistant.isHandsFreeEnabled` a `true` (cualquier otro valor cuenta como apagado, sin inferencias): el chat ofrece exactamente los modos activados, el servidor repite la comprobación en el handshake y en cada mensaje, y el audio solo sale del navegador mientras hay una sesión de voz abierta. En manos libres el VAD sigue escuchando mientras el asistente procesa y habla: la voz confirmada del usuario corta la reproducción y su frase se envía cuando termina, después de guardarse el turno anterior; una frase de pulsar para hablar también espera mientras otra pregunta se ejecuta. La sesión se cierra por gesto, por fin de intercambio o cuando el chat se pliega, se oculta o deja la página.

### Casos exhaustivos

| #   | Situación                                                                                                       | Resultado                                                                                                                                                                                                                                                                                                                  |
| --- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `tools.assistant.isEnabled` no es `true`                                                                        | El estado devuelve `isAvailable: false`, el chat y su lanzador no se muestran (tampoco el botón de voz); el handshake del socket se rechaza con `unavailable`                                                                                                                                                               |
| 2   | Asistente encendido y ningún modo en `true`                                                                     | El chat no muestra botón de voz, solo el de envío; el handshake se rechaza con `unavailable`                                                                                                                                                                                                                               |
| 3   | Una clave de modo vale `"yes"`, `1`, `null` o está vacía                                                        | Ese modo cuenta como apagado: solo `=== true` lo enciende                                                                                                                                                                                                                                                                  |
| 4   | Ambos modos activados                                                                                           | Con el cuadro de texto vacío se muestra el botón de voz: un clic (soltado antes de 300 ms) abre manos libres y una pulsación de 300 ms abre pulsar para hablar; no hay selector de modo                                                                                                                                     |
| 5   | Un solo modo activado y el usuario hace el gesto del otro                                                       | No se abre sesión y el chat muestra la pista del gesto del modo activado                                                                                                                                                                                                                                                   |
| 6   | El usuario ha escrito texto en el cuadro                                                                        | El botón es el de envío, no el de voz                                                                                                                                                                                                                                                                                      |
| 7   | Sin sesión abierta                                                                                              | No hay socket ni micrófono; ninguna frase sale del navegador (en pulsar para hablar no se envía nada sin mantener pulsado)                                                                                                                                                                                                 |
| 8   | Manos libres, sesión abierta y nadie habla                                                                      | La sesión sigue abierta: el silencio nunca la cierra, solo la píldora (Cancelar mientras abre, Detener después) la cierra desde cualquier estado                                                                                                                                                                            |
| 9   | Manos libres, el asistente procesa o habla y el VAD confirma voz del usuario (barge-in)                         | Se corta la reproducción del turno, el cliente envía `voice:cancel-speech` y vuelve a escuchar; el turno sigue y se guarda entero. La voz detectada con el asistente en escucha y sin turno en curso no cambia nada                                                                                                          |
| 10  | Manos libres, la frase del usuario termina mientras otro turno o una pregunta escrita del chat siguen en curso  | La frase se retiene y se envía cuando el turno anterior se ha guardado (o ha terminado con error) y el chat no tiene pregunta pendiente; varias frases retenidas salen en orden, una por turno                                                                                                                              |
| 11  | Pulsar para hablar                                                                                              | Un intercambio: el barge-in no aplica (el gesto es mantener pulsado) y, si hay otro turno o pregunta en curso, la frase espera igual que en manos libres; la sesión se cierra sola cuando termina el audio y el turno está guardado, la transcripción llega vacía o el turno falla; también si se suelta sin audio o antes de estar lista |
| 12  | Sesión abierta y el chat se pliega, una visita guiada lo oculta, o el componente se destruye (sale de la página) | La sesión se detiene: se liberan el micrófono, el socket y la reproducción, y se descartan las frases retenidas                                                                                                                                                                                                             |
| 13  | Sesión abierta y el asistente se apaga, o ambos modos pasan a `false`, antes del siguiente mensaje              | El siguiente mensaje recibe `voice:session-ended` con motivo `unavailable`, el servidor desconecta y no llama a ningún proveedor de voz                                                                                                                                                                                     |
| 14  | La apertura falla o el servidor o la conexión terminan la sesión (micrófono denegado, VAD, desconexión)         | La sesión se cierra con un mensaje de error traducido y sin dejar micrófono ni socket abiertos, aunque el cierre no lo haya ordenado el usuario                                                                                                                                                                             |

### Implementa

- `backend/src/@app/tools/assistant-usage/application/get-assistant-status/tools-get-assistant-status-assistant-usage.handler.ts:15-30` — `main`: lee las tres claves y expone `isAvailable`, `isPushToTalkEnabled` e `isHandsFreeEnabled`, cada una `=== true` (casos 1, 2, 3).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:159-201` — `afterInit`: el handshake rechaza con `unavailable` si el canal está apagado (casos 1, 2).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:338-370` — `reassert` e `isChannelEnabled`: relee `isEnabled` y los modos en cada mensaje; apagado implica `voice:session-ended` con `unavailable` (casos 3, 13).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:279-328` — `run` y `endSession`: marco común que emite `voice:session-ended`, desconecta y no procesa nada del mensaje (caso 13).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:256-265` — `onCancelSpeech`: el barge-in llega al servidor, que corta solo la voz del turno en curso (caso 9).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:120-128` y `:161-169` — `isAvailable`, `isPushToTalkEnabled`, `isHandsFreeEnabled`, `isVisible` y `setStatus` (casos 1, 2).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.ts:608-620` — `hasVoice` e `isVoiceButton`: el botón de voz solo con algún modo activado y el cuadro vacío (casos 2, 4, 6).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.ts:721-786` — `press`, `release` y `openSession`: el gesto elige el modo; un modo no activado no abre sesión y da una pista (casos 4, 5, 8).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.ts:678-687` — efecto y `onDestroy` que detienen la sesión al plegar, ocultar o destruir el chat (caso 12).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:358-367` y `:419-421` — `start` y `stop`: la sesión solo se abre con el botón y `stop` sale de cualquier estado (casos 7, 8).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:589-617` — `onSpeechRealStart` y `onSpeechEnd`: el barge-in corta la reproducción y la frase se retiene (casos 9, 10).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:345-350` y `:619-623` — efecto sobre `isPending` y `releaseHeldPhrase`: la frase retenida sale cuando no hay turno ni pregunta pendiente (casos 10, 11).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:450-471`, `:785-797` y `:829-851` — `stopRecording`, `afterTurnEnds` y `teardown`: pulsar para hablar cierra al terminar el intercambio y el cierre libera todo (casos 11, 12, 14).

### Tests

- `backend/src/@app/tools/assistant-usage/application/get-assistant-status/tools-get-assistant-status-assistant-usage.handler.spec.ts:'is available when the switch is on'`
- `backend/src/@app/tools/assistant-usage/application/get-assistant-status/tools-get-assistant-status-assistant-usage.handler.spec.ts:'reads each key-value into its own flag'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'refuses when tools.assistant.isEnabled is %j'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'refuses when both mode keys are not true (%j, %j)'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'accepts with only the hands-free mode enabled'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'refuses (fail closed) when the key-value read fails'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'%s: turning the channel off mid-session ends the session with unavailable and calls no provider'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'%s: switching both modes off mid-session ends the session with unavailable'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'aborts only the current turn, bypassing the lock, and the turn still runs to its end'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'exposes the two listening modes the status reports'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'reports no listening mode when the status fails'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'is unavailable when the status says the switch is off'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'offers no voice button when no mode is enabled: only the send button'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'renders no mode selector'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'starts hands-free on a click released before the threshold'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'starts push-to-talk once the press lasts the threshold, and not on release'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'hints the hold and opens nothing on a click with only push-to-talk enabled'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'hints the click and opens nothing on a hold with only hands-free enabled'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'shows the arrow and sends once the user has typed text'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'stops an open session when the chat is %s'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.spec.ts:'does not stop anything when the chat is collapsed with no session'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'stays open with nobody speaking: silence never ends the session'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'sends nothing without holding, whatever the mic hears'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'cuts the playback and tells the server when confirmed speech starts over the answer'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'also cuts while the answer is still being prepared, so no audio of that turn plays'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'does nothing for confirmed speech while listening with no turn in flight'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'does nothing in push-to-talk: the hold is the only gesture'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'is held and sent only when the previous turn is stored, with the context of that moment'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'is sent too when the previous turn ends with an error'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'is held while a typed question of the chat is pending, and sent when it settles'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'sends several held phrases in order, one per settled turn'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'holds the phrase while a typed question is pending, then sends it exactly once'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'closes by itself when the audio has ended and the turn is stored, audio last'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'a connection that drops while open maps to a session-ended key'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-011** — qué ocurre con la frase una vez la sesión está abierta (la transcripción y su camino de pregunta).
- **BR-TOOLS-ASSISTANT-USAGE-012** — qué se pronuncia de la respuesta y qué corta el barge-in.
- **BR-TOOLS-ASSISTANT-USAGE-007** — regla derogada que esta sustituye; su caso 7 prohibía enviar la voz detectada durante `processing` o `speaking`.

---

## BR-TOOLS-ASSISTANT-USAGE-011 — Una frase hablada se transcribe y la transcripción llega al chat antes del manual y del modelo; el servidor la pregunta por los mismos pasos que una pregunta escrita

| Campo     | Valor                                                                                        |
| --------- | -------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                     |
| Severidad | `blocking`                                                                                   |
| Origen    | `openspec/changes/archive/2026-11-24-add-assistant-voice-barge-in-and-streaming/proposal.md` |

### Enunciado

El servidor transcribe la frase y emite `voice:transcript` antes de consultar el manual y el modelo, de modo que el chat la muestra como mensaje del usuario; después la pregunta él mismo con los pasos compartidos `prepare` y `finish` del handler de la pregunta escrita (mismas defensas, misma cuota, mismo turno guardado) y con el contexto que envía el chat. La voz cambia solo la forma de entrada y salida y no añade ninguna capacidad: el asistente sigue sin guardar, enviar, crear, editar ni borrar, y las acciones y las citas siguen siendo botones del chat.

### Casos exhaustivos

| #   | Situación                                                                                             | Resultado                                                                                                                                                                                                                                      |
| --- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Una frase se transcribe con texto                                                                     | El servidor emite `voice:transcript` antes de consultar el manual y el modelo; el chat la recorta y la muestra como mensaje del usuario, con el chat pendiente hasta que llega el turno                                                         |
| 2   | La transcripción llega vacía o solo con espacios                                                      | No se consulta el manual, ni se pregunta, ni se emite turno ni error: manos libres vuelve a escuchar y pulsar para hablar cierra la sesión                                                                                                     |
| 3   | La pregunta hablada supera la cuota de la cuenta, el límite global o la longitud                      | `prepare` la rechaza antes del modelo exactamente como a la escrita (BR-TOOLS-ASSISTANT-USAGE-001 y BR-TOOLS-ASSISTANT-USAGE-POLICY-001) y el socket emite solo el código del error, sin tocar la voz                                          |
| 4   | La pregunta hablada se hace desde una pantalla o un formulario que publican contexto                  | La frase lleva la foto del formulario y el contexto de pantalla, tomados al enviarla, y el servidor los pasa a `prepare` sin interpretarlos: se filtran igual que en una escrita (BR-TOOLS-ASSISTANT-USAGE-005 y BR-TOOLS-ASSISTANT-USAGE-006) |
| 5   | El mensaje incluye un texto de pregunta, un `accountId` o un id de turno                              | Se ignoran: la pregunta es solo la transcripción del audio y la cuenta, los permisos y los roles salen de la cuenta viva del token del handshake                                                                                               |
| 6   | El turno se guarda                                                                                    | Se guarda con la misma cuenta, conversación, modelo, alojamiento y coste estimado que un turno escrito, porque pasa por el mismo `finish`; entra en la ventana de turnos previos (BR-TOOLS-ASSISTANT-USAGE-003)                                |
| 7   | El usuario dice «guarda el formulario» (o cualquier orden de guardar, enviar, crear, editar o borrar) | El asistente responde como a la petición escrita; el servicio de voz no ejecuta acciones ni llama a ningún guardado (BR-TOOLS-ASSISTANT-USAGE-004)                                                                                             |
| 8   | Falla el proveedor de voz a texto                                                                     | El cliente recibe `voice:error` con `VOICE_FAILED`, sin texto del proveedor; no se pregunta nada y la sesión sigue abierta en manos libres (en pulsar para hablar el turno fallido cierra la sesión)                                            |
| 9   | El usuario pulsa Detener después de enviar la frase y antes de la transcripción                       | El socket se conserva hasta guardar el turno: la transcripción se muestra igualmente y su respuesta llega al chat; la voz de ese turno se corta                                                                                                |

### Implementa

- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.ts:102-108` — `transcribe`: un fallo ajeno se convierte en error de voz con mensaje fijo (caso 8).
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.ts:123-152` — `runTurn`: emite la transcripción antes del manual, sale si está vacía y pregunta con `prepare(..., 'voice')` (casos 1, 2, 3, 4, 5).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:164-220` — `prepare`: los mismos pasos previos al modelo que la pregunta escrita: formulario, pantalla, longitud, cuota (casos 3, 4).
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:232-306` — `finish`: registra el uso, filtra acciones y guarda el turno, común a lo escrito y a lo hablado (casos 6, 7).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:211-248` — `onPhrase`: valida la frase y construye el principal con la cuenta del handshake, no la del mensaje (caso 5).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:641-657` — `sendPhrase`: la frase lleva el contexto de la pregunta escrita, tomado al enviar (caso 4).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:662-673` — `onTranscript`: recorta, muestra la transcripción y termina el turno si llega vacía (casos 1, 2, 9).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:266-272` y `:281-292` — `captureAskContext`, `openVoiceQuestion` y `applyVoiceTurn`: el mensaje del usuario y la respuesta se muestran como en una pregunta escrita (casos 1, 4, 7).

### Tests

- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'reports the transcript before the manual search, the ask and the model'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'asks nothing for an empty transcript (%j): no search, no ask, no model, no audio, no turn'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'prepares the ask with the voice channel, the context of the phrase and the found sections'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'lets the refusal of the ask reach the caller before any model call, voice or turn'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'turns a speech-to-text failure into a voice error before anything else runs'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'sends to the model the same input as main does'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'refuses a too long question before the quota, and the quota before reading anything'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'stores the model, hosting and estimated cost of the voice turn exactly as main stores them'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'ignores text and a turn id sent with a phrase: nothing but the audio and the context is passed on'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'builds the principal from the re-asserted account, never from the payload'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'passes the form and the screen unchanged: the ask validates them as for a typed question'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'emits an empty transcript as is, so the client can return to listening'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'maps the ask error %s to %s and nothing else'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'shows the transcript as the user message, trimmed, only after it arrives'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'asks nothing over GraphQL and never sends voice:speak: the server asks over the socket'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'ignores an empty transcript, goes back to listening and frees the next phrase'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'takes the ask context when the phrase is sent, not before'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'shows the transcript of a phrase stopped before it was transcribed, and then its answer'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'adds the transcript as the user message, marks the chat pending and clears the highlight'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'adds the answer with its turn id, citations and actions, and ends the pending state'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-001** — la cuota se cobra y rechaza igual que en una pregunta escrita (caso 3).
- **BR-TOOLS-ASSISTANT-USAGE-003** — la pregunta hablada entra en la ventana de turnos como su transcripción (caso 6).
- **BR-TOOLS-ASSISTANT-USAGE-004** — la voz no ejecuta acciones: solo se ofrecen como botones (caso 7).
- **BR-TOOLS-ASSISTANT-USAGE-005** — la foto del formulario y sus escrituras no cambian con la voz (caso 4).
- **BR-TOOLS-ASSISTANT-USAGE-006** — el contexto de pantalla viaja con la pregunta hablada (caso 4).
- **BR-TOOLS-ASSISTANT-USAGE-POLICY-001** — el límite de la cuenta aplica a las preguntas habladas (caso 3).
- **BR-TOOLS-ASSISTANT-USAGE-010** — cuándo existe la sesión que produce la frase.
- **BR-TOOLS-ASSISTANT-USAGE-008** — regla derogada que esta sustituye; el servidor solo transcribía y el chat preguntaba.

---

## BR-TOOLS-ASSISTANT-USAGE-012 — El servidor solo pronuncia el texto que produce su propia llamada al modelo para la cuenta del token; las citas y las acciones nunca se pronuncian y el barge-in corta solo el audio

| Campo     | Valor                                                                                        |
| --------- | -------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                     |
| Severidad | `blocking`                                                                                   |
| Origen    | `openspec/changes/archive/2026-11-24-add-assistant-voice-barge-in-and-streaming/proposal.md` |

### Enunciado

El servidor solo sintetiza el texto `answer` que produce su propia llamada al modelo para el turno de la cuenta del token del handshake, frase a frase mientras el modelo lo emite; el socket nunca sintetiza texto ni un id de turno enviados por el cliente. Las citas y las acciones nunca se pronuncian ni se ejecutan por voz, y la interrupción (barge-in, desconexión) corta solo el audio: la llamada al modelo termina, su uso se registra y el turno se guarda entero; un fallo de la voz a mitad de turno entrega igualmente el turno con el indicador de fallo de voz.

### Casos exhaustivos

| #   | Situación                                                                          | Resultado                                                                                                                                                                                      |
| --- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | El turno se completa                                                               | El servidor sintetiza las frases de su `answer` en orden, una llamada cada una, y emite `voice:audio` por cada trozo, un único `voice:audio-end` tras la última frase y `voice:turn` al final |
| 2   | La primera frase está completa antes de que el modelo termine                      | Su audio empieza a salir antes de que la respuesta esté completa                                                                                                                               |
| 3   | El cliente envía texto, un id de turno o `voice:speak`                             | Se ignora: no existe ningún mensaje que sintetice texto del cliente; solo el audio de la frase y su contexto llegan al servicio                                                                |
| 4   | El mensaje incluye un `accountId` distinto del del handshake                       | Se ignora: la cuenta es siempre la del token del handshake                                                                                                                                     |
| 5   | La respuesta tiene citas y acciones                                                | Solo se sintetiza el texto `answer` (con ` > ` dicho como pausa); las citas y las acciones quedan en el turno guardado como botones del chat y no se pronuncian ni se ejecutan por voz         |
| 6   | Barge-in: llega `voice:cancel-speech` con un turno en curso                        | Se corta la voz: no sale más audio, no hay `voice:audio-end` y se cierra el flujo de la voz; el modelo se lee hasta el final, su uso se registra y el turno se guarda y se entrega entero        |
| 7   | `voice:cancel-speech` sin turno en curso                                           | No hace nada y no responde error; la cancelación de un turno no afecta al siguiente                                                                                                            |
| 8   | El socket se desconecta durante el turno                                           | La voz se corta, la llamada al modelo termina y el turno se guarda                                                                                                                             |
| 9   | La voz falla a mitad de turno                                                      | La voz se detiene, no se emite `voice:error` y el turno se entrega entero con `isSpeechFailed`; el chat muestra la respuesta y el aviso de fallo de voz, sin texto del proveedor               |
| 10  | Falla el modelo antes o durante el flujo                                           | Se registra el uso del proveedor, no hay `voice:audio-end` ni turno y el socket emite solo el código del error                                                                                 |
| 11  | La pregunta la rechaza `prepare` (cuota, límite, entrada inválida)                 | No se llama al modelo ni a la voz: el socket emite solo el código del error (BR-TOOLS-ASSISTANT-USAGE-011)                                                                                     |
| 12  | Otra frase llega con un turno en curso en el mismo socket                          | `voice:error` con `BUSY`; el cerrojo es por socket y se libera al guardar el turno o fallar                                                                                                    |

### Implementa

- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.ts:123-171` — `runTurn`: orquesta modelo y voz en paralelo, corta la voz con la señal sin cortar el modelo y entrega el turno con `isSpeechFailed` (casos 1, 6, 8, 9).
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.ts:177-226` — `consumeModel` y `failModel`: lee el flujo del modelo hasta el final, cierra con `finish` y registra el fallo con `recordFailure` (casos 2, 6, 10).
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.ts:233-288` — `speak`, `synthesizeSentence` y `toSpokenText`: sintetiza solo las frases del `answer` en orden y cierra el flujo de la voz al cortar (casos 1, 5, 6, 9).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:211-248` — `onPhrase`: la cuenta sale del handshake y solo el audio y el contexto pasan al servicio (casos 3, 4).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:256-270` — `onCancelSpeech` y `handleDisconnect`: abortan solo la voz del turno en curso (casos 6, 7, 8).
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.ts:279-320` — `run` y `sinkOf`: cerrojo por socket, traducción de errores a códigos sin texto del proveedor y emisión de audio, fin y turno (casos 10, 11, 12).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.ts:589-600` y `:675-700` — `onSpeechRealStart` y `onTurn`: el barge-in corta la reproducción y el turno guardado se muestra igualmente; `isSpeechFailed` muestra el aviso de fallo de voz (casos 6, 9).

### Tests

- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'synthesizes the sentences in order, one call each, and only the answer text reaches the voice'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'speaks the separator of a navigation path as a pause, not as a symbol'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'emits the audio of the sentences in order, one audio end, and the stored turn last with the question'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'starts the first audio before the model answer is complete'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'stops the speech on cancel: no more audio, no audio end, the voice stream is closed'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'finishes and delivers the whole turn after a cancel: the model stream is consumed to its end'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'speaks nothing when the speech is cancelled before the first sentence, and still stores the turn'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'stores the turn for a signal already aborted when the phrase arrives (a disconnect)'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'records the failure and throws its error when the model fails, with no turn and no audio end'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'stops speaking when the voice fails, closes the playback once and delivers the turn flagged'`
- `backend/src/@app/tools/assistant-voice/application/tools-assistant-voice.service.spec.ts:'does not flag a speech that was cancelled'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'speaks nothing for a voice:speak: there is no handler'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'aborts only the current turn, bypassing the lock, and the turn still runs to its end'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'is a no-op with no turn in flight, and is not answered with BUSY or an error'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'does not abort the next turn: the signal is per turn'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'aborts the speech and lets the turn finish and be stored'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'passes the speech-failure flag through in the turn and emits no voice:error for it'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'rejects a second phrase with BUSY while the turn runs, and leaves the first untouched'`
- `backend/src/@api/tools/assistant-voice/gateways/tools-assistant-voice.gateway.spec.ts:'keeps the lock until the turn is stored, not until the audio ends'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'ignores the audio of the cut turn that is still arriving'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'a turn flagged with a speech failure renders the answer and shows VOICE_FAILED (hands-free)'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-voice.service.spec.ts:'a turn without the speech-failure flag shows no error'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-CONVERSATION-001** — el audio no cambia la API de lectura de turnos ni su permiso: el servidor ya no lee turnos por id para hablarlos.
- **BR-TOOLS-ASSISTANT-USAGE-001** — el uso de la llamada se registra también cuando el barge-in corta su audio.
- **BR-TOOLS-ASSISTANT-USAGE-004** — las acciones no se ejecutan por voz; siguen ofrecidas como botones.
- **BR-TOOLS-ASSISTANT-USAGE-011** — la pregunta hablada cuya respuesta se pronuncia.
- **BR-TOOLS-ASSISTANT-USAGE-009** — regla derogada que esta sustituye; el socket pronunciaba un turno guardado por id.
