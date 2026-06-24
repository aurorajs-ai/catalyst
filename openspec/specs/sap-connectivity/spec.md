# sap-connectivity Specification

## Purpose
TBD - created by archiving change add-sap-integration-bc. Update Purpose after archive.
## Requirements
### Requirement: Puerto SapConnectionPort abstrae auth y base URL

El bounded context `sap-integration` SHALL definir un puerto `SapConnectionPort`
cuya única responsabilidad es proveer la base URL y el token de acceso vigente para
un sistema SAP concreto. El puerto MUST ser implementado por un adapter por edición
(Public Cloud / on-premise); el core OData MUST apoyarse en él sin conocer la
variante. El slice actual MUST incluir únicamente el adaptador Public Cloud; el
adaptador on-premise queda diferido.

#### Scenario: Adaptador Public Cloud devuelve token vigente

- **WHEN** el adaptador Public Cloud tiene un token no expirado en caché
- **THEN** `SapConnectionPort.getToken()` devuelve el token cacheado sin llamar al endpoint de SAP

#### Scenario: Token expirado dispara refresco automático

- **WHEN** el adaptador Public Cloud detecta que el token en caché ha expirado
- **THEN** realiza una llamada OAuth2 Client Credentials al endpoint de SAP, actualiza la caché con el nuevo token y lo devuelve

#### Scenario: Fallo de autenticación se normaliza como error

- **WHEN** el endpoint OAuth2 de SAP devuelve 401 o 403
- **THEN** el adaptador lanza un error normalizado (no re-lanza el HTTP crudo) con código y mensaje legibles por el caller

### Requirement: El cliente SAP construye y ejecuta peticiones OData desde un fetch-spec

El cliente SAP SHALL recibir un fetch-spec `{ service, entitySet, key, expand?,
select? }` y construir la URL OData (V2 o V4 según el servicio) con los parámetros
indicados. MUST ejecutar la petición usando el token provisto por `SapConnectionPort`
y normalizar la respuesta antes de devolverla al caller.

#### Scenario: Fetch por clave devuelve el objeto esperado

- **WHEN** se llama al cliente con `{ service: 'API_BUSINESS_PARTNER', entitySet: 'A_BusinessPartner', key: '1000667' }`
- **THEN** el cliente construye la URL OData correcta, ejecuta la petición HTTP GET y devuelve el objeto deserializado

#### Scenario: Respuesta SAP con error se normaliza

- **WHEN** SAP responde con un cuerpo de error OData (p.ej. error code + message)
- **THEN** el cliente lanza un error normalizado con el código y mensaje extraídos del cuerpo SAP, nunca la respuesta cruda

### Requirement: Backoff y reintento ante HTTP 429

El cliente SAP MUST detectar respuestas HTTP 429 (Too Many Requests) de SAP y
aplicar una estrategia de backoff exponencial con jitter antes de reintentar la
petición. El número de reintentos y los intervalos MUST ser configurables.

#### Scenario: SAP responde 429 y el cliente reintenta con backoff

- **WHEN** SAP devuelve HTTP 429 en la primera llamada
- **THEN** el cliente espera el tiempo de backoff configurado, reintenta la petición y, si SAP responde 2xx en el segundo intento, devuelve el resultado correctamente

#### Scenario: SAP responde 429 de forma persistente hasta agotar reintentos

- **WHEN** SAP devuelve HTTP 429 en todos los intentos configurados
- **THEN** el cliente lanza un error normalizado de throttle tras el último reintento, sin realizar llamadas adicionales

### Requirement: Throttle global limita la concurrencia hacia SAP

El cliente SAP SHALL aplicar un throttle global que limite el número de peticiones
OData concurrentes hacia SAP. El límite MUST ser configurable. Peticiones que
superan el límite MUST esperar en cola hasta que haya capacidad disponible.

#### Scenario: Concurrencia al límite configura la cola de espera

- **WHEN** se emiten simultáneamente más peticiones que el límite configurado
- **THEN** las peticiones que exceden el límite esperan en cola y se ejecutan en orden FIFO una vez que el slot queda libre

### Requirement: La credencial SAP se almacena cifrada en SOPS

El secret de acceso a SAP SHALL almacenarse cifrado en SOPS, descifrable en runtime.
El client_id + client_secret de la Communication Arrangement es una credencial
OUTBOUND; MUST NOT almacenarse hasheada con bcrypt ni en texto plano en ningún
entorno.

#### Scenario: Arranque con secret SOPS correcto

- **WHEN** el adaptador Public Cloud arranca y el runtime descifra la credencial SOPS correctamente
- **THEN** el adaptador inicializa su configuración y puede adquirir tokens de SAP

#### Scenario: Credencial ausente o no descifrable

- **WHEN** la credencial SOPS no está presente o no puede descifrarse en el entorno
- **THEN** el adaptador lanza un error de configuración en bootstrap, no en la primera llamada, y la aplicación no arranca

