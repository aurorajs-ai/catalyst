---
id: T-286
title: >-
  Medir y cerrar el acceso a OAuthRefreshToken.tokenHash por relaciones desde
  las lecturas vivas de iam
status: In Progress
assignee: []
created_date: '2026-10-17 23:54'
updated_date: '2026-10-18 15:59'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:o-auth'
milestone: m-25
dependencies: []
priority: high
type: bug
ordinal: 158001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: OAuthRefreshToken.tokenHash no está enmascarado (type 'char' en el field-schema), y una lectura viva como iamPaginateAccounts podría llegar a él pidiendo relations por la cadena IamAccount.client -> OAuthClient.accessTokens -> OAuthAccessToken.refreshToken. Cualquier rol con iam.account.get vería el hash de los refresh tokens.
Evidencia: auditoría de consumidores de o-auth e iam (sesión de T-284, 2026-10-18). tokenHash es type 'char' en backend/src/@app/o-auth/refresh-token/domain/o-auth-refresh-token.field-schema.ts:32. No está medido si un límite de profundidad de relations o la protección de propiedades enmascaradas del DSL lo impiden. Ojo: la lista viva de refresh tokens del admin muestra tokenHash (refresh-token.columns.ts:41), así que enmascararlo sin más rompe esa columna.
Hecho cuando: una consulta real demuestra si la fuga existe y, si existe, ninguna lectura de iam devuelve tokenHash.

Test command: pnpm --filter aurora-back test src/@app/o-auth/refresh-token/

Files to touch:
- cliter/o-auth/refresh-token.aurora.yaml
- backend/src/@app/o-auth/refresh-token/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una consulta GraphQL real contra el backend, con relations hacia client.accessTokens.refreshToken, queda anotada en la tarea con su resultado
- [ ] #2 Si la fuga existe, ninguna lectura de iam devuelve tokenHash, con un test que falla sin el arreglo
- [ ] #3 Queda decidido qué pasa con la columna tokenHash de la lista de refresh tokens del admin
- [ ] #4 /security-review pasa sobre el diff y sus hallazgos confirmados están corregidos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
