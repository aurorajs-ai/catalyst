---
id: T-509
title: Revocar los tokens emitidos cuando se reutiliza un código de autorización
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-19T17:51:11Z'
updated_date: '2026-12-19T17:56:31Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:o-auth
milestone: m-25
dependencies: []
references:
  - https://www.rfc-editor.org/rfc/rfc6749#section-4.1.2
priority: medium
type: enhancement
ordinal: 381001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: si un código de autorización se canjea dos veces, el segundo canje recibe `invalid_grant`, pero los tokens del primero siguen activos hasta que caducan. RFC 6749 §4.1.2 recomienda (SHOULD, "when possible") revocarlos. Si un atacante canjea primero un código robado junto con su `code_verifier`, conserva la sesión durante toda la vida del refresh token.

Evidencia: `o-auth-create-token-authorization-code.service.ts:118-119` lanza `InvalidGrantError` sin revocar nada. Ninguna tabla relaciona el código con los tokens: `credential`, `access_token` y `refresh_token` no tienen `authorizationCodeId`, así que hoy no es posible revocar. El job de retención (`token-retention.service.ts`) borra `credential` por antigüedad, y con ella desaparecería la relación.

Hecho cuando: reutilizar un código ya usado revoca los tokens que emitió ese código, y perder una carrera entre dos canjes simultáneos no revoca nada (mismo criterio que BR-OAUTH-REFRESHTOKEN-001).

Decisión de diseño pendiente (sesión supervisada, antes del código): dónde guardar la relación (`credential` o `refresh_token`) para que la retención no la borre antes de que caduquen los tokens. Se hace ahora porque acme y globex aún no están en producción: el cambio de comportamiento no afecta a usuarios reales.

Vía directa con plan (doc-14). Superficie de seguridad: `/security-review` obligatorio.

Test command: pnpm --filter aurora-back test src/@app/o-auth/

Files to touch:
- blueprint/o-auth/credential.module.yaml
- blueprint/o-auth/refresh-token.module.yaml
- backend/src/@app/o-auth/credential/
- backend/src/@app/o-auth/refresh-token/
- backend/src/@app/o-auth/authorization-code/infrastructure/drizzle/o-auth-drizzle-authorization-code.repository.ts
- backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts
- backend/src/@app/o-auth/shared/services/token-retention.service.ts
- backend/src/database/migrations/
- backend/test/acceptance/o-auth/
- blueprint/o-auth/business-rules/authorization-code.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe una relación persistida entre el código de autorización y los tokens que emite, y el job de retención no la borra mientras alguno de esos tokens siga vigente
- [ ] #2 Presentar un código ya marcado como usado antes de la petición revoca su access token y la familia de su refresh token, y responde invalid_grant
- [ ] #3 Perder la carrera en consumeCode (código libre al leerlo) responde invalid_grant y no revoca nada
- [ ] #4 Test unitario y e2e que fallan si se elimina la revocación o si la carrera revoca
- [ ] #5 Regla de negocio del código de autorización actualizada con la revocación en la reutilización, y el servicio la cita con @rule
- [ ] #6 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Manual de `o-auth` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
