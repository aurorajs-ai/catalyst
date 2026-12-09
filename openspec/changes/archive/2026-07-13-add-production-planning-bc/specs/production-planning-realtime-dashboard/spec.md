# Spec — production-planning-realtime-dashboard

## ADDED Requirements

### Requirement: Infraestructura WebSocket instalada
El backend SHALL incorporar `@nestjs/websockets` y `@nestjs/platform-socket.io`, y el frontend `socket.io-client`, como dependencias del proyecto — primer gateway WebSocket del repo. La instalación no SHALL romper el build de ninguno de los dos stacks.

#### Scenario: Los stacks compilan con las dependencias nuevas
- **WHEN** se instalan las dependencias y se ejecutan los builds de backend y frontend
- **THEN** ambos builds pasan con las nuevas dependencias resueltas

### Requirement: Gateway production-dashboard con autenticación en el handshake
El gateway `production-dashboard` SHALL exponerse en el namespace `/production-dashboard` y validar un JWT RS256 en `handleConnection`, rechazando la conexión cuando el token falte o sea inválido. SHALL extraer el account id del payload y unir el socket a la room `account:<id>`. La verificación del token SHALL resolverse reutilizando el verificador de `@aurora/modules/authentication` si expone uno RS256, o mediante un port en `@aurora` + adapter en app (HR-PORTS-001), evitando duplicar el patrón manual de lectura de clave del legacy salvo que no exista alternativa. El gateway SHALL estructurarse con la convención Catalyst (subcarpetas, sin `<flow>.module.ts`) y registrarse por barrel-and-spread en el `production-planning.module.ts` generado (HR-FLOWS-001).

#### Scenario: Conexión sin token válido se rechaza
- **WHEN** un cliente abre el socket sin un JWT RS256 válido
- **THEN** el gateway rechaza la conexión

#### Scenario: Conexión válida se une a su room
- **WHEN** un operario conecta con un JWT válido
- **THEN** el socket se une a la room `account:<accountId>` extraído del payload

### Requirement: Snapshot inicial de positions al conectar
El gateway SHALL emitir `positions:initial` al operario recién conectado con sus positions activas (header en `PROVISIONED`/`IN_PROGRESS`/`ON_HOLD`, incluyendo `productionCenter` y `product` del header, filtradas por `accounts.id = accountId`).

#### Scenario: El operario recibe sus positions al conectar
- **WHEN** un operario con positions activas conecta
- **THEN** recibe el evento `positions:initial` con sus positions y las relaciones `productionCenter`/`product` pobladas

### Requirement: Push en vivo cableado a los eventos de dominio
El sistema SHALL invocar `notifyPositionChange(accountIds)` del gateway suscribiéndose a los eventos de dominio `created`/`updated` de `production-order-position`, re-emitiendo `positions:refresh` a las rooms de los operarios afectados. Este cableado corrige el bug heredado del legacy (donde `notifyPositionChange` nunca se invocaba) y SHALL resolverse sin acoplar el dominio al gateway (port/adapter o suscripción a eventos CQRS, HR-PORTS-001).

#### Scenario: Un cambio de position notifica a sus operarios
- **WHEN** se crea o actualiza un `production-order-position` asignado a operarios
- **THEN** el gateway emite `positions:refresh` a las rooms `account:<id>` de esos operarios

#### Scenario: notifyPositionChange está realmente invocado
- **WHEN** se busca en el código quién invoca `notifyPositionChange`
- **THEN** existe al menos un invocador fuera del propio fichero del gateway (suscriptor de los eventos de `production-order-position`)
