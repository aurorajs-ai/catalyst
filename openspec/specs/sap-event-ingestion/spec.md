# sap-event-ingestion Specification

## Purpose
TBD - created by archiving change add-sap-integration-bc. Update Purpose after archive.
## Requirements
### Requirement: El consumidor pull lee CloudEvents de la cola de SAP Event Mesh

El bounded context `sap-integration` SHALL implementar un consumidor pull que se
conecte a una cola de SAP Event Mesh y lea CloudEvents 1.0 de ella. La suscripción
de la cola MUST estar filtrada por tipo de evento (configuración SAP-side, sin
código Aurora). El consumidor MUST parsear el envelope CloudEvents y extraer: `id`,
`type`, `time`, `source` y `data`. El transporte pull MUST actuar como punto de
entrada del flujo hand-written; el dispatch al composite handler es el único destino
de los eventos parseados (per HR-FLOWS-001).

#### Scenario: Evento recibido con envelope CloudEvents válido es parseado correctamente

- **WHEN** el consumidor recibe un mensaje de la cola con un envelope CloudEvents 1.0 bien formado
- **THEN** extrae `id`, `type`, `time`, `source` y `data` sin error y los pasa al composite handler

#### Scenario: Mensaje con envelope inválido no bloquea la cola

- **WHEN** el consumidor recibe un mensaje con formato CloudEvents inválido o incompleto
- **THEN** el mensaje se descarta (se registra el error en el log) y la cola sigue procesando mensajes subsiguientes sin bloqueo

### Requirement: Cada evento se persiste en el EventLog append-only antes de procesar

El composite handler SHALL persistir cada evento recibido en el EventLog (inbox)
con estado `received` ANTES de encolar el job en BullMQ. El EventLog es append-only
en el sentido de que MUST NOT duplicar ni borrar filas de eventos: cada `eventId`
(clave natural CloudEvents) tiene exactamente una fila gracias a la restricción
UNIQUE(eventId). Las columnas de ciclo de vida (`status`, `attempts`, `lastAttemptAt`)
SÍ son mutables conforme el job avanza de RECEIVED → PROCESSED → DEAD_LETTERED;
esta mutación es parte del ciclo de procesamiento, no una violación de append-only.
Los campos mínimos a persistir en la inserción son: `eventId` (el `id` CloudEvents),
`type`, `time`, `source`, payload JSON completo, estado y número de intentos.

#### Scenario: Nuevo evento se persiste en el EventLog con estado received

- **WHEN** llega un evento con `id` no visto antes
- **THEN** se inserta una fila en el EventLog con `status = 'received'`, el payload completo y `attempts = 0`, y la operación es visible antes de encolar el job BullMQ

#### Scenario: El EventLog no duplica ni borra filas de eventos

- **WHEN** se inserta un evento en el EventLog
- **THEN** no se insertan filas duplicadas para el mismo `eventId` (UNIQUE constraint) y ninguna fila existente se borra; el estado de cada fila puede actualizarse conforme el job procesa

### Requirement: Deduplicación por id de CloudEvent — idempotencia de at-least-once

El EventLog SHALL imponer una restricción UNIQUE sobre `eventId`. Un evento
reentregado con el mismo `id` MUST ser descartado sin insertar nueva fila ni
encolar un segundo job. La entrega at-least-once de SAP Event Mesh hace esta
deduplicación obligatoria.

#### Scenario: Evento nuevo se procesa normalmente

- **WHEN** llega un evento cuyo `id` no existe en el EventLog
- **THEN** se inserta la fila, se encola el job en BullMQ y se ackea el mensaje en la cola

#### Scenario: Evento duplicado (mismo id) es descartado

- **WHEN** llega un evento cuyo `id` ya existe en el EventLog
- **THEN** no se inserta nueva fila, no se encola ningún job adicional y el mensaje se ackea de la cola sin error

### Requirement: El mensaje de Event Mesh se ackea tras persistir el evento

El composite handler MUST ackear el mensaje en la cola de SAP Event Mesh
inmediatamente después de persistir el evento en el EventLog, sin esperar a que el
job BullMQ complete el procesamiento. Esto desacopla la velocidad de la ingesta de
la velocidad del fetch OData y garantiza que Aurora controla el ritmo.

#### Scenario: Mensaje ackeado tras persistencia exitosa

- **WHEN** el evento se inserta en el EventLog con éxito
- **THEN** el mensaje de Event Mesh se ackea antes de que el worker procese el job BullMQ

#### Scenario: Fallo al persistir bloquea el ack

- **WHEN** la inserción en el EventLog falla (p.ej. error de BD)
- **THEN** el mensaje NO se ackea y queda disponible para reentrega por SAP Event Mesh

### Requirement: Fallos de procesamiento reintentan con backoff; agotados pasan a dead-letter

Un job BullMQ que falla durante el procesamiento (fetch OData o proyección) MUST reintentarse con una estrategia de backoff configurable, y el EventLog MUST registrar el resultado del procesamiento como un **snapshot en la transición terminal**, no en cada reintento. Mientras el job reintenta, su fila del EventLog permanece en `received` con `attempts = 0` y `lastAttemptAt = null`: los fallos transitorios NO escriben en la base de datos (la mecánica del intento en vuelo es propiedad de BullMQ). Solo las dos transiciones terminales escriben el resultado:

- **Éxito** → `status = 'processed'`, `attempts` = el número real de intentos de BullMQ (`job.attemptsMade`), `lastAttemptAt` = instante del intento exitoso.
- **Reintentos agotados** → `status = 'dead-lettered'`, `attempts` = el número real de intentos de BullMQ, `lastAttemptAt` = instante del último intento fallido.

El campo `status` MUST ser el único discriminador del resultado (procesado vs dead-letter); no se añade ninguna columna booleana redundante. El ordenamiento de eventos NO está garantizado por SAP; el procesamiento MUST leer el estado actual de SAP (push-then-pull), no asumir orden, lo que hace el flujo tolerante a reordenación. Codifica `BR-SAP-EVENT-LOG-001` (semántica de registro durable del resultado).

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

