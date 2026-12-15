---
id: T-467
title: Servidor MCP de solo consulta para Claude Desktop
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-01T22:26:10Z'
updated_date: '2026-12-15T09:25:17Z'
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
- backend/src/@app/mcp/
- backend/src/@api/mcp/
- backend/src/@config/mcp/
- blueprint/packages/mcp.yaml
- blueprint/o-auth/
- frontend/src/app/domains/auth/sign-in/
- packages/core-back/src/modules/type-handlers/
- packages/cli/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un conector personalizado de Claude Desktop conecta a /mcp con solo la URL (CIMD), sin client_id ni secret manuales
- [x] #2 /mcp responde 401 con puntero a metadatos RFC 9728, y Aurora publica metadatos de servidor de autorización con offline_access y client_id_metadata_document_supported
- [x] #3 /mcp rechaza tokens cuyo aud no es la URL del MCP
- [x] #4 list_resources, describe_resource y query_resource solo exponen módulos declarados en el YAML y respetan permisos y tenant de la cuenta
- [x] #5 Procesos y reglas de negocio de o-auth revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #6 Manual de o-auth revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #7 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Criterio #5 (2026-12-02): procesos sin cambios (`pnpm processes:validate` OK, `o-auth.register-application` sigue citando BR-OAUTH-AUTHCODE-006 hasta el promote). Reglas sin cambios en el catálogo (`pnpm br:validate` 0 errores); sin contradicciones no declaradas en proposal.md; añadida cita `@rule BR-OAUTH-AUTHCODE-006` en `OAuthAuthorizeHandler`.

Criterio #6 (2026-12-02): manual actualizado: `blueprint/o-auth/manual/es/application.md` y `en/application.md` (límite de `code` a 255 y código = URL https del documento CIMD). `pnpm manual:compile` OK.

Criterio #2 (2026-12-12): e2e `backend/test/acceptance/mcp/mcp-server.e2e-spec.ts` — «answers 401 with resource_metadata and no error code when no token is sent» y «serves the protected-resource metadata publicly»; metadatos RFC 8414 con `offline_access` y `client_id_metadata_document_supported` en el e2e de o-auth (get-authorization-server-metadata).

Criterio #3 (2026-12-12): e2e «refuses a token issued to the application (aud = client_id) with invalid_token» + `mcp.guard.spec.ts`; además el token MCP queda confinado a /mcp y a la llamada interna (AudienceConfinementService, e2e «refuses the MCP token on …» ×5), y un cliente CIMD sin `resource` recibe 400 invalid_target.

Criterio #4 (2026-12-12): `create-mcp-server.spec.ts` (solo módulos declarados y legibles; no legible = desconocido, también en `targetModule`) y e2e «runs authorize -> token -> initialize -> tools/list -> query_resource», «answers a module without the read permission exactly as an unknown module», «keeps the tenant scope of the account».

Criterio #1 pendiente: la ida y vuelta CIMD está probada en e2e con un documento CIMD simulado, pero falta la conexión real desde Claude Desktop contra un despliegue https.

Verificación 8.5 (2026-12-12): 962 unitarios backend, 111 e2e (o-auth, mcp, authentication), 5424 cli:test, 45 login-form, 532 test:packager, br:validate 0 avisos, processes:validate OK, tsc OK. hr:lint-barrels falla solo en 38 componentes de lista generados que la rama no toca (HR-BARRELS-005, previo). judgment-day APPROVED (2 rondas + re-juicio de la corrección de `resource`), /code-review high: 1 hallazgo importante corregido (CIMD exige `resource`), 1 cita @rule añadida, resto INFO.

Criterio #1 (2026-12-13): conexión real desde claude.ai. Backend del worktree tras un túnel cloudflared (`MCP_RESOURCE_URL=https://<túnel>.trycloudflare.com/mcp`, `OAUTH_CIMD_ALLOWED_HOSTS=claude.ai`). Primer intento: 400 y log `Rejected unregistered CIMD client_id "https://claude.ai/oauth/mcp-oauth-client-metadata"` (flujo previsto en design D5). Documento CIMD de Claude: `redirect_uris = ["https://claude.ai/api/mcp/auth_callback"]`, `token_endpoint_auth_method = none`. Alta manual de aplicación (NONE) + cliente AUTHORIZATION_CODE + pivote; segundo intento: inicio de sesión en el frontend local, token emitido con `audience = <túnel>/mcp` (fila en o_auth_access_token) y Claude ejecutó describe_resource y query_resource sobre fixture/stateful-item (0 filas, tabla vacía en local). Sin client_id ni secret manuales en el conector. URL CIMD real de Claude: `https://claude.ai/oauth/mcp-oauth-client-metadata`.

Permiso `mcp.access` (2026-12-14, aprobado por el responsable): el guard del MCP exige `mcp.access` tras la audiencia; sin él responde 403 sin `WWW-Authenticate` (un 401 haría que el cliente MCP repitiera el OAuth en bucle). Declarado con `BoundedContextDeclaration` en `backend/src/@app/mcp/mcp.seed.ts` (precedente `storage-account`), `roleIds: []`; el rol Administrador del arranque lo recibe como todos los permisos. Spec mcp-server (requisito nuevo), design D12, proposal (regla nueva), tasks grupo 9. Tests: guard spec (rojo 3 fallos → verde), e2e mcp-server 16/16 (cuenta sin permiso = 403 en initialize y tools/call), client-id-metadata-document 11/11, test:packager 532/532, tsc OK, `openspec validate --strict` OK. /security-review: sin vulnerabilidades. judgment-day (2 jueces): 1 hallazgo de documentación (el rol Administrador lo recibe) verificado y corregido en D12, mcp.seed.ts y README; APPROVED.

PR (2026-12-14): https://github.com/aurorajs-ai/catalyst/pull/853. Fusionado origin/main (conflicto solo en backend/src/project.composition.ts, imports de ambos lados). Tras la fusión: 8990 unitarios, 112 e2e, cli:test 5596 (1 fallo inestable en la primera ejecución, 0 en la segunda), test:packager 553, br:validate 0/0, processes:validate OK, login-form 45, tsc y db:check OK. Pendiente tras el archivado: criterio #7 y /business-rules:promote.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #853

Archivado y promoción (2026-12-15, PR #860, https://github.com/aurorajs-ai/catalyst/pull/860): cambio archivado en `openspec/changes/archive/2026-12-14-add-read-only-mcp-server/`, 9 deltas sincronizados con `openspec/specs/` (+27, ~3; capacidades nuevas mcp-server, oauth-authorization-server-metadata, oauth-client-id-metadata-document). /business-rules:promote: derogada BR-OAUTH-AUTHCODE-006 (sucesora BR-OAUTH-AUTHCODE-008); nuevas BR-OAUTH-AUTHCODE-008, BR-OAUTH-ACCESSTOKEN-008 y BR-MCP-SERVER-001 (primer catálogo del BC mcp, `blueprint/mcp/business-rules/server.md`, agregado mcp/server). Citas vivas de 006 (dos @rule, processes.yaml, CONTEXT.md, hub-session.md) apuntan a 008. br:validate 0/0, test:hooks 223, test:contracts 136, test:packager 554. Pendiente: criterio #7 (catalyst-docs-from-spec).

Criterio #7 (2026-12-15): documentación técnica actualizada con catalyst-docs-from-spec (modo A), PR de docs https://github.com/aurorajs-ai/docs/pull/46. Guía nueva guides/backend/expose-modules-through-mcp (activación paso a paso), concepto nuevo concepts/backend/mcp-server, clave `hasMcp` en reference/module-yaml y audiencia MCP en concepts/backend/authentication-strategies; EN y ES. pnpm build 234 páginas, check:links 520/0.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-03T11:33:14Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-467/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---

created: 2026-12-13T09:06:04Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-467/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---

created: 2026-12-14T12:15:44Z

---

PR mergeado: tarea completada.

---

created: 2026-12-15T09:04:29Z

---

Done escrito a mano revertido a In Progress: la rama task/T-467 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-12-15T09:14:09Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
