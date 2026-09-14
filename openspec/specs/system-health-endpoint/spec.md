## Purpose

Esta capability expone un endpoint de health check público (`GET /api/health`) que permite a
sistemas de monitorización y orquestadores verificar que el backend está operativo, sin requerir
autenticación. Además de un estado básico, reporta la versión del artefacto efectivamente
desplegado (leída una sola vez al arrancar) y protege el endpoint público con rate limiting,
dejando un contrato de respuesta extensible para añadir checks de salud adicionales (por ejemplo,
conectividad a base de datos) sin romper a los consumidores existentes.

## Requirements

### Requirement: Endpoint de health público

El backend SHALL exponer `GET /api/health` (respetando el prefijo global `api`)
sin autenticación (sin `@Auth`). El endpoint SHALL responder con HTTP 200 y un
cuerpo JSON que incluya al menos los campos `status`, `version` y `timestamp`.

#### Scenario: Respuesta correcta sin autenticación

- **WHEN** se hace `GET /api/health` sin cabecera de autorización
- **THEN** la respuesta es HTTP 200 con un JSON que contiene `status: "ok"`,
  `version` (string) y `timestamp` (ISO 8601)

### Requirement: Rate limiting del endpoint

Al ser un endpoint público, `GET /api/health` SHALL estar protegido por rate
limiting mediante `@Throttle`, siguiendo la convención de `o-auth`
(`@nestjs/throttler`, `ThrottlerModule.forRoot` a nivel de módulo). El límite
SHALL ser de 30 peticiones por ventana de 60 segundos por cliente. Superar el
límite SHALL devolver HTTP 429.

#### Scenario: Dentro del límite

- **WHEN** un cliente hace 30 peticiones a `GET /api/health` en menos de 60s
- **THEN** todas responden HTTP 200

#### Scenario: Supera el límite

- **WHEN** un cliente hace una petición 31 a `GET /api/health` dentro de la
  misma ventana de 60s
- **THEN** la respuesta es HTTP 429 (Too Many Requests)

### Requirement: La versión refleja el artefacto desplegado

El campo `version` de la respuesta SHALL leerse del `package.json` del backend
desplegado, una sola vez al arrancar la aplicación (no en cada petición). De
este modo el valor reportado corresponde a la versión del artefacto efectivamente
desplegado.

#### Scenario: Reporta la versión del package.json desplegado

- **WHEN** el backend se ha desplegado con `version: "1.0.1"` en su
  `package.json` y se hace `GET /api/health`
- **THEN** el campo `version` de la respuesta es `1.0.1`

### Requirement: Contrato de respuesta extensible

El cuerpo de respuesta SHALL tener una forma estable y extensible que permita
añadir checks de salud adicionales en el futuro (p. ej. conectividad a base de
datos) sin romper a los consumidores actuales. La ausencia de checks adicionales
hoy NO SHALL impedir una respuesta `status: "ok"` válida.

#### Scenario: Forma estable sin checks adicionales

- **WHEN** se hace `GET /api/health` y no hay checks adicionales configurados
- **THEN** la respuesta es válida con `status: "ok"` y los campos base
  (`version`, `timestamp`), sin requerir ningún campo de checks
