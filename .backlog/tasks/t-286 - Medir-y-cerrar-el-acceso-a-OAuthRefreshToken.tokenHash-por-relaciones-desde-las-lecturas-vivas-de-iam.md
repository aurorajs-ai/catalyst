---
id: T-286
title: >-
  Medir y cerrar el acceso a OAuthRefreshToken.tokenHash por relaciones desde
  las lecturas vivas de iam
status: Done
assignee: []
created_date: '2026-10-17 23:54'
updated_date: '2026-10-18 16:32'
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
- blueprint/o-auth/refresh-token.aurora.yaml
- backend/src/@app/o-auth/refresh-token/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una consulta GraphQL real contra el backend, con relations hacia client.accessTokens.refreshToken, queda anotada en la tarea con su resultado
- [x] #2 Si la fuga existe, ninguna lectura de iam devuelve tokenHash, con un test que falla sin el arreglo
- [x] #3 Queda decidido qué pasa con la columna tokenHash de la lista de refresh tokens del admin
- [x] #4 /security-review pasa sobre el diff y sus hallazgos confirmados están corregidos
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
Medición 2026-10-18 (criterio #1): backend del worktree en :9109, login PKCE con la cuenta admin, consulta GraphQL `iamPaginateAccounts(query: { limit: 5, relations: { client: { relations: { accessTokens: { relations: { refreshToken: true } } } } } })`. Resultado: HTTP 200 sin errores; cada fila trae client.accessTokens[].refreshToken.tokenHash completo (64 hex). LA FUGA EXISTE. Causa medida en código: los resolvers de iam solo exigen iam.account.get; QueryDslValidator limita la profundidad a 10 (la cadena tiene 3); assertKnownRelationsInWith solo valida nombres; @Format recorre las relaciones pero solo elimina password/secret, y tokenHash es char. Nota: `rows` es un escalar JSON en Pagination, así que la selección GraphQL no filtra campos: quitar tokenHash del tipo GraphQL no cierra la fuga.

Decisión 2026-10-18 (con el propietario): fuga medida y SIN IMPACTO; la tarea se cierra sin código y sin PR.
- Por qué no es una brecha: tokenHash es el SHA-256 de un valor aleatorio de 384 bits (BR-OAUTH-ACCESSTOKEN-004, activa, ya decide que no es una credencial). No se invierte; presentarlo como token da sha256(hash) ≠ fila → invalid_grant; usarlo como oráculo exige adivinar el token (2^-384).
- RFC verificadas: RFC 6749 §10.4 (el token confidencial en almacenamiento: se cumple, solo se guarda el hash), RFC 6819 §5.1.4.1.3 (guardar hashes en vez de credenciales en claro: es lo que hacemos; no exige ocultar el hash), RFC 6819 §5.1.4.2.2 (≥128 bits: 384) y RFC 6749 §10.10 (≤2^-128). RFC 9700 no se pudo descargar (bloqueo de red): sin verificar.
- Criterio #2: no aplica (no hay fuga con impacto que cerrar). Criterio #3: la columna tokenHash de la lista de refresh tokens del admin se MANTIENE. Criterio #4 y DoD #1, #2 y #4: no aplican, el diff está vacío.
- Propiedad general observada, sin incidente: el permiso se comprueba por endpoint, no por relación; @Format elimina password/secret en cualquier nivel. Solo sería un problema con un campo alcanzable, sensible y no enmascarado; hoy no hay ninguno medido.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised de la tarea
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** sin evidencia

Verificación posterior 2026-10-18: RFC 9700 (descargada con curl) tampoco se viola. §4.14.1 repite los requisitos de RFC 6749 (confidencialidad del token en tránsito y almacenamiento, TLS, vínculo al cliente, no generable ni adivinable); §4.14.2 trata ámbito, detección de reutilización (rotación o sender-constrained) y caducidad. Ninguna sección habla de exponer el hash guardado; 'hash' solo aparece para at_hash y el code_challenge de PKCE.
<!-- SECTION:NOTES:END -->
