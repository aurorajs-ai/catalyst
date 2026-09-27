---
id: T-207
title: Invalidar la caché de Key-Value al actualizar o borrar una clave
status: Queued
assignee: []
created_date: '2026-09-27 17:06'
updated_date: '2026-09-27 17:17'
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
- [ ] #1 Actualizar por id una clave con isCached true hace que la siguiente lectura con getKeyValue devuelva el valor nuevo sin reiniciar
- [ ] #2 Borrar una clave (por id y en masa) elimina su entrada de la caché
- [ ] #3 Cambiar el campo key invalida también la entrada de la clave anterior
- [ ] #4 Cada caso tiene un test que falla si se quita la invalidación
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
