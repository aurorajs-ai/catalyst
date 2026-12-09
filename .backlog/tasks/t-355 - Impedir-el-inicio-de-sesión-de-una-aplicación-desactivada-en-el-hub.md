---
id: T-355
title: Impedir el inicio de sesión de una aplicación desactivada en el hub
status: Done
assignee: []
created_date: '2026-11-02T23:49:00Z'
updated_date: '2026-11-03T10:06:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:hub
  - bc:o-auth
milestone: m-25
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/615
  - https://github.com/avvale/aurora-catalyst/pull/631
priority: high
type: bug
ordinal: 226001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Detectado al documentar hub (PR #615). Desactivar una aplicación en el hub (`HubApp.isActive = false`) no impide que sus usuarios inicien sesión: `isActive` no llega al `OAuthClient` ni a la `OAuthApplication`, y `o-auth-resolve-application-client.function.ts:36` solo comprueba `client.isActive`. La descripción de `blueprint/hub/app.aurora.yaml` afirma lo contrario, así que el administrador cree haber cortado el acceso.

Hay que decidir dónde vive la fuente de verdad: propagar `HubApp.isActive` al cliente o a la aplicación OAuth, o comprobarlo en la resolución del cliente sin que o-auth dependa de hub (o-auth no puede importar hub: hub es su consumidor).

Test command: pnpm --filter aurora-back test src/@app/hub/app/

Files to touch:
- backend/src/@app/hub/app/
- backend/src/@app/o-auth/shared/functions/o-auth-resolve-application-client.function.ts
- blueprint/hub/app.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con la aplicación del hub desactivada, el inicio de sesión y la emisión de tokens de esa aplicación fallan (BR-HUB-APP-018)
- [x] #2 Al reactivarla, el inicio de sesión vuelve a funcionar (BR-HUB-APP-018)
- [x] #3 Con la aplicación desactivada, no aparece en el launchpad; al reactivarla, vuelve a aparecer (BR-HUB-APP-018)
- [x] #4 Una aplicación creada como inactiva nace con sus clientes OAuth inactivos (BR-HUB-APP-018)
- [x] #5 o-auth no importa ningún módulo de hub
- [x] #6 La descripción de app.aurora.yaml coincide con el comportamiento
- [x] #7 /security-review ejecutado sobre el diff, sin hallazgos confirmados abiertos
- [x] #8 Procesos y reglas de negocio de `hub` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — actualizados hub.register-app (cita BR-HUB-APP-018); reglas BR-HUB-APP-014, BR-HUB-APP-016, BR-HUB-APP-018
- [x] #9 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios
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
Experimento T-351: sigue doc-14 (vía directa con plan), por orden del propietario (2026-11-03).

## 1. Consulta de catálogos

- Reglas de negocio:
  - BR-OAUTH-CLIENT-001 (active, blocking): un OAuthClient inactivo se trata como inexistente en /authorize, authorization_code, client_credentials y refresh_token. Ya cubre toda la emisión; el fallo es que HubApp.isActive no llega al cliente.
  - BR-HUB-APP-006 (active, blocking): create-app es la única ruta que provisiona y delete-app la única que deprovisiona; el caso 5 dice que el update no reprovisiona ni deprovisiona. Cambiar `OAuthClient.isActive` no es ninguna de las dos: sin contradicción.
  - BR-HUB-APP-014 (active): provisión atómica en create-app. Hoy el adaptador crea el cliente con `isActive: true` fijo (`o-auth-application-provisioner.adapter.ts:119`), aunque la HubApp nazca inactiva.
  - BR-HUB-APP-016 (active, blocking): el launchpad filtra por `hub.app.<code>.access`; no mira `isActive`.
- Reglas del harness por ruta: HR-PERSISTENCE-001, HR-ACL-001, HR-BRIDGES-004 (activa), HR-CODEGEN-001, HR-MODES-001, HR-FLOWS-001, HR-BARRELS-*. Ningún VIOLATE.

## 2. Declaraciones

- Procesos afectados: None (ningún paso de `hub.register-app` cambia; se confirma con /processes:check al cerrar).
- Reglas de negocio:
  - Nueva BR-HUB-APP-018: una HubApp desactivada no da acceso: sus clientes OAuth propios quedan inactivos (login y emisión fallan por BR-OAUTH-CLIENT-001) y no aparece en el launchpad; reactivarla devuelve ambas cosas.
  - Extiende BR-HUB-APP-016 (nuevo caso: app inactiva omitida aunque haya permiso, enlace a 018) y BR-HUB-APP-014 (el cliente nace con el `isActive` de la HubApp). La forma (edición o derogación con sucesora) la decide el workflow de `business-rules-guard`.
  - Mantiene BR-HUB-APP-006 y BR-OAUTH-CLIENT-001.
- Reglas del harness: HR-BRIDGES-004 COMPLY (método nuevo en el puerto existente de `@bridges/o-auth/application`; o-auth no importa hub); HR-PERSISTENCE-001 COMPLY (el delta sigue con `Obj.diffAtomic`); HR-ACL-001 COMPLY (tipos de `@api/graphql`); HR-CODEGEN-001 COMPLY (se editan los ficheros generados).

## 3. Diseño

- A (elegido): propagar. `IOAuthApplicationProvisioner.setActive(applicationId, isActive, options)` actualiza `isActive` de los clientes PROPIOS de la aplicación (mismo filtro de clientes compartidos que `deprovision`), dentro de la transacción del llamador. `HubUpdateAppByIdHandler` abre una transacción y lo llama solo cuando el delta contiene `isActive`. `provision` recibe el `isActive` de la HubApp. Pros: reutiliza la comprobación que ya hacen los cuatro flujos; o-auth no cambia su lógica. Contras: dos indicadores; reactivar la HubApp reactiva un cliente desactivado a mano en o-auth.
- B (descartado): o-auth define un puerto de política que hub implementa y se consulta en cada resolución. Pros: una sola fuente de verdad. Contras: puerto nuevo en sentido inverso (artefacto arquitectónico), una lectura más por token y cambios en cuatro flujos.
- Launchpad: `hubGetApps` añade `app.isActive` al filtro (decisión del propietario, 2026-11-03).
- Fuera de alcance: los access tokens ya emitidos caducan solos (igual que en deprovision, D5); los refresh tokens fallan por BR-OAUTH-CLIENT-001.
- Test: Vitest unitario. `pnpm --filter aurora-back test src/@app/hub/app/` y `src/@bridges/o-auth/application/`.

## 4. Pasos (TDD: test rojo antes de cada implementación)

1. Adaptador `setActive`: test que exige actualizar solo los clientes propios, en la transacción, y fallar sin transacción → implementar en puerto + adaptador.
2. Adaptador `provision`: test que exige `isActive` del input en el cliente → añadir `isActive` a `OAuthProvisionInput`.
3. `HubCreateAppHandler`: test que pasa `payload.isActive` al provisionador → implementar.
4. `HubUpdateAppByIdHandler`: tests (cambia isActive → setActive en la misma transacción; no cambia → no se llama) → implementar.
5. `HubGetAppsHandler`: test (app inactiva con permiso → omitida) → implementar.
6. Descripción de `isActive` en `blueprint/hub/app.aurora.yaml` alineada con el comportamiento.
7. Reglas: BR-HUB-APP-018 y extensiones con `business-rules-guard`; `@rule` en el JSDoc de cada función tocada.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de los criterios

- #1: `o-auth-application-provisioner.adapter.ts:246` (`setActive` pone inactivos los clientes propios) + `hub-update-app-by-id.handler.ts:111-129` (misma transacción); los flujos ya rechazan el cliente inactivo (BR-OAUTH-CLIENT-001: `o-auth-resolve-application-client.function.ts:36`, `o-auth-create-token-refresh.service.ts:93`). Tests: suite `setActive()` del adaptador y tests de desactivar del update.
- #2: mismo camino con `isActive=true`; test «reactivating propagates true».
- #3: `hub-get-apps.handler.ts:87` (`app.isActive !== false`); test `(filter-5)`.
- #4: `hub-create-app.handler.ts:123` (`payload.isActive ?? true`) + `adapter.ts:122`; tests `it.each([true,false])` y «omits isActive».
- #5: grep sin imports de `@app/hub`, `@bridges/hub` ni `@api/hub` en `@app/o-auth` ni `@bridges/o-auth`; el método vive en el puerto existente de `@bridges/o-auth/application`.
- #6: `blueprint/hub/app.aurora.yaml:89` y sus copias (4 DTO, `hub-app.graphql`, `aurora.types.ts`, espejo del CLI).
- #7: `/security-review` en contexto nuevo: sin hallazgos. El plugin automático señaló la reactivación de un cliente desactivado a mano: es el contra aceptado del diseño A, sin escalada (exige `hub.app.update`).
- #8: `/processes:check` → `hub.register-app` cita BR-HUB-APP-018 (`blueprint/hub/processes.yaml`); `/business-rules:check` → nuevas o ampliadas 014, 016, 018; manual `hub.app` (es/en) actualizado.
- #9: `o-auth` sin cambios: el diff no toca `@app/o-auth`; BR-OAUTH-CLIENT-001 se mantiene.
- DoD #1: `pnpm --filter aurora-back test src/@app/hub/app/` → 188 passed; `src/@bridges/o-auth/application/` → 30 passed.
- DoD #2: `hr:lint-barrels` sin violaciones (hook pre-commit); Prettier limpio en el diff salvo un aviso de `hub-create-app.handler.ts` que ya existe en `origin/main` (línea ajena).
- Puertas de CI previas al push: `node scripts/packager/publish.mjs` (espejo limpio), `pnpm cli:test` 5024 passing, `pnpm test:packager` 509 pass.

## Experimento T-351 — judgment-day por ronda

- Ronda 1 (dos jueces: escritura entre BC): 2 hallazgos graves verificados — CRITICAL espejo del CLI sin regenerar; WARNING (real) create por REST sin `isActive`. Refutados: apps ya inactivas (0 filas medidas), `isActive: null`, `Origen`.
- Ronda 2 (dos jueces sobre el delta): 0 hallazgos; registro de la ronda 1 resuelto.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; trabajada en sesión con el propietario (experimento T-351, doc-14)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: corrección de triaje, otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #631
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-03T09:16:00Z

---

2026-11-03: el propietario ordena seguir doc-14 (Experimento T-351). Diseño A: propagar HubApp.isActive a los clientes OAuth propios con IOAuthApplicationProvisioner.setActive, y ocultar la app inactiva del launchpad (decisión del propietario). Criterios reescritos para nombrar BR-HUB-APP-018; se añaden el launchpad (#3) y la creación como inactiva (#4).

---

created: 2026-11-03T10:06:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
