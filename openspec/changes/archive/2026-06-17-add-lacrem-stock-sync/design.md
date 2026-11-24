## Context

`lacrem-datasphere-adapter` es un servicio NestJS+Prisma autónomo que, mediante un cron
diario, hace pull de una vista analítica de SAP Datasphere, transforma los datos y los
empuja a la API de Lacrem, registrando cada ejecución en una tabla `shipments`. Se migra a
Aurora Catalyst para unificar persistencia, observabilidad y autenticación de usuario
(IAM/OAuth) y eliminar el deploy y la BD propios.

Estado actual del destino (verificado en exploración):

- `@nestjs/schedule` ya instalado; existe UN cron en producción (`TokenRetentionService` en
  `@app/o-auth/shared/services/`) que sirve de molde: provider no exportado,
  `ScheduleModule.forRoot()` a nivel de BC, advisory lock `pg_try_advisory_xact_lock`
  dentro de transacción Sequelize.
- `HttpService` (`@nestjs/axios`) y `CACHE_MANAGER` ya están disponibles global vía
  `SharedModule`.
- Config con `@nestjs/config` global (acceso plano `configService.get`), secretos con SOPS
  sobre `backend/.env`.

## Goals / Non-Goals

**Goals:**

- Reproducir 1:1 la funcionalidad del adapter: pull SAP → transform → push Lacrem →
  traza, con la misma política de reintentos y los mismos endpoints/credenciales.
- Modelar `Shipment` como agregado Aurora generado (CRUD full-stack = dashboard de consulta).
- Encajar el flujo en patrones existentes sin introducir arquitectura nueva.

**Non-Goals:**

- Migrar usuarios ni autenticación JWT del origen (los cubre IAM/OAuth).
- Cambiar la lógica de transformación, el destino o las credenciales (es migración, no rediseño).
- Exponer un endpoint HTTP que dispare la sincronización manualmente (el origen no lo tiene).

## Decisions

**D1 — El cron sigue el patrón `TokenRetentionService`, no el de `flows/`.**
El flujo se dispara por cron, no por HTTP, así que NO usa la estructura `@api|@app/<bc>/flows/`
(esa es para transportes HTTP, `HR-FLOWS-001`). Vive en `@app/lacrem/shared/services/` como
providers no exportados, con `ScheduleModule.forRoot()` añadido al `@api/lacrem/lacrem.module.ts`
generado. Editar el módulo generado directamente es el patrón correcto (`HR-CODEGEN-001`,
`HR-MODULES-001`): nada de shadow module. _Alternativa descartada:_ crear `flows/` — añade
transporte HTTP que no necesitamos y viola la semántica de `HR-FLOWS-001`.

**D2 — Descomposición en 5 servicios de responsabilidad única:**

```
lacrem-sap-auth.service.ts      → token OAuth2 client_credentials + caché (CACHE_MANAGER) + retry 401
lacrem-datasphere.service.ts    → pull de la vista analítica (HttpService, Bearer)
lacrem-stock.mapper.ts          → transform puro: agrupar(centro+material) + sumar + filtrar WERKS vacío
lacrem-push.service.ts          → POST a Lacrem (HttpService, HTTP Basic)
lacrem-shipment-sync.service.ts → orquestador @Cron: advisory lock, reintentos, persiste Shipment
```

Refleja la separación del origen (`sap-auth` / `datasphere` / `mapper` / `integration`+`scheduler`).

**D3 — La persistencia del `Shipment` reutiliza el handler `create` generado** (decisión del
usuario). El orquestador inyecta el handler `create` del agregado y lo invoca por intento. No
se accede al repositorio directamente: respeta la capa de aplicación generada y sus decoradores.

**D4 — Seguridad multi-instancia con advisory lock** (decisión del usuario), copiando el
mecanismo de `TokenRetentionService`: `pg_try_advisory_xact_lock(<clave>)` dentro de
`sequelize.transaction()`. Si el lock no se adquiere, la instancia no ejecuta.

**D5 — Reintegros 3 intentos / 15 min** (decisión del usuario), 1:1 con el origen. Cada intento
(éxito o fallo) genera un `Shipment`.

**D6 — Token SAP cacheado en `CACHE_MANAGER`.** No hay precedente de cachear un token
`client_credentials`; se añade siguiendo el uso de cache-manager ya presente (margen de 60s
antes de expiración, renovación única tras `401`).

**D7 — Tipado de respuestas externas sin double cast** (`HR-ACL-001`): se definen interfaces/DTOs
para la respuesta OData de SAP y para la respuesta de Lacrem; el narrowing es explícito, nunca
`as unknown as`.

**D8 — Config y secretos.** Nuevas env vars `LACREM_*` (URLs/credenciales SAP y Lacrem, cron,
flag) en `backend/.env` (SOPS), consumidas con `configService.get`. No se introduce esquema de
config tipado (se sigue la convención plana existente).

**D9 — Estrategia de test (runner `pnpm --filter aurora-back test`, Jest).** TDD activo sobre la
lógica a medida:

- `lacrem-stock.mapper.ts` — máxima prioridad: es función pura; test-first sobre agrupación,
  suma de las 3 cantidades y descarte de `WERKS` vacío (cubre las BR nuevas).
- `lacrem-sap-auth.service.ts` — caché de token vigente, renovación tras `401`.
- `lacrem-shipment-sync.service.ts` — orquestación: secuencia de reintentos (3/15min con timers
  fake) y creación de `Shipment` por intento (handler `create` mockeado).
- El CRUD generado de `Shipment` NO se testea (artefacto `@aurora-catalyst-generated`); el
  advisory lock y la integración HTTP real se validan por code-review + smoke, no por unit test.

## Risks / Trade-offs

- **Token SAP en caché de instancia (no compartida)** → con multi-instancia, cada pod pide su
  propio token; aceptable (SAP UAA lo permite) y es el comportamiento del origen. Mitigación: si
  se vuelve problema, mover a caché distribuida.
- **`@Cron` + decoradores Aurora dificultan el unit test del orquestador** (gotcha conocido del
  proyecto con ts-jest/ESM y `@Auth`) → Mitigación: testear la lógica pura (mapper, retry)
  directamente y dejar el wiring del cron a code-review + smoke.
- **Timeout largo en push (5 min) y reintentos de 15 min** → una ejecución puede solaparse con la
  siguiente si fallara repetidamente; el advisory lock por disparo lo acota. Mitigación: el lock
  garantiza ejecución única por instancia/tick.
- **Credenciales SAP/Lacrem en `.env`** → tocan superficie de secretos; se gestionan con SOPS y se
  revisan en el security-gate.

## Migration Plan

1. Crear `blueprint/lacrem/shipment.aurora.yaml` y `catalyst generate` (backend + frontend).
2. Implementar los 5 servicios a medida (TDD sobre mapper/auth/retry).
3. Enganchar `ScheduleModule` + providers en `@api/lacrem/lacrem.module.ts` generado.
4. Añadir `LACREM_*` a `backend/.env` (SOPS).
5. Verificación (security-review por superficie de secretos + `/code-review`), luego archive.

**Rollback:** el flag `LACREM_SCHEDULER_ENABLED=false` desactiva el cron sin desplegar; el
módulo `lacrem` es aditivo (no toca otros BC), por lo que revertir es eliminar el BC.

## Open Questions

- Ninguna abierta: las 4 decisiones de diseño (persistencia, multi-instancia, reintentos,
  endpoints) fueron cerradas con el usuario antes de esta propuesta.
