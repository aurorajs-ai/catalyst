---
id: T-353
title: Impedir que la API GraphQL cree o reabra códigos de autorización OAuth
status: In Progress
assignee: []
created_date: '2026-11-02T23:48:00Z'
updated_date: '2026-11-03T09:07:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:o-auth
milestone: m-25
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/621
priority: high
type: bug
ordinal: 224001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Posible escalada de privilegios, detectada al documentar o-auth (PR #621). La mutación GraphQL `oAuthCreateAuthorizationCode` (permiso `oAuth.authorizationCode.create`) acepta `clientId`, `accountId`, `redirectUri` y `codeChallenge` arbitrarios (`o-auth-authorization-code.graphql:64-75`). Quien tenga ese permiso puede acuñar un código para cualquier cuenta y canjearlo con su propio PKCE por los tokens de esa cuenta. `oAuthUpdateAuthorizationCodeById` puede poner `isUsed` a `false` o alargar `expiresAt`, es decir, reabrir un código ya consumido.

`cliter/o-auth/authorization-code.aurora.yaml` excluye create, update y delete solo en la capa REST; en GraphQL y en la UI siguen expuestos. Mitigación parcial: la lista de denegación de impersonación ya cubre el prefijo `oAuth.authorizationCode.`. Un código de autorización solo debería crearlo el flujo `/authorize`.

Test command: pnpm --filter aurora-back test src/@app/o-auth/authorization-code/

Files to touch:
- cliter/o-auth/authorization-code.aurora.yaml
- backend/src/@api/o-auth/authorization-code/
- backend/src/@app/o-auth/authorization-code/
- frontend/src/app/domains/admin/apps/o-auth/authorization-code/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La API GraphQL no ofrece crear ni actualizar un código de autorización; solo el flujo /authorize lo crea
- [ ] #2 La pantalla de códigos de autorización no ofrece crear ni editar
- [ ] #3 Un test demuestra que no se puede reabrir un código usado ni crear uno para otra cuenta desde la API
- [ ] #4 /security-review ejecutado sobre el diff, sin hallazgos confirmados abiertos
- [ ] #5 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
