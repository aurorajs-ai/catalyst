# MCP package

The `mcp` framework package (manifest `blueprint/packages/mcp.yaml`, `requires: [identity]`, backend
only): an optional capability a project installs with `catalyst add mcp`, like `storage-account`.
Layout: `@app/mcp` (this folder: domain, tools, GraphQL client, wiring validator), `@api/mcp`
(module, controllers, guard, filter, route binder), `@config/mcp` (composition point). It has no
GraphQL API and no `blueprint/mcp/*.module.yaml`.

A read-only [Model Context Protocol](https://modelcontextprotocol.io) server over the application's
own data. An MCP client (a Claude custom connector, for example) signs in with the account's own
credentials and reads the modules the deployment declares, with that account's permissions and
tenant scope, and nothing more.

## What belongs here

- **Transport.** The official SDK (`@modelcontextprotocol/sdk`, pinned exactly), Streamable HTTP,
  **stateless**: no session id, one `McpServer` per request
  (`@api/mcp/controllers/mcp.controller.ts`). A `GET`/`DELETE` answers 405.
- **Authentication.** `McpGuard` composes `AuthenticationJwtGuard` and then requires the token's
  audience to equal `MCP_RESOURCE_URL`; a token issued to an application is refused.
  `McpExceptionFilter` renders the 401 with `WWW-Authenticate: Bearer resource_metadata="…"` (plus
  `error="invalid_token"` when a token was presented).
- **Authorization.** After the audience check, `McpGuard` requires the account to hold the
  permission `mcp.access` (`MCP_ACCESS_PERMISSION`). Without it the answer is HTTP 403
  (`error: "forbidden"`), no `WWW-Authenticate` header and no tool runs. It is 403 and never 401 on
  purpose: a 401 makes the MCP client restart the OAuth flow in a loop, and the token is valid; only
  the account is not allowed. The permission is declared in `mcp.seed.ts` through a
  `BoundedContextDeclaration` provided by `McpModule` (IAM collects it at boot, like
  `storage-account`). The bootstrap Administrator role receives it, as it receives every permission
  (`IamBootstrapSeeder`); any other role gets it only by manual assignment in the IAM panel. It is
  independent of the per-module `<bc>.<module>.get` that `list_resources` and `query_resource`
  check.
- **Discovery.** `McpProtectedResourceMetadataController` serves the RFC 9728 document. The
  authorization-server metadata (RFC 8414) lives in the o-auth flows, not here.
- **Tools** (`application/create-mcp-server.ts`), all `readOnlyHint: true`: `list_resources`,
  `describe_resource`, `query_resource`. `query_resource` posts the module's generated paginate
  operation to this process's own `/graphql` with the caller's `Authorization` header, so
  permission, tenant constraint, DSL validation and masking apply exactly as for any GraphQL client.
  `limit` defaults to 25 and is capped at 100. An unreadable module and an unknown one get the same
  error.
- **Reading metadata.** The tools read two inputs, injected under tokens (`domain/mcp.tokens.ts`)
  and bound in `@config/mcp/`: the field-schema registry (`auroraFieldSchemas`: types, nullability,
  enum options, relations, and descriptions for modules flagged `hasMcp: true`) and the module
  entries (`auroraMcpModules`: id, description, aggregate, read permission, paginate operation).
  `password` and `encrypted` properties are omitted from `describe_resource`.
- **Wiring.** `McpModule` (`@api/mcp/mcp.module.ts`) reaches the generated `AppModule` through the
  package manifest. `McpRouteBinder` sets the controllers' paths from the path of `MCP_RESOURCE_URL`
  at boot (a decorator cannot read `.env`); `main.ts` keeps both paths out of the `/api` prefix with
  strings only, so a project without the package is unaffected.

## Configuration

| Variable           | Effect                                                                                                                                                                                        |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MCP_RESOURCE_URL` | Public URL of the endpoint, e.g. `https://erp.example/mcp`; must have a path. Absent: no MCP route answers (404). Declared with `OAUTH_STRATEGY` other than `local-provider`: the boot fails. |
| `APP_PORT`         | Port of the loopback GraphQL call (same default as `main.ts`).                                                                                                                                |

Which modules are exposed is declared per module with `hasMcp: true` in its `*.module.yaml` (see the
`catalyst-schema` skill); regenerate the module afterwards.

## What does NOT belong here

- Business logic or code specific to a module: a module is exposed by its YAML flag, never by a
  branch in this folder.
- Imports of another bounded context (HR-BRIDGES-004). Inputs arrive through the tokens bound in
  `@config/mcp/`.
- A second access gate in the tools: `mcp.access` is checked once, in `McpGuard`.
- Write tools. A future write tool must reuse `McpGuard` and the audience rule.
- Imports into `AuthenticationModule` (HR-MODGRAPH-001): this module consumes the authentication
  barrel, never the other way round.
