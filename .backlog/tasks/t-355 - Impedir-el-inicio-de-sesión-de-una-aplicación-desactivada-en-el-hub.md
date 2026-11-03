---
id: T-355
title: Impedir el inicio de sesión de una aplicación desactivada en el hub
status: In Progress
assignee: []
created_date: '2026-11-02T23:49:00Z'
updated_date: '2026-11-03T09:16:00Z'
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
priority: high
type: bug
ordinal: 226001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Detectado al documentar hub (PR #615). Desactivar una aplicación en el hub (`HubApp.isActive = false`) no impide que sus usuarios inicien sesión: `isActive` no llega al `OAuthClient` ni a la `OAuthApplication`, y `o-auth-resolve-application-client.function.ts:36` solo comprueba `client.isActive`. La descripción de `cliter/hub/app.aurora.yaml` afirma lo contrario, así que el administrador cree haber cortado el acceso.

Hay que decidir dónde vive la fuente de verdad: propagar `HubApp.isActive` al cliente o a la aplicación OAuth, o comprobarlo en la resolución del cliente sin que o-auth dependa de hub (o-auth no puede importar hub: hub es su consumidor).

Test command: pnpm --filter aurora-back test src/@app/hub/app/

Files to touch:
- backend/src/@app/hub/app/
- backend/src/@app/o-auth/shared/functions/o-auth-resolve-application-client.function.ts
- cliter/hub/app.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con la aplicación del hub desactivada, el inicio de sesión y la emisión de tokens de esa aplicación fallan (BR-HUB-APP-018)
- [ ] #2 Al reactivarla, el inicio de sesión vuelve a funcionar (BR-HUB-APP-018)
- [ ] #3 Con la aplicación desactivada, no aparece en el launchpad; al reactivarla, vuelve a aparecer (BR-HUB-APP-018)
- [ ] #4 Una aplicación creada como inactiva nace con sus clientes OAuth inactivos (BR-HUB-APP-018)
- [ ] #5 o-auth no importa ningún módulo de hub
- [ ] #6 La descripción de app.aurora.yaml coincide con el comportamiento
- [ ] #7 /security-review ejecutado sobre el diff, sin hallazgos confirmados abiertos
- [ ] #8 Procesos y reglas de negocio de `hub` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #9 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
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
6. Descripción de `isActive` en `cliter/hub/app.aurora.yaml` alineada con el comportamiento.
7. Reglas: BR-HUB-APP-018 y extensiones con `business-rules-guard`; `@rule` en el JSDoc de cada función tocada.
<!-- SECTION:PLAN:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-03T09:16:00Z

---

2026-11-03: el propietario ordena seguir doc-14 (Experimento T-351). Diseño A: propagar HubApp.isActive a los clientes OAuth propios con IOAuthApplicationProvisioner.setActive, y ocultar la app inactiva del launchpad (decisión del propietario). Criterios reescritos para nombrar BR-HUB-APP-018; se añaden el launchpad (#3) y la creación como inactiva (#4).

---
<!-- COMMENTS:END -->
