## MODIFIED Requirements

### Requirement: Fallos de procesamiento reintentan con backoff; agotados pasan a dead-letter

Un job BullMQ que falla durante el procesamiento (fetch OData o proyección) MUST reintentarse con una estrategia de backoff configurable, y el EventLog MUST registrar el resultado del procesamiento como un **snapshot en la transición terminal**, no en cada reintento. Mientras el job reintenta, su fila del EventLog permanece en `received` con `attempts = 0` y `lastAttemptAt = null`: los fallos transitorios NO escriben en la base de datos (la mecánica del intento en vuelo es propiedad de BullMQ). Solo las dos transiciones terminales escriben el resultado:

- **Éxito** → `status = 'processed'`, `attempts` = el número real de intentos de BullMQ (`job.attemptsMade`), `lastAttemptAt` = instante del intento exitoso.
- **Reintentos agotados** → `status = 'dead-lettered'`, `attempts` = el número real de intentos de BullMQ, `lastAttemptAt` = instante del último intento fallido.

El campo `status` MUST ser el único discriminador del resultado (procesado vs dead-letter); no se añade ninguna columna booleana redundante. El ordenamiento de eventos NO está garantizado por SAP; el procesamiento MUST leer el estado actual de SAP (push-then-pull), no asumir orden, lo que hace el flujo tolerante a reordenación. Codifica la futura `BR-SAP` de `sap-event-log` (semántica de registro durable del resultado).

#### Scenario: Fallo transitorio reintenta sin tocar el EventLog

- **WHEN** el procesamiento de un job falla en un intento que no es el último (quedan reintentos)
- **THEN** BullMQ reencola el job con el retardo de backoff configurado y la fila del EventLog permanece en `received` con `attempts = 0` y `lastAttemptAt = null` (sin escritura en base de datos durante el reintento)

#### Scenario: Job se procesa con éxito registra intentos reales

- **WHEN** el procesamiento de un job termina con éxito, sea en el primer intento o tras varios reintentos
- **THEN** el EventLog se actualiza a `status = 'processed'`, `attempts` toma el valor real de intentos de BullMQ (por ejemplo `1`, o `3` si se recuperó tras reintentos) y `lastAttemptAt` queda con el instante del intento exitoso

#### Scenario: Job agota todos los reintentos y se dead-lettera con el conteo real

- **WHEN** el procesamiento de un job falla en todos los reintentos configurados
- **THEN** el EventLog se actualiza a `status = 'dead-lettered'`, `attempts` toma el número real de intentos de BullMQ (igual al máximo configurado) y `lastAttemptAt` queda con el instante del último intento fallido, sin más reintentos automáticos

#### Scenario: Un evento pendiente se distingue de uno procesado por status, no por attempts

- **WHEN** se consulta una fila del EventLog con `attempts = 0` y `lastAttemptAt = null`
- **THEN** su `status` es `received` (recibido pero aún sin completar un intento terminal), distinguible de un `processed` o `dead-lettered` cuyo `attempts` refleja intentos reales
