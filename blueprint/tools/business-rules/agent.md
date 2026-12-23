---
bounded_contexts:
  - tools
aggregates:
  - tools/agent
last_updated: 2026-12-23
keywords:
  - agente de IA
  - AI agent
  - versión de agente
  - agent version
  - versión mayor
  - major version
  - activación
  - activation
  - batería de pruebas
  - test battery
  - importar versión
  - import version
  - campo no guardable
  - not stored field
  - corrección
  - correction
  - caso de prueba
  - test case
  - límite mensual de tokens
  - monthly token limit
paths:
  - blueprint/tools/agent*.module.yaml
  - backend/src/@app/tools/agent/**
  - backend/src/@app/tools/agent-*/**
  - backend/src/@api/tools/agent*/**
  - backend/src/@bridges/tools/agent/**
---

# Reglas de Agente

> **Glosario**:
>
> - **Agente (`tools/agent`)**: una llamada a un modelo de IA con una entrada tipada y una respuesta estructurada, declarada en un fichero `.agent`.
> - **Versión mayor**: una forma de entrada y de salida. **Versión menor**: un contenido (proveedor, modelo, prompt) de esa forma, en estado `DRAFT`, `ACTIVE` o `RETIRED`.
> - **Ejecución**: el registro de una llamada a un proveedor.
> - **Batería**: ejecuta los casos de prueba con una versión candidata y con la activa, y compara los campos.

---

## BR-TOOLS-AGENT-001 — Un cambio de forma exige una versión mayor nueva; el arranque falla si cambia una registrada

| Campo     | Valor                                                              |
| --------- | ------------------------------------------------------------------ |
| Estado    | `active`                                                           |
| Severidad | `blocking`                                                         |
| Origen    | openspec/changes/archive/2026-12-23-add-agent-manager/proposal.md  |

### Enunciado

Una versión mayor registrada no cambia de forma: si el código declara para ella una forma distinta, el arranque falla y nombra el número de versión mayor que hay que declarar. El contenido de una versión registrada nunca se cambia desde el arranque.

### Casos exhaustivos

| # | Situación al arrancar | Resultado |
| - | --------------------- | --------- |
| 1 | El código declara una versión mayor que no está registrada | Se registra con su versión `.0` activa y una activación sin cuenta; si el agente es nuevo, se crea con umbral 0 |
| 2 | La versión mayor está registrada con la misma forma | Se actualizan el esquema de salida, los comparadores y las marcas de no guardable; el contenido de sus versiones no cambia |
| 3 | La versión mayor está registrada con otra forma | El arranque falla, nombra la versión mayor siguiente y no se escribe nada de ningún agente |
| 4 | Dos instancias cargan a la vez un agente nuevo | Se turnan con un bloqueo de la base de datos y el agente se registra una vez |
| 5 | El código registra dos veces el mismo agente y versión mayor | El registro lanza un error |

### Implementa

- `backend/src/@app/tools/agent/shared/services/tools-load-agents.service.ts` — `onApplicationBootstrap()` carga todo en una transacción; `load()` registra o compara la forma (casos 1-4).
- `backend/src/@app/tools/agent/shared/services/tools-agent-registry.service.ts` — `register()` (caso 5).

### Tests

- `backend/test/acceptance/tools/agent-loader.e2e-spec.ts:'registers a new major with its active version .0 and a system activation'`
- `backend/test/acceptance/tools/agent-loader.e2e-spec.ts:'refreshes the schema, comparators and marks of the same shape and never the content'`
- `backend/test/acceptance/tools/agent-loader.e2e-spec.ts:'fails on a changed shape, names the next major, and writes nothing'`
- `backend/test/acceptance/tools/agent-loader.e2e-spec.ts:'lets two instances load a new agent at the same time'`
- `backend/src/@app/tools/agent/shared/services/tools-agent-registry.service.spec.ts:'refuses the same agent and major twice'`

---

## BR-TOOLS-AGENT-002 — Se ejecuta la versión menor activa de la versión mayor que espera el código, salvo versión fijada

| Campo     | Valor                                                              |
| --------- | ------------------------------------------------------------------ |
| Estado    | `active`                                                           |
| Severidad | `blocking`                                                         |
| Origen    | openspec/changes/archive/2026-12-23-add-agent-manager/proposal.md  |

### Enunciado

Cada ejecución usa la versión menor activa, leída en ese momento, de la versión mayor que declara el código. Si el consumidor fija una versión menor de esa versión mayor, se usa esa, siempre que esté activa o retirada. Retirada significa que ya no es la activa; no se puede editar ni borrar, y sigue disponible para quien la fijó.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Sin versión fijada | Se ejecuta la versión activa; una activación vale para la ejecución siguiente |
| 2 | Versión fijada en estado `ACTIVE` o `RETIRED` | Se ejecuta la fijada |
| 3 | Versión fijada en borrador o que no existe | `VERSION_NOT_FOUND`; no se llama al proveedor ni se registra ejecución |
| 4 | La versión mayor que espera el código no tiene versión activa | `VERSION_NOT_FOUND`; no se llama al proveedor |
| 5 | Se recoge una respuesta diferida después de otra activación | Se usa la versión con la que se envió |

### Implementa

- `backend/src/@app/tools/agent/shared/services/tools-agent-runner.service.ts` — `resolve()` (casos 1-4); `findDeferred()` (caso 5).

### Tests

- `backend/test/acceptance/tools/agent-runner.e2e-spec.ts:'runs the version that is active now, of the major the code expects'`
- `backend/test/acceptance/tools/agent-runner.e2e-spec.ts:'runs a pinned version, retired or active'`
- `backend/test/acceptance/tools/agent-runner.e2e-spec.ts:'refuses a pinned version %s, naming it, without a call'`
- `backend/test/acceptance/tools/agent-runner.e2e-spec.ts:'leaves a pending run and collects it with the version that started it'`

---

## BR-TOOLS-AGENT-003 — Una versión activada es inmutable y nunca se borra; solo se borra un borrador que nunca estuvo activo

| Campo     | Valor                                                              |
| --------- | ------------------------------------------------------------------ |
| Estado    | `active`                                                           |
| Severidad | `blocking`                                                         |
| Origen    | openspec/changes/archive/2026-12-23-add-agent-manager/proposal.md  |

### Enunciado

Solo el contenido de un borrador se puede editar, y solo un borrador se puede borrar. Ninguna operación devuelve una versión a `DRAFT`, así que un borrador nunca ha estado activo.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Editar el contenido de un borrador | Se guarda |
| 2 | Editar una versión activa o retirada | Se rechaza y queda como estaba |
| 3 | Borrar un borrador | Se borra, junto con sus baterías y sus resultados |
| 4 | Borrar una versión activa o retirada | Se rechaza |
| 5 | Borrar una versión nombrada por una ejecución o una activación | La base de datos lo rechaza (clave foránea) |
| 6 | Editar o borrar el registro de una activación | No hay operación que lo haga |

### Implementa

- `backend/src/@app/tools/agent-version/application/update-draft/tools-update-draft-agent-version.handler.ts` — `main()`: exige `DRAFT` y solo cambia el contenido (casos 1, 2).
- `backend/src/@app/tools/agent-version/application/delete-draft/tools-delete-draft-agent-version.handler.ts` — `main()`: exige `DRAFT` (casos 3, 4).
- `backend/src/@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.schema.ts` y `backend/src/@app/tools/agent-activation/infrastructure/drizzle/tools-drizzle-agent-activation.schema.ts` — `onDelete: 'restrict'` (caso 5).

### Tests

- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'edits the content of a draft'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'refuses to edit an active version and leaves it as it was'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'deletes a draft with its batteries'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'refuses to delete an active or a retired version'`
- Sin test: el rechazo de la clave foránea al borrar una versión con ejecuciones (caso 5), la ausencia de ruta para editar o borrar activaciones (caso 6) y el rechazo por falta del permiso `tools.agentVersion.editDraft`.

---

## BR-TOOLS-AGENT-004 — Activar sin una batería superada frente a la versión activa exige un motivo escrito

| Campo     | Valor                                                              |
| --------- | ------------------------------------------------------------------ |
| Estado    | `active`                                                           |
| Severidad | `blocking`                                                         |
| Origen    | openspec/changes/archive/2026-12-23-add-agent-manager/proposal.md  |

### Enunciado

Activar una versión sin motivo exige que la última batería terminada de esa versión frente a la activa, iniciada después del último cambio de la versión, haya pasado. Pasa si comparó al menos un caso, ningún caso terminó en error y ningún campo perdió más casos que su umbral.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Batería superada | Se activa sin motivo; la activación guarda la batería |
| 2 | Sin batería, o batería sin casos comparados o con un caso en error | Exige motivo |
| 3 | Algún campo empeora más que el umbral | Sin motivo se rechaza y nombra los campos; con motivo se activa |
| 4 | La batería comparó con una versión que ya no es la activa, o se inició antes del último cambio del borrador | No cuenta: exige motivo |
| 5 | Vuelta a una versión retirada | Se aplica la misma condición |
| 6 | Motivo en blanco | Cuenta como sin motivo |
| 7 | La versión ya es la activa, o la comprobación del proveedor falla | Se rechaza, haya o no motivo |

### Implementa

- `backend/src/@app/tools/agent-version/application/activate/tools-activate-agent-version.handler.ts` — `main()` (casos 6, 7); `assessBattery()` (casos 1-5).
- `backend/src/@app/tools/agent/shared/functions/tools-compare-agent-battery-hits.function.ts` — `toolsCompareAgentBatteryHits()`: cuándo pasa una batería.

### Tests

- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'demands a reason without a battery, retires the previous one and records it'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'needs no reason after a passed battery and records it'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'names the fields that got worse than the threshold, and accepts a reason'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'demands a reason after a battery with an error'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'ignores a battery that compared with a version that is no longer active'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'ignores a battery that started before the last content change of the draft'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'rolls back without a reason to a retired version tested against the active one'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'refuses a version whose check fails and shows the message of the check'`
- `backend/src/@app/tools/agent/shared/functions/tools-compare-agent-battery-hits.function.spec.ts:'does not pass when nothing was compared'`

---

## BR-TOOLS-AGENT-005 — Importar una versión que ya existe se rechaza

| Campo     | Valor                                                              |
| --------- | ------------------------------------------------------------------ |
| Estado    | `active`                                                           |
| Severidad | `blocking`                                                         |
| Origen    | openspec/changes/archive/2026-12-23-add-agent-manager/proposal.md  |

### Enunciado

La importación crea siempre un borrador con el número de versión del fichero y nunca sobrescribe: si esa versión ya existe, en cualquier estado, se rechaza.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | El número del fichero está libre | Se crea un borrador con ese contenido |
| 2 | La versión ya existe | Se rechaza y el mensaje pide cambiar el número |
| 3 | Agente o versión mayor desconocidos, o forma distinta | Se rechaza |
| 4 | Contenido que la edición de un borrador no admite | Se rechaza |

### Implementa

- `backend/src/@app/tools/agent-version/application/import/tools-import-agent-version.handler.ts` — `main()`: comprueba la existencia con la versión mayor bloqueada.

### Tests

- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'imports the exported content, exactly, as a draft with the number of the file'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'refuses a version that exists and says to change the number'`
- `backend/test/acceptance/tools/agent-versions.e2e-spec.ts:'refuses %s'`
- Sin test: el rechazo por falta de los permisos `tools.agentVersion.export` y `tools.agentVersion.import`.

---

## BR-TOOLS-AGENT-006 — Un campo marcado como no guardable no se escribe; si es de la entrada, su ejecución no puede ser un caso

| Campo     | Valor                                                              |
| --------- | ------------------------------------------------------------------ |
| Estado    | `active`                                                           |
| Severidad | `blocking`                                                         |
| Origen    | openspec/changes/archive/2026-12-23-add-agent-manager/proposal.md  |

### Enunciado

Un campo marcado como no guardable (`stored: false`) no se escribe en ejecuciones, valores finales ni resultados. Si el campo es de la entrada, las ejecuciones de esa versión mayor no pueden convertirse en caso de prueba; si es de la salida, el caso se crea sin ese campo.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Ejecución de un agente con campos no guardables | La ejecución se escribe sin ellos |
| 2 | Valores finales o valores esperados que traen un campo no guardable de la salida | Se quita antes de guardar |
| 3 | Revisión de una ejecución cuyo agente tiene algún campo de entrada no guardable | No se crea caso |
| 4 | Revisión de una ejecución cuyo agente solo tiene campos de salida no guardables | El caso se crea sin ellos |
| 5 | Caso creado con una entrada que trae un campo no guardable | Se rechaza: hay que dar datos de partida |
| 6 | Caso creado con datos de partida | Los datos de partida se guardan tal como llegan |

La marca cubre solo ese campo: el mismo valor repetido en otro campo sí se guarda.

### Implementa

- `backend/src/@app/tools/agent/shared/functions/tools-strip-agent-not-stored.function.ts` — `toolsStripAgentNotStored()` (casos 1, 2).
- `backend/src/@app/tools/agent/shared/services/tools-agent-case.service.ts` — `createFromRun()` (casos 3, 4); `prepare()` y `storedInput()` (casos 5, 6).

### Tests

- `backend/test/acceptance/tools/agent-runner.e2e-spec.ts:'records one run without the fields not stored and with a reference for the document'`
- `backend/test/acceptance/tools/agent-corrections.e2e-spec.ts:'creates no case from a run with a field that is not stored'`
- `backend/src/@app/tools/agent/shared/functions/tools-strip-agent-not-stored.function.spec.ts:'removes fields, nested fields and fields of list items, without touching the value'`

---

## BR-TOOLS-AGENT-007 — Una corrección solo entra en la batería cuando una persona la marca como fallo del agente

| Campo     | Valor                                                              |
| --------- | ------------------------------------------------------------------ |
| Estado    | `active`                                                           |
| Severidad | `blocking`                                                         |
| Origen    | openspec/changes/archive/2026-12-23-add-agent-manager/proposal.md  |

### Enunciado

Las diferencias entre la respuesta y los valores aceptados quedan pendientes de que una persona las marque como fallo del agente o las descarte. Al clasificar la última, si alguna es un fallo del agente, se crea un caso de prueba sin los campos descartados.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Se reciben los valores finales | Una corrección `PENDING` por campo distinto; ningún caso |
| 2 | Quedan diferencias pendientes | Ningún caso todavía |
| 3 | Todas clasificadas y alguna es fallo del agente | Un solo caso, también si las dos últimas se clasifican a la vez |
| 4 | Todas descartadas | Ningún caso |
| 5 | La ejecución no puede ser un caso (BR-TOOLS-AGENT-006, o un documento sin referencia) | Ningún caso |
| 6 | Llegan otra vez valores finales antes de clasificar ninguna | Sustituyen a las pendientes; después de clasificar una se rechazan |
| 7 | Se cambia una clasificación con el caso ya creado | Se rechaza |

### Implementa

- `backend/src/@app/tools/agent/shared/services/tools-agent-final-values.service.ts` — `record()` (casos 1, 6).
- `backend/src/@app/tools/agent-correction/application/review/tools-review-agent-correction.handler.ts` — `main()` (casos 2-4, 7).
- `backend/src/@app/tools/agent/shared/services/tools-agent-case.service.ts` — `createFromRun()` (caso 5).

### Tests

- `backend/test/acceptance/tools/agent-corrections.e2e-spec.ts:'leaves one pending difference per differing field, replaced by a second call'`
- `backend/test/acceptance/tools/agent-corrections.e2e-spec.ts:'creates one case from the confirmed errors, without the discarded field'`
- `backend/test/acceptance/tools/agent-corrections.e2e-spec.ts:'creates no case when every difference is discarded'`
- `backend/test/acceptance/tools/agent-corrections.e2e-spec.ts:'creates exactly one case when the last two are classified at once'`
- `backend/test/acceptance/tools/agent-corrections.e2e-spec.ts:'creates no case when a document of the run has no reference to read it again'`

---

## BR-TOOLS-AGENT-008 — Un agente que alcanza su límite mensual de tokens no llama al proveedor; las baterías no cuentan

| Campo     | Valor                                                              |
| --------- | ------------------------------------------------------------------ |
| Estado    | `active`                                                           |
| Severidad | `blocking`                                                         |
| Origen    | openspec/changes/archive/2026-12-23-add-agent-manager/proposal.md  |

### Enunciado

Cuando los tokens de entrada y salida de las ejecuciones de un agente en el mes natural (UTC) alcanzan su límite, una llamada nueva falla con `MONTHLY_LIMIT_REACHED` antes del proveedor y no registra ejecución. Las baterías no dejan ejecuciones, así que no consumen el límite ni se ven frenadas por él.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Sin límite | No se comprueba el consumo |
| 2 | Límite 0 | Se rechaza toda llamada |
| 3 | Consumo del mes igual o mayor que el límite | Se rechazan `run`, `stream` y `submit` |
| 4 | Consumo por debajo | Se llama, aunque la llamada acabe por encima |
| 5 | Qué suma | Todas las ejecuciones del agente, de cualquier versión, fijadas, fallidas o borradas |
| 6 | Recoger una respuesta diferida con el límite alcanzado | Se recoge; sus tokens cuentan en el mes del envío |
| 7 | Batería | No suma ni se rechaza |
| 8 | Se sube el límite | Vale para la llamada siguiente, sin versión nueva |

### Implementa

- `backend/src/@app/tools/agent/shared/services/tools-agent-runner.service.ts` — `assertBelowMonthlyLimit()` (casos 1-4, 8).
- `backend/src/@app/tools/agent/shared/services/tools-agent-month-usage.service.ts` — `total()` (casos 5, 6).
- `backend/src/@app/tools/agent/shared/services/tools-agent-battery.service.ts` — `ToolsAgentBatteryService` llama al proveedor sin escribir ejecuciones (caso 7).

### Tests

- `backend/test/acceptance/tools/agent-usage.e2e-spec.ts:'refuses every call once the month reaches it, without a record'`
- `backend/test/acceptance/tools/agent-usage.e2e-spec.ts:'lets a call that starts below it end above it, and a raise lets calls again'`
- `backend/test/acceptance/tools/agent-usage.e2e-spec.ts:'refuses everything at 0 and nothing without a limit'`
- `backend/test/acceptance/tools/agent-usage.e2e-spec.ts:'adds every version of the agent in this month, erased runs too'`
- `backend/test/acceptance/tools/agent-usage.e2e-spec.ts:'collects a deferred answer past the limit, in the month it was submitted'`
- `backend/test/acceptance/tools/agent-usage.e2e-spec.ts:'does not count batteries'`
