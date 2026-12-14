# Proposal

Backlog task: **T-467** — Servidor MCP de solo consulta para Claude Desktop.

## Why

A business user cannot query their Aurora data from Claude Desktop or claude.ai: the repository has no MCP
server, and o-auth publishes no discovery metadata a custom connector can follow (only
`GET /.well-known/jwks.json` exists, and every access token carries `aud = client_id`). A custom connector
needs exactly those pieces: an MCP endpoint, RFC 9728 / RFC 8414 discovery, client identification by
Client ID Metadata Document (CIMD), and audience-bound tokens.

## What Changes

- New read-only MCP endpoint `/mcp` (Streamable HTTP), available only under `OAUTH_STRATEGY=local-provider`
  and only when the deployment declares its MCP resource URL. It exposes exactly three tools, each with a
  title and `readOnlyHint: true`: `list_resources`, `describe_resource`, `query_resource`.
- `query_resource` runs the module's generated GraphQL paginate operation over an internal HTTP call to the
  same backend with the caller's own bearer token, so `@Auth` permissions, tenant constraints and
  interceptors apply unchanged.
- `/mcp` answers an unauthenticated request with HTTP 401 and `WWW-Authenticate: Bearer resource_metadata=…`,
  and rejects a token whose audience is not the MCP resource URL.
- New discovery documents: RFC 9728 protected-resource metadata for `/mcp` and RFC 8414 authorization-server
  metadata (`client_id_metadata_document_supported`, public clients, PKCE S256, `offline_access`).
- CIMD at `GET /api/o-auth/authorize`: a `client_id` that is an `https` URL is accepted only when it is the
  `code` of a pre-registered public `OAuthApplication`, its host is in the configured allow-list (checked
  before any fetch), the fetched document's `client_id` equals the URL and the presented `redirect_uri`
  appears in its `redirect_uris`. No automatic client creation; no dynamic client registration.
- For a CIMD client, `/authorize` ignores an existing hub session and sends the user to sign-in; only a
  session created by that sign-in authorizes the code. The sign-in form shows the requesting host taken
  from the `client_id` URL, never the document's self-asserted `client_name`.
- RFC 8707 resource indicators: `resource` on authorize and token requests; when it names the MCP resource
  URL the access token's `aud` is that URL (otherwise unchanged: `aud = client_id`), and a refresh keeps it.
- `OAuthApplication.code` widens beyond `varchar(64)` so a CIMD URL fits, with its naming convention
  amended to allow URLs.
- Module YAML gains an opt-in module flag `hasMcp` declaring MCP exposure. The MCP server reads fields
  through the EXISTING field-schema registry: `FieldSchemaScalar` gains an optional `description`, which the
  generator emits only for flagged modules. A small module entry (identifier, description, read permission,
  paginate operation) is emitted in the flagged module's field-schema file and registered by the same
  writers that build the field-schema registry. No new per-module file.

Non-goals: write tools; `aurora-hub` and `none` strategies; Connectors Directory listing; dynamic client
registration; personal access tokens; scope-based narrowing of permissions.

## Capabilities

### New Capabilities

- `mcp-server`: the `/mcp` endpoint, its protected-resource metadata, bearer and audience enforcement, and
  the three read-only tools over the declared module catalog.
- `oauth-authorization-server-metadata`: the RFC 8414 authorization-server metadata document.
- `oauth-client-id-metadata-document`: identification of a pre-registered public client by its CIMD URL at
  `/authorize`, with the allow-list, document checks and forced fresh sign-in.

### Modified Capabilities

- `oauth-authorization-code`: `/authorize` accepts CIMD clients and the `resource` parameter, ignores a
  pre-existing hub session for CIMD clients, and binds the code to the resource.
- `oauth-token-issuance`: `aud` follows the RFC 8707 resource when it names the MCP resource URL, the token
  endpoint validates `resource`, and a refresh keeps the audience of the pair it rotates.
- `backend-module-generator`: the `hasMcp` flag, field descriptions in the field schema of flagged modules,
  and the MCP module entry with its registration.
- `schema-pipeline`: `FieldSchemaScalar` accepts an optional `description` that the pipeline ignores.
- `frontend-local-provider-login`: the sign-in form shows the requesting host for a CIMD authorization.

## Processes affected

- `o-auth.register-application` — change: its `rules` list replaces `BR-OAUTH-AUTHCODE-006` with the
  successor rule declared below once `/business-rules:promote` assigns its id. The screens and their order
  are unchanged; registering a CIMD client is the same path with the URL as `code`.

## Business rules affected

### Existentes

- deroga BR-OAUTH-AUTHCODE-006 — a CIMD client changes case 1 (a live hub session no longer issues a code
  silently) and adds the CIMD identification checks; replaced by the successor below.
- mantiene BR-OAUTH-AUTHCODE-003 — the exchange still binds the code to its client and presented
  `redirect_uri`.
- mantiene BR-OAUTH-AUTHCODE-004 — PKCE S256 at exchange is unchanged.
- mantiene BR-OAUTH-AUTHCODE-007 — `/authorize` remains the only code path that creates a code.
- mantiene BR-OAUTH-APPLICATION-002 — a CIMD client is an application declaring `NONE`; the declared
  method still decides client authentication.
- mantiene BR-OAUTH-CLIENT-001 — an inactive client of a CIMD application is treated as nonexistent.
- mantiene BR-OAUTH-ACCESSTOKEN-003 — `/mcp` relies on the per-request row check unchanged.
- mantiene BR-OAUTH-REFRESHTOKEN-001 — rotation and family revocation are unchanged; the rotated pair keeps
  its audience.
- mantiene BR-OAUTH-HUBSESSION-003 — `/authorize` still requires a live session row; CIMD additionally
  requires that row to be fresh.

### Nuevas

- en `o-auth/authorization-code` — `/authorize`: validación de petición y `redirect_uri` sin open-redirect,
  con coincidencia exacta salvo el puerto en redirects loopback `http`; para un cliente CIMD, host en la
  lista permitida antes de descargar, documento con `client_id` igual a la URL y `redirect_uri` en
  `redirect_uris`, y una sesión previa no emite código: solo una sesión recién creada por el sign-in
  (sucesora de BR-OAUTH-AUTHCODE-006).
- en `o-auth/access-token` — Un token emitido con `resource` igual a la URL del MCP lleva ese `aud`, la
  rotación lo conserva, `/mcp` rechaza todo token cuyo `aud` no sea esa URL, y el token con esa `aud` solo se
  acepta en el endpoint MCP y en la llamada interna de consulta (`query_resource` hacia `/graphql`, con un
  secreto por proceso); en cualquier otra ruta, incluida la suplantación, se rechaza con 401.
- en `mcp` (paquete sin agregados, sin catálogo propio aún) — El acceso al endpoint MCP exige que la cuenta
  tenga el permiso `mcp.access`; con un token válido para el MCP pero sin el permiso, la respuesta es 403 (nunca
  401) y no se ejecuta ninguna herramienta.

## Harness rules applicable

- HR-PORTS-001 COMPLY — the `mcp` package (`@app/mcp`, `@api/mcp`) imports no other bounded context; field schemas
  and module entries reach it through the existing generated composition files and a framework-owned type.
- HR-MODGRAPH-001 COMPLY — `AuthenticationModule` keeps its `imports` unchanged; the MCP module consumes its
  guards through the existing barrel and is never imported by it.
- HR-FLOWS-001 COMPLY — the new o-auth discovery endpoint and the CIMD branch live in the existing o-auth
  flows barrel, with logic in the composite authorize handler, no dedicated `<flow>.module.ts`.
- HR-MODULES-001 COMPLY — o-auth YAML and generated files are edited in place (`code` widening); no
  parallel module.
- HR-CODEGEN-001 COMPLY — generated files touched by the regen are reconciled through `.origin`; generator
  logic is changed in `.eta` templates.
- HR-PERSISTENCE-001 COMPLY — the only persistence changes are YAML-declared columns and their generated
  migration; no hand-written update payloads.
- HR-ACL-001 COMPLY — new adapters import canonical types from `@api/graphql` with no double cast.
- HR-BARRELS-002 COMPLY — new folders export through their `index.ts` barrels.
- HR-BARRELS-005 COMPLY — new barrels follow the existing barrel conventions.
- HR-BRIDGES-004 COMPLY — no new cross-bounded-context dependency is introduced; the MCP module reads only
  the authenticated principal and the field-schema registry.

## Impact

- Backend: new package `mcp` (`blueprint/packages/mcp.yaml`, `backend/src/@app/mcp/`, `backend/src/@api/mcp/`); o-auth flows (`authorize` handler and controller, token
  handler, new metadata controller, CIMD fetcher); `jwt-signer.adapter.ts` (audience);
  `backend/src/main.ts` (prefix exclusions for `/mcp` and the new `/.well-known/*` paths); the hand-written
  composition point `backend/src/@config/mcp/`; the generated `@config/drizzle/aurora-field-schemas.ts` and
  `backend/src/project.composition.ts` (new MCP module-entry export beside the field-schema one).
- Data model: `blueprint/o-auth/application.module.yaml` (`code` length and description),
  `authorization-code.module.yaml` (`resource`), `access-token.module.yaml` (`audience`), with the generated
  migration.
- Framework core: `packages/core-back` (`FieldSchemaScalar.description`, additive; supervised-only path).
- Generator: `packages/cli` schema loader, the field-schema template and its scalar-entry partial, and the
  field-schema composition writers.
- Frontend: `frontend/src/app/domains/auth/sign-in/` (requesting host on the sign-in form, i18n keys).
- Dependencies: the official MCP TypeScript server SDK as a direct backend dependency.
- Configuration: new environment variables for the MCP resource URL and the CIMD host allow-list.
- Out of repository: the published Aurora YAML JSON schema does not yet list the new module flag
  (`hasAssistant` is absent from it too).
