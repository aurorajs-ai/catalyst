---
id: T-279
title: >-
  Emitir tokens OAuth con el grant client credentials para integraciones de
  máquina a máquina
status: In Progress
assignee: []
created_date: '2026-10-15 18:47'
updated_date: '2026-10-17 18:00'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:o-auth'
milestone: m-19
dependencies: []
references:
  - >-
    .backlog/tasks/t-158 -
    Descubrir-la-API-de-SAP-BTP-para-el-envío-de-facturas.md
priority: high
type: feature
ordinal: 148001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la app de BTP de IAG7 tiene que descargar el PDF de cada factura enviada desde un endpoint del portal, y su desarrollador pide autenticarse con OAuth2 client credentials. El backend no emite ese tipo de token.
Evidencia: CLIENT_CREDENTIALS está en el enum de o-auth (o-auth-client.field-schema.ts:24), pero o-auth-create-token.handler.ts:45-80 solo despacha REFRESH_TOKEN y AUTHORIZATION_CODE y responde unsupported_grant_type a cualquier otro. La aplicación OAuth ya tiene secret (o-auth-drizzle-application.schema.ts:25) e IamAccount ya tiene el tipo SERVICE. Respuestas del desarrollador de BTP en T-158 (2026-10-15).
Hecho cuando: un sistema externo pide un token con client_id y secret, y con él llama a un endpoint protegido con @Auth según los permisos de una cuenta de servicio.

Test command: pnpm --filter aurora-back test src/@app/o-auth/

Files to touch:
- backend/src/@app/o-auth/
- backend/src/@api/o-auth/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El endpoint de token acepta grant_type=client_credentials con las credenciales del cliente en la cabecera Basic y devuelve un access token, con tests
- [ ] #2 El token identifica una cuenta de tipo SERVICE ligada al cliente, y el guard JWT y @Auth la autorizan por sus permisos como a cualquier otra cuenta, con tests
- [ ] #3 Con este grant no se emite refresh token
- [ ] #4 Unas credenciales inválidas responden invalid_client con 401, sin distinguir un cliente inexistente de un secreto erróneo, con tests
- [ ] #5 Un cliente que no tiene el grant CLIENT_CREDENTIALS recibe unauthorized_client, con tests
- [ ] #6 /security-review pasa sobre el diff y sus hallazgos confirmados están corregidos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
