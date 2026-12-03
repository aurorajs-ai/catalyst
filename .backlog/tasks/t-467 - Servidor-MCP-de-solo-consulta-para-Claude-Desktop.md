---
id: T-467
title: Servidor MCP de solo consulta para Claude Desktop
status: Blocked
assignee:
  - '@carlos'
created_date: '2026-12-01T22:26:10Z'
updated_date: '2026-12-03T11:33:14Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:o-auth
milestone: m-36
dependencies: []
priority: medium
type: feature
ordinal: 340001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un usuario de negocio no puede consultar sus datos de Aurora desde Claude Desktop; no existe servidor MCP ni el descubrimiento OAuth que pide un conector personalizado.
Evidencia: sin código MCP en el repo; o-auth solo publica /.well-known/jwks.json; el token lleva aud = client_id (backend/src/@aurora/modules/authentication/domain/token-format.ts).
Hecho cuando: un usuario añade la URL /mcp de su despliegue local-provider como conector personalizado, inicia sesión con CIMD y consulta los módulos que el YAML expone, con sus permisos.

Test command: pnpm --filter aurora-back test src/@app/o-auth/

Files to touch:
- backend/src/@app/o-auth/
- backend/src/@api/o-auth/
- backend/src/@aurora/modules/authentication/
- backend/src/@aurora/modules/mcp/
- blueprint/o-auth/
- frontend/src/app/domains/auth/sign-in/
- packages/core-back/src/modules/type-handlers/
- packages/cli/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un conector personalizado de Claude Desktop conecta a /mcp con solo la URL (CIMD), sin client_id ni secret manuales
- [ ] #2 /mcp responde 401 con puntero a metadatos RFC 9728, y Aurora publica metadatos de servidor de autorización con offline_access y client_id_metadata_document_supported
- [ ] #3 /mcp rechaza tokens cuyo aud no es la URL del MCP
- [ ] #4 list_resources, describe_resource y query_resource solo exponen módulos declarados en el YAML y respetan permisos y tenant de la cuenta
- [x] #5 Procesos y reglas de negocio de o-auth revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #6 Manual de o-auth revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #7 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Criterio #5 (2026-12-02): procesos sin cambios (`pnpm processes:validate` OK, `o-auth.register-application` sigue citando BR-OAUTH-AUTHCODE-006 hasta el promote). Reglas sin cambios en el catálogo (`pnpm br:validate` 0 errores); sin contradicciones no declaradas en proposal.md; añadida cita `@rule BR-OAUTH-AUTHCODE-006` en `OAuthAuthorizeHandler`.

Criterio #6 (2026-12-02): manual actualizado: `blueprint/o-auth/manual/es/application.md` y `en/application.md` (límite de `code` a 255 y código = URL https del documento CIMD). `pnpm manual:compile` OK.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-03T11:33:14Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-467/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---
<!-- COMMENTS:END -->
