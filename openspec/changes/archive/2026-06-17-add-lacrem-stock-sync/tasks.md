## 1. Esquema y generación del agregado Shipment (código generado — sin TDD)

- [x] 1.1 Crear `blueprint/lacrem/shipment.aurora.yaml` (BC `lacrem`, agregado `Shipment`): campos `id`, `rowId`, `executedAt` (dateTime, index), `status` (enum SUCCESS/FAIL, index), `attemptNumber` (int, default 1), `payload` (json, nullable), `response` (text, nullable), `createdAt`/`updatedAt`/`deletedAt`. Descripciones por campo.
- [x] 1.2 Ejecutar `catalyst generate` para el módulo `lacrem/shipment` (backend `@api/@app` + frontend list/detail). Verificar build backend (`pnpm --filter aurora-back build`) y frontend.
- [x] 1.3 Revisar el listado generado: filtros por `status` y `executedAt` operativos (capability `lacrem-shipment-log`).

## 2. Servicio de autenticación SAP (TDD)

- [x] 2.1 Test (rojo): `lacrem-sap-auth.service.spec.ts` — reutiliza token cacheado vigente; renueva una sola vez tras `401`; respeta margen de expiración.
- [x] 2.2 Implementar `@app/lacrem/shared/services/lacrem-sap-auth.service.ts` (OAuth2 client_credentials contra SAP UAA, caché en `CACHE_MANAGER`, tipos sin double cast `HR-ACL-001`) hasta verde; refactor.

## 3. Mapper de transformación (TDD — prioridad alta)

- [x] 3.1 Test (rojo): `lacrem-stock.mapper.spec.ts` — agrupa por centro+material y suma las 3 cantidades; descarta registros con `WERKS` vacío; mapea los ~11 campos SAP→Lacrem.
- [x] 3.2 Implementar `@app/lacrem/shared/services/lacrem-stock.mapper.ts` (función pura) hasta verde; refactor. Citar las BR nuevas con `@rule` en JSDoc (opcional).

## 4. Servicios de pull y push (integración HTTP)

- [x] 4.1 Implementar `@app/lacrem/shared/services/lacrem-datasphere.service.ts` (GET vista analítica vía `HttpService`, `Bearer` del sap-auth service; DTO tipado de la respuesta OData `{ value: [] }`).
- [x] 4.2 Implementar `@app/lacrem/shared/services/lacrem-push.service.ts` (POST a Lacrem vía `HttpService`, HTTP Basic, cuerpo `{ stock: [...] }`, timeout 5 min; DTO tipado de la respuesta).

## 5. Orquestador @Cron (TDD sobre la lógica)

- [x] 5.1 Test (rojo): `lacrem-shipment-sync.service.spec.ts` — secuencia de reintentos (3 intentos, 15 min entre cada uno con timers fake); crea un `Shipment` por intento vía handler `create` (mock); propaga error tras agotar reintentos.
- [x] 5.2 Implementar `@app/lacrem/shared/services/lacrem-shipment-sync.service.ts` hasta verde; refactor. Orquesta pull→transform→push, advisory lock `pg_try_advisory_xact_lock` en transacción Sequelize (`HR-...` patrón `TokenRetentionService`), persistencia vía handler `create` generado. El wiring del `@Cron` y el lock real quedan para code-review + smoke (gotcha ts-jest/decoradores).

## 6. Wiring del módulo y configuración (código generado editable + barrel)

- [x] 6.1 Exportar los 5 servicios por el barrel del BC (`@app/lacrem/shared/...`, `HR-BARRELS-001`).
- [x] 6.2 Editar el `@api/lacrem/lacrem.module.ts` generado: añadir `ScheduleModule.forRoot()` a `imports` y los servicios a `providers` (NO exportados), con comentario de mantenimiento manual (`HR-CODEGEN-001`, `HR-MODULES-001`; reconciliación `.origin`).
- [x] 6.3 Añadir las env vars `LACREM_*` (URLs/credenciales SAP y Lacrem, `LACREM_SCHEDULER_CRON`, `LACREM_SCHEDULER_ENABLED`) a `backend/.env` y re-cifrar con SOPS (`sops -e`).
- [x] 6.4 Smoke manual: arrancar backend, forzar una ejecución (cron de prueba o invocación directa del orquestador en dev) y verificar que se crea un `Shipment` y llega el push.

## 7. Puertas de calidad (contexto fresco — NO el implementador)

- [x] 7.1 `/security-review` sobre el diff (superficie de secretos/SOPS + manejo de token de integración). Corregir hallazgos confirmados ANTES de la verificación final.
- [x] 7.2 `judgment-day` (doble review ciego → fix → re-juicio) sobre el cambio completo, incluida la CALIDAD de los tests (¿fallaría cada test si rompo la lógica que cubre?).

## 8. Cierre de catálogo (tras /opsx:archive)

- [x] 8.1 Ejecutar `/business-rules:promote` para crear los scaffolds de las 3 reglas nuevas declaradas en el proposal (`lacrem/shipment`).
