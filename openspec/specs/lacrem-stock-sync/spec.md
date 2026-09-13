## Purpose

Esta capability implementa la sincronización programada de cantidades de stock desde SAP hacia
Lacrem: un cron configurable extrae los datos de stock de la vista analítica de SAP (autenticando
con un token OAuth2 `client_credentials` cacheado), los transforma y agrega por centro y material,
y los envía a la API de Lacrem mediante HTTP Basic. Cubre además las garantías operativas
necesarias para ejecutarlo con seguridad en producción — reintentos con espera ante fallos, un
advisory lock de PostgreSQL para que solo una instancia ejecute por disparo en despliegues
multi-instancia, y la persistencia de cada intento a través de la capability `lacrem-shipment-log`.

## Requirements

### Requirement: Sincronización programada de stock

El sistema SHALL ejecutar la sincronización de stock SAP→Lacrem de forma programada
mediante un cron job configurable por variable de entorno, y SHALL poder activarse o
desactivarse sin desplegar código.

#### Scenario: Ejecución diaria programada

- **WHEN** se alcanza la hora definida por `LACREM_SCHEDULER_CRON` y `LACREM_SCHEDULER_ENABLED` es `true`
- **THEN** el orquestador dispara el flujo pull→transform→push una vez

#### Scenario: Scheduler desactivado

- **WHEN** `LACREM_SCHEDULER_ENABLED` es `false`
- **THEN** el cron no dispara ninguna ejecución

### Requirement: Autenticación de integración contra SAP

El sistema SHALL obtener un token OAuth2 `client_credentials` contra SAP UAA antes de
consultar la vista analítica, SHALL cachear el token en memoria reutilizándolo hasta su
expiración (con un margen de seguridad) y SHALL renovarlo automáticamente una sola vez si
SAP responde `401`.

#### Scenario: Reutilización de token vigente

- **WHEN** existe un token cacheado que no ha expirado (descontado el margen)
- **THEN** el sistema reutiliza ese token sin pedir uno nuevo

#### Scenario: Renovación tras 401

- **WHEN** SAP responde `401` con el token actual
- **THEN** el sistema invalida el token, solicita uno nuevo y reintenta la petición una vez

### Requirement: Transformación de datos de stock

El sistema SHALL transformar los registros recibidos de SAP al formato esperado por
Lacrem agrupando por la clave compuesta centro+material y sumando las tres cantidades
(libre utilización, calidad, bloqueado), y SHALL descartar los registros cuyo centro
(`WERKS`) esté vacío. (Implementa las reglas de negocio nuevas declaradas en el proposal
para `lacrem/shipment`.)

#### Scenario: Agrupación y suma por centro+material

- **WHEN** varios registros de SAP comparten el mismo centro y material
- **THEN** se colapsan en un único registro cuyas cantidades son la suma de las cantidades de origen

#### Scenario: Descarte de centro vacío

- **WHEN** un registro de SAP tiene el centro (`WERKS`) vacío
- **THEN** ese registro se descarta y no se incluye en el envío a Lacrem

### Requirement: Envío a la API de Lacrem

El sistema SHALL enviar los datos transformados a la API de Lacrem mediante un POST con
autenticación HTTP Basic, envolviendo los registros bajo la clave `stock`.

#### Scenario: Envío correcto

- **WHEN** existen registros válidos tras la transformación
- **THEN** el sistema hace POST a la URL de Lacrem con credenciales Basic y cuerpo `{ stock: [...] }`

### Requirement: Política de reintentos

El sistema SHALL reintentar una ejecución fallida hasta 3 intentos en total, esperando 15
minutos entre intentos, y tras agotar los reintentos SHALL propagar el error. (Implementa
la regla de negocio nueva de reintentos declarada en el proposal para `lacrem/shipment`.)

#### Scenario: Reintento tras fallo

- **WHEN** un intento de envío falla
- **THEN** el sistema espera 15 minutos y vuelve a intentarlo, hasta un máximo de 3 intentos

#### Scenario: Agotamiento de reintentos

- **WHEN** los 3 intentos han fallado
- **THEN** el sistema deja de reintentar y propaga el error

### Requirement: Seguridad multi-instancia

El sistema SHALL garantizar que, con varias instancias del backend corriendo, solo una
ejecute la sincronización por disparo, usando un advisory lock de PostgreSQL dentro de una
transacción Sequelize (mismo mecanismo que `TokenRetentionService`).

#### Scenario: Disparo concurrente en varias instancias

- **WHEN** dos instancias alcanzan el disparo del cron a la vez
- **THEN** solo la instancia que adquiere el advisory lock ejecuta la sincronización; la otra no hace nada

### Requirement: Persistencia de la traza de ejecución

El sistema SHALL registrar cada intento (éxito o fallo) como un `Shipment`, reutilizando
el handler `create` generado del agregado, almacenando estado, número de intento, payload
enviado (en éxito) y respuesta o mensaje de error.

#### Scenario: Registro de intento exitoso

- **WHEN** un envío a Lacrem termina con éxito
- **THEN** se crea un `Shipment` con estado `SUCCESS`, el número de intento, el payload enviado y la respuesta

#### Scenario: Registro de intento fallido

- **WHEN** un envío a Lacrem falla
- **THEN** se crea un `Shipment` con estado `FAIL`, el número de intento y el mensaje de error
