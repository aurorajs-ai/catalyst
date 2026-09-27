---
id: T-207
title: Invalidar la caché de Key-Value al actualizar o borrar una clave
status: Done
assignee: []
created_date: '2026-09-27 17:06'
updated_date: '2026-09-27 20:42'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:tools'
dependencies: []
references:
  - T-201
priority: medium
type: bug
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al editar desde la pantalla de Key-Value una clave con `isCached: true`, la base de datos guarda el valor nuevo, pero el backend sigue devolviendo el antiguo hasta el siguiente reinicio. La caché es en memoria y no caduca nunca (`CacheModule.register({ isGlobal: true, ttl: 0 })` en `backend/src/@aurora/shared.module.ts:20`).

Evidencia: sesión de T-201 (2026-09-27). Se cambió `BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID` en la pantalla (`updated_at` 19:01:39 en `tools_key_value`) y la creación de un contacto del portal siguió fallando con el id antiguo (`OAuthClient with id: 027c4458-… not found`) hasta reiniciar el backend. `ToolsUpdateKeyValueByIdHandler` (`application/update/tools-update-key-value-by-id.handler.ts`) persiste y solo usa `ToolsKeyValueConfigService` para cifrar `SECRET`; no invalida la clave `tools:kv:<key>`. Solo `ToolsKeyValueConfigService.setKeyValue()` mantiene la caché coherente. Los handlers de borrado tampoco la invalidan.

Hecho cuando: toda escritura de una clave por la API (actualizar por id, actualizar en masa si existe, borrar por id y en masa) deja la caché coherente, así que la siguiente lectura con `getKeyValue()` devuelve el valor nuevo sin reiniciar. Un cambio de `key` invalida también la entrada de la clave anterior.

Test command: pnpm --filter aurora-back test src/@app/tools/key-value/

Files to touch:
- backend/src/@app/tools/key-value/application/
- backend/src/@app/tools/key-value/shared/services/tools-key-value-config.service.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Actualizar por id una clave con isCached true hace que la siguiente lectura con getKeyValue devuelva el valor nuevo sin reiniciar
- [x] #2 Borrar una clave (por id y en masa) elimina su entrada de la caché
- [x] #3 Cambiar el campo key invalida también la entrada de la clave anterior
- [x] #4 Cada caso tiene un test que falla si se quita la invalidación
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Añadir invalidateCache(key) a ToolsKeyValueConfigService (cacheManager.del con el mismo prefijo tools:kv:). Llamarlo desde ToolsUpdateKeyValueByIdHandler tras persistir (invalida la clave ANTIGUA, cubre valor/tipo/isCached/rename), y desde ToolsDeleteKeyValueByIdHandler y ToolsDeleteKeyValuesHandler tras borrar (usando el registro ya cargado antes del delete). TDD: tests primero en los spec ya existentes de config service y update handler, mas specs nuevos para los dos delete handlers (no existian). Sin cambios en create (sin entrada de cache que invalidar).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia: pnpm --filter aurora-back test src/@app/tools/key-value/ -> 6 ficheros, 51 tests, todos en verde. Se anadio ToolsKeyValueConfigService.invalidateCache(key), llamado desde ToolsUpdateKeyValueByIdHandler tras persistir (invalida la clave anterior, cubre AC1 y AC3, test en tools-update-key-value-by-id.handler.spec.ts), desde ToolsDeleteKeyValueByIdHandler y ToolsDeleteKeyValuesHandler tras borrar (AC2, tests nuevos tools-delete-key-value-by-id.handler.spec.ts y tools-delete-key-values.handler.spec.ts). TDD: los 5 tests nuevos se vieron fallar en rojo antes de escribir la implementacion (invalidateCache is not a function / mock sin llamadas), luego en verde tras el cambio minimo, cumpliendo AC4.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-207/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-27 17:49
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/334
---

created: 2026-09-27 20:42
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
