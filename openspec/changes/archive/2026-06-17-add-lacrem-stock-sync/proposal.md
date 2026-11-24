## Why

El proyecto externo `lacrem-datasphere-adapter` (NestJS + Prisma autónomo) es un
job diario que sincroniza stock desde SAP Datasphere hacia la API de Lacrem y
deja traza de cada ejecución. Hoy vive fuera de nuestra plataforma, con su propia
autenticación de usuarios, su propia base de datos y su propio deploy. Migrarlo a
Aurora Catalyst elimina esa duplicación: la autenticación de usuario pasa a IAM/OAuth
corporativo y la persistencia/observabilidad se unifican bajo nuestra arquitectura.

## What Changes

- Se crea un nuevo bounded context `lacrem` con un agregado `Shipment` (log de
  ejecuciones de la sincronización), modelado en `blueprint/lacrem/shipment.aurora.yaml`
  y generado con `catalyst generate` (CRUD full-stack: backend GraphQL/REST + frontend
  list/detail = el dashboard de consulta).
- Se porta el flujo de integración a medida como servicios en
  `@app/lacrem/shared/services/`, siguiendo el patrón de cron ya en producción
  (`TokenRetentionService`):
  - cliente SAP Datasphere (pull de la vista analítica),
  - gestión del token OAuth2 `client_credentials` contra SAP UAA, con caché,
  - mapper de transformación (agrupa por centro+material, suma cantidades, descarta
    centros vacíos),
  - cliente push a la API de Lacrem (HTTP Basic),
  - orquestador `@Cron` con reintentos (3 intentos, 15 min entre cada uno) que persiste
    un `Shipment` por intento mediante el handler `create` generado.
- Se añade seguridad multi-instancia (advisory lock de PostgreSQL dentro de transacción
  Sequelize), igual que `TokenRetentionService`.
- Se añaden las variables de entorno `LACREM_*` (URLs y credenciales SAP/Lacrem,
  expresión cron, flag de activación) a `backend/.env`, gestionado con SOPS.
- **NO se migra** la gestión de usuarios ni la autenticación JWT propia del origen
  (tabla `users`, `AuthService`, `JwtStrategy`, `JwtAuthGuard`): la cubre IAM/OAuth.

## Capabilities

### New Capabilities

- `lacrem-stock-sync`: el flujo programado pull→transform→push entre SAP Datasphere
  y la API de Lacrem, incluyendo autenticación de integración (token SAP), reglas de
  transformación, política de reintentos y persistencia de la traza de cada ejecución.
- `lacrem-shipment-log`: el agregado `Shipment` que registra cada ejecución
  (estado, intento, payload enviado, respuesta) y su consulta paginada/filtrada
  (list + detail) para observabilidad.

### Modified Capabilities

<!-- Ninguna: el BC `lacrem` es nuevo y no modifica requisitos de specs existentes. -->

## Business rules affected

None de tipo existente (el BC `lacrem` no tenía reglas previas).

### Nuevas

- BR-LACREM-SHIPMENT en `lacrem/shipment` — La sincronización agrupa los registros de SAP por
  centro+material y suma las cantidades (libre utilización, calidad, bloqueado).
- BR-LACREM-SHIPMENT en `lacrem/shipment` — Los registros con centro (WERKS) vacío se descartan y no se
  envían a Lacrem.
- BR-LACREM-SHIPMENT en `lacrem/shipment` — Un envío fallido se reintenta hasta 3 veces con 15 minutos de
  espera entre intentos; cada intento (éxito o fallo) queda registrado como un
  `Shipment`.

## Harness rules applicable

- `HR-CODEGEN-001` COMPLY — se edita el `@api/lacrem/lacrem.module.ts` generado para
  añadir `ScheduleModule.forRoot()` y los providers del cron; la reconciliación `.origin`
  preserva el cambio. No se crea ningún módulo paralelo.
- `HR-MODULES-001` COMPLY — no se crea shadow module; los servicios a medida se registran
  como providers en el módulo generado del BC.
- `HR-FLOWS-001` COMPLY — el flujo no expone transporte HTTP (se dispara por cron), por lo
  que no usa la estructura `flows/`; sigue el patrón `shared/services/` del
  `TokenRetentionService`, registrado por barrel-and-spread sin duplicar dispatch.
- `HR-ACL-001` COMPLY — las respuestas de SAP y de Lacrem se tipan con DTOs/interfaces
  propias, sin `as unknown as` double cast.
- `HR-MODES-001` COMPLY — migración 1:1 en solution mode; se porta lo que existe sin
  generalizar de más.
- `HR-BARRELS-001` COMPLY — los servicios se importan vía barrel del BC.
- `HR-PORTS-001`, `HR-BRIDGES-001`, `HR-BARRELS-002`, `HR-MODGRAPH-001` — no aplican: el
  flujo es BC-local (no hay dependencia cross-BC ni cross-layer `@aurora`↔`app`, ni se
  tocan `@bridges/` o el módulo de authentication).

## Impact

- **Esquema**: nuevo `blueprint/lacrem/shipment.aurora.yaml`.
- **Backend generado**: `@api/lacrem/**` y `@app/lacrem/**` (CRUD `Shipment`), más el
  `lacrem.module.ts` con `ScheduleModule` y los providers del cron.
- **Backend a medida**: `@app/lacrem/shared/services/` (5 servicios: sap-auth,
  datasphere, mapper, push, sync orquestador).
- **Frontend generado**: módulo `lacrem/shipment` (list + detail) = dashboard de consulta.
- **Config/secrets**: nuevas `LACREM_*` env vars en `backend/.env` (SOPS).
- **Dependencias**: `@nestjs/schedule` (ya instalado), `HttpService`/`@nestjs/axios`
  (ya disponible global vía `SharedModule`), `CACHE_MANAGER` (ya global).
- **Fuera de alcance**: usuarios y autenticación del origen (los cubre IAM/OAuth).
