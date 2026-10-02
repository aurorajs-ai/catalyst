---
id: T-228
title: Login de la SPA con authorization code + PKCE como cliente público
status: Done
assignee: []
created_date: '2026-10-01 09:47'
updated_date: '2026-10-02 11:57'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:o-auth'
milestone: m-25
dependencies:
  - T-227
priority: high
type: feature
ordinal: 100001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la SPA entra con el grant PASSWORD y lleva applicationSecret en el bundle (frontend/src/environments/environment.prod.ts:19-21), donde cualquiera lo lee. OAuth 2.1 elimina el grant PASSWORD. Además, cada factor nuevo de login (2FA, magic link, SSO) sería una rama más del token endpoint, repetida en REST, GraphQL y /session.

Evidencia: medido 2026-10-01. /authorize, PKCE S256, consumeCode atómico, hub_session y ?continue= ya existen. Faltan: un endpoint de credenciales que cree hub_session sin grant PASSWORD, la noción de cliente público (create-token exige secreto en o-auth-create-token.handler.ts:44-46; Application.secret es nullable: false) y la ruta /auth/callback en la SPA.

Hecho cuando: la SPA entra con authorization code + PKCE como cliente público, y login, 2FA, magic link y SSO futuro convergen en un único punto antes de crear hub_session. Tener en cuenta un futuro callback de Azure/Google (SSO) en el diseño de ese punto.

Toca packages/cli (plantillas espejo): el PR queda marcado para revisión humana.

Test command: pnpm --filter aurora-back test src/@app/o-auth/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La SPA no contiene applicationSecret en ningún environment ni cabecera
- [x] #2 El login de la SPA usa authorization code + PKCE S256 y canjea el código en /auth/callback
- [x] #3 Existe un endpoint de credenciales que crea hub_session sin emitir tokens y rechaza peticiones de otro origen
- [x] #4 Un cliente declarado público obtiene, refresca y revoca tokens sin secreto; un cliente confidencial sigue exigiéndolo
- [x] #5 Los satélites que ya usan authorization code siguen funcionando sin cambios
- [x] #6 Las plantillas del CLI reflejan el nuevo login
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Registro de ejecución

- **Modo:** supervisada — tier:complex con path:sdd y mode:supervised; diseño decidido con el humano en /opsx:explore
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 6 — revisor: judgment-day, code-review, humano (conformidad de specs, /security-review, judgment-day, /code-review high, sugerencia de ubicación, página en blanco tras logout)
- **Arreglos posteriores al merge:** PR #389 (archivo OpenSpec, specs sincronizadas y promoción de reglas de negocio)
- **Intervenciones humanas:** 2 — tipo: otra (preparación de datos del satélite de desarrollo en la BD compartida; detección manual de la página en blanco tras logout)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #388
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-02 08:41
---
Evidencia de los criterios de aceptación (rama task/T-228, change OpenSpec spa-public-client-pkce-login):

- #1 Sin applicationSecret: la búsqueda de applicationSecret, BASIC_AUTH_OPERATIONS, GRAPHQL_AUTH_HANDLER y cabeceras Basic sobre frontend/src no encuentra nada; environment.type.ts ya no tiene el campo.
- #2 Authorization code + PKCE S256 y canje en /auth/callback: pkce.ts (vector del RFC 7636 en su spec), authorization-request.ts, local-callback.guard.ts y app.routes.ts. Login, logout, nuevo login y Atrás verificados en el navegador en el puerto 4249.
- #3 Endpoint de credenciales: POST /o-auth/sign-in crea hub_session por un único punto (o-auth-complete-sign-in.service.ts, único llamador de createSession), no emite tokens y rechaza un Origin ajeno con 403. Los e2e de Origin y de ausencia de tokens pasan.
- #4 Cliente público sin secreto y confidencial con secreto: oAuthAuthenticateApplication decide por tokenEndpointAuthMethod (NONE / CLIENT_SECRET_BASIC). Specs de canje, refresh y revoke sin secreto; e2e de refresh y revoke con solo client_id en verde. Una aplicación confidencial sin secreto se rechaza.
- #5 Satélites sin cambios: no hay diff en @api/authorization-code ni en /callback. El satélite de desarrollo pasó a su propia aplicación aurora-satellite-dev. No existe un satélite de desarrollo, así que su login no se ejecutó.
- #6 Plantillas del CLI: espejo regenerado con publish.mjs; test:packager 266/266; sin restos de applicationSecret fuera del paquete satélite.

Puertas: conformidad de specs, /security-review (2 hallazgos corregidos), judgment-day aprobado (2 rondas más una revisión acotada), /code-review high (3 hallazgos corregidos). Tests: @app/o-auth 415, @api/o-auth 96, @app/iam 322, frontend 195 ficheros. e2e o-auth + portal: 9 de 10 ficheros (purchase-invoice-header-state-machine también falla en main y esta rama no lo toca).
---

created: 2026-10-02 08:42
---
PR abierto a main: https://github.com/avvale/aurora-catalyst/pull/388 (marcado para revisión humana por tocar packages/cli).
---

created: 2026-10-02 08:57
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
