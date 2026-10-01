---
id: T-228
title: Login de la SPA con authorization code + PKCE como cliente público
status: In Progress
assignee: []
created_date: '2026-10-01 09:47'
updated_date: '2026-10-01 20:49'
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
- [ ] #1 La SPA no contiene applicationSecret en ningún environment ni cabecera
- [ ] #2 El login de la SPA usa authorization code + PKCE S256 y canjea el código en /auth/callback
- [ ] #3 Existe un endpoint de credenciales que crea hub_session sin emitir tokens y rechaza peticiones de otro origen
- [ ] #4 Un cliente declarado público obtiene, refresca y revoca tokens sin secreto; un cliente confidencial sigue exigiéndolo
- [ ] #5 Los satélites que ya usan authorization code siguen funcionando sin cambios
- [ ] #6 Las plantillas del CLI reflejan el nuevo login
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
