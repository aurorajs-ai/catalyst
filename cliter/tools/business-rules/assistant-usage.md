---
bounded_contexts:
  - tools
aggregates:
  - tools/assistant-usage
last_updated: 2026-11-03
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
  - cliter/tools/assistant-usage.module.yaml
  - backend/src/@app/tools/assistant-usage/**
  - backend/src/@api/tools/assistant-usage/**
  - backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.ts
  - frontend/src/app/domains/admin/apps/tools/assistant/**
---

# Reglas de Uso del asistente

> **Glosario**:
>
> - **Libro de uso (`tools/assistant-usage`)**: una fila por `(accountId, period)` con los tokens de entrada y salida gastados en el mes (UTC, `YYYY-MM`). Nadie lo escribe por API: solo lo escribe la comprobación de cuota al registrar una llamada.
> - **Llamada al proveedor**: una pregunta que llega al modelo del proveedor y gasta tokens, se responda o no.
> - **Veredicto de cuota**: resultado de `check`, evaluado en este orden: `DISABLED`, `GLOBAL_CAP`, `ACCOUNT_LIMIT`, `ALLOWED`.
> - **Acción guiada**: acción que una pantalla declara en `cliter/<bc>/actions.yaml` (abrir la pantalla, abrir su formulario de alta, lanzar su recorrido).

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
| Estado     | `active`                                                                                                |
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
- `frontend/src/@aurora/modules/manual/guided-action-runner.service.ts:49-59` — `run`: navega, abre el alta si es `create` y arranca el recorrido solo cuando el llamador lo pide; no envía ninguna petición (casos 7-10).
- `frontend/src/@aurora/modules/manual/guided-action-runner.service.ts:69-75` — `openCreation`: activa el control de alta de la lista; no envía ni guarda (caso 8).
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:233-254` — `runAction`: delega en el ejecutor del framework y envía los dos informes del turno, el de acción abierta y el de recorrido completado (caso 11).

### Tests

- `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.spec.ts:'returns with each section the actions of its chapter whose permission the principal holds'`
- `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.spec.ts:'returns the actions of every permission the principal holds, in declaration order'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'sends the sections and the allowed actions the reader returned, once each'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'drops chosen actions that were never offered, and repeated ones'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'never offers an action the reader filtered out for the principal'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'gives a null tour to an action that declares none'`
- `frontend/src/@aurora/modules/manual/guided-action-runner.service.spec.ts:'starts no tour unless the caller asks for it'`
- `frontend/src/@aurora/modules/manual/guided-action-runner.service.spec.ts:'sends no mutation and no query, whatever the action and options'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'reports the opened action on the turn only when the runner resolves true'`
- `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts:'sends no mutation other than the two reports when running an action'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-001** — comparte el handler de la pregunta; esta regla acota lo que se ofrece, aquella lo que se gasta.

---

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
- `backend/src/@app/tools/anthropic/shared/functions/tools-anthropic-build-assistant-request.function.ts:28` — envía cada turno como un par usuario/asistente antes del mensaje actual.

### Tests

- `backend/src/@app/tools/assistant-conversation/application/get-window/tools-get-assistant-conversation-window.service.spec.ts:'filters by the given account and conversation and asks for the newest `size` rows'`
- `backend/src/@app/tools/assistant-conversation/application/get-window/tools-get-assistant-conversation-window.service.spec.ts:'returns the rows oldest first, reduced to question and answer'`
- `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts:'reads the window of the token account and the payload conversation, and sends its turns'`
- `backend/src/@app/tools/anthropic/shared/functions/tools-anthropic-build-assistant-request.function.spec.ts:'sends each turn as a user and assistant pair before the current message, in order'`
- `backend/src/@app/tools/anthropic/shared/functions/tools-anthropic-build-assistant-request.function.spec.ts:'keeps the system prompt first and identical whatever the turns'`
- `backend/test/acceptance/tools/assistant-ask.e2e-spec.ts:'sends no previous turns on the first question and the first turn on the second'`
- `backend/test/acceptance/tools/assistant-ask.e2e-spec.ts:'sends only the last turns, oldest first, when more are stored'`
- `backend/test/acceptance/tools/assistant-ask.e2e-spec.ts:'leaves out the turns of another conversation of the same account'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-CONVERSATION-001** — gobierna la API de lectura de turnos; esta lectura interna queda acotada por la cuenta del token.
- **BR-TOOLS-ASSISTANT-USAGE-002** — comparte el handler; aquella acota las acciones ofrecidas, esta el contexto de la conversación.
