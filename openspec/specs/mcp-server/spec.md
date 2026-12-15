# mcp-server Specification

## Purpose
Lets an MCP client such as a Claude custom connector read the Aurora modules a deployment declares, with the
signed-in account's own permissions and tenant scope, and nothing more.

## Requirements

### Requirement: The MCP endpoint exists only when the deployment declares it under local-provider

The system SHALL serve the MCP endpoint (Streamable HTTP) at the path of the configured MCP resource URL
only when that URL is declared and `OAUTH_STRATEGY=local-provider`. With no URL declared, neither the MCP route
nor the protected-resource metadata route SHALL serve anything: both SHALL answer HTTP 404. A declared URL under any other strategy SHALL fail the boot
with an error naming both settings.

#### Scenario: Declared under local-provider
- **GIVEN** `OAUTH_STRATEGY=local-provider` and the MCP resource URL `https://erp.example/mcp`
- **WHEN** the application boots
- **THEN** `POST /mcp` is routed to the MCP endpoint, outside the `/api` prefix

#### Scenario: Not declared
- **WHEN** the application boots without an MCP resource URL
- **THEN** `POST /mcp` answers HTTP 404 and no protected-resource metadata is served

#### Scenario: Declared under another strategy
- **WHEN** the application boots with an MCP resource URL and `OAUTH_STRATEGY=aurora-hub` (or `none`)
- **THEN** the boot fails with an error naming the MCP resource URL setting and `OAUTH_STRATEGY`

### Requirement: The protected-resource metadata describes the MCP endpoint

The system SHALL serve an RFC 9728 protected-resource metadata document at the well-known path derived from
the MCP resource URL. Its `resource` SHALL equal the MCP resource URL exactly, `authorization_servers` SHALL
hold the authorization-server issuer as its first entry, and `bearer_methods_supported` SHALL be `["header"]`.
The document SHALL be public.

#### Scenario: Metadata served without a token
- **GIVEN** the MCP resource URL `https://erp.example/mcp`
- **WHEN** a client sends `GET /.well-known/oauth-protected-resource/mcp` with no credentials
- **THEN** the response is HTTP 200 JSON with `resource: "https://erp.example/mcp"`
- **AND** `authorization_servers[0]` equals the `issuer` of the authorization-server metadata

### Requirement: An unauthenticated MCP request points the client to the metadata

A request to the MCP endpoint with no bearer token SHALL be answered with HTTP 401 and a header
`WWW-Authenticate: Bearer resource_metadata="<URL of the protected-resource metadata>"`. A request whose token
is invalid, revoked or expired SHALL receive the same 401 with `error="invalid_token"` added, and no tool
SHALL run.

#### Scenario: No token
- **WHEN** a client sends an MCP `initialize` request with no `Authorization` header
- **THEN** the response is HTTP 401
- **AND** `WWW-Authenticate` carries `resource_metadata` with the metadata URL

#### Scenario: Revoked token
- **WHEN** a client presents an access token whose row is revoked
- **THEN** the response is HTTP 401 with `error="invalid_token"` and `resource_metadata` in `WWW-Authenticate`

### Requirement: The MCP endpoint accepts only tokens issued for it

The MCP endpoint SHALL accept a bearer token only when its audience equals the MCP resource URL exactly; any
other token, including a valid token issued to an application (`aud = client_id`), SHALL be refused with the
401 of the previous requirement and `error="invalid_token"`. This implements the new access-token audience
rule of this change.

#### Scenario: Token of the SPA refused
- **GIVEN** a live access token of the SPA with `aud = "aurora"`
- **WHEN** it is presented to the MCP endpoint
- **THEN** the response is HTTP 401 with `error="invalid_token"`

#### Scenario: Token issued for the MCP resource accepted
- **GIVEN** a live access token with `aud = "https://erp.example/mcp"`
- **WHEN** it is presented in an MCP `initialize` request
- **THEN** the session initializes and `tools/list` can be called

### Requirement: The MCP endpoint requires the `mcp.access` permission

After the audience check, the MCP endpoint SHALL require the authenticated account to hold the permission
`mcp.access`, assigned to a role through IAM. An account with a valid MCP token that lacks it SHALL get HTTP 403
(never 401, and no `WWW-Authenticate` header) and no tool SHALL run. The `mcp` package SHALL declare the
permission itself, and the check SHALL live at the MCP endpoint, not at the authorization endpoint.

#### Scenario: Account without the permission
- **GIVEN** a live access token with `aud = "https://erp.example/mcp"` of an account that does not hold `mcp.access`
- **WHEN** it is presented in an MCP `initialize` request
- **THEN** the response is HTTP 403 with `error: "forbidden"`
- **AND** it carries no `WWW-Authenticate` header, and a following `tools/call` with the same token is also refused with 403

#### Scenario: Account with the permission
- **GIVEN** a live access token with `aud = "https://erp.example/mcp"` of an account that holds `mcp.access`
- **WHEN** it is presented in an MCP `initialize` request
- **THEN** the session initializes and `tools/list` can be called

#### Scenario: Token checks unchanged
- **WHEN** a request carries no token, a revoked token, or a token of another audience, whether or not the account holds `mcp.access`
- **THEN** the response is the 401 of the previous requirements, with `resource_metadata` and, when a token was presented, `error="invalid_token"`

#### Scenario: The permission is assignable
- **WHEN** the application has booted with the `mcp` package installed
- **THEN** the permission `mcp.access` exists in the IAM permission catalog and can be attached to a role

### Requirement: A token issued for the MCP resource is confined to the MCP endpoint and the internal query call

A bearer token whose audience equals the MCP resource URL SHALL be refused with HTTP 401 and
`error="invalid_token"` on every authenticated route (GraphQL, REST, WebSocket handshake), except the MCP
endpoint itself and the internal query call of the next requirement. A token of any other audience SHALL be
unaffected, and with the MCP resource URL undeclared nothing SHALL change.

#### Scenario: MCP token on a GraphQL mutation
- **GIVEN** a live access token with `aud = "https://erp.example/mcp"`
- **WHEN** it is presented directly to `/graphql` on a mutation
- **THEN** the response is an `invalid_token` refusal and the mutation does not run

#### Scenario: MCP token on GraphQL with a wrong or missing secret
- **GIVEN** a live access token with `aud = "https://erp.example/mcp"`
- **WHEN** it is presented to `/graphql` with no internal secret header, or with a different value
- **THEN** it is refused with `invalid_token`

#### Scenario: MCP token on a REST route or a WebSocket handshake
- **WHEN** the token is presented to a REST route, or in a WebSocket handshake
- **THEN** it is refused with `invalid_token`

#### Scenario: Token of the SPA unaffected
- **GIVEN** a live access token with `aud = "aurora"`
- **WHEN** it is presented to `/graphql`
- **THEN** it is accepted as before

#### Scenario: MCP resource undeclared
- **GIVEN** no MCP resource URL is declared
- **THEN** every token is judged exactly as before this requirement

### Requirement: The internal query call is recognised by a per-process secret

The loopback call that `query_resource` makes to `/graphql` SHALL be recognised by a random secret generated
once per process at boot, sent by the MCP client in a request header and compared in constant time; it SHALL NOT
be logged, returned or persisted. The authentication module owns the secret and the rule; the `mcp` package only
reads it, so authentication never depends on the optional package.

#### Scenario: Internal query call
- **GIVEN** a session authenticated with the MCP token
- **WHEN** `query_resource` runs
- **THEN** its loopback call to `/graphql` carries the process secret and returns the rows the account may read

### Requirement: The server exposes exactly three read-only tools

`tools/list` SHALL return exactly `list_resources`, `describe_resource` and `query_resource`, each with a
human-readable `title` and the annotation `readOnlyHint: true`. No tool SHALL create, update or delete data,
and no other tool, prompt or resource SHALL be advertised.

#### Scenario: Tool list
- **WHEN** an authenticated client calls `tools/list`
- **THEN** the result holds exactly the three tools, each with a `title` and `annotations.readOnlyHint: true`

### Requirement: `list_resources` lists the declared modules the account can read

`list_resources()` SHALL return, for each module whose YAML declares MCP exposure and whose read permission
(`<bc>.<module>.get`) the authenticated account holds, its identifier (`<bc>/<module>`) and description. A
module not declared, or declared but not readable by the account, SHALL NOT appear.

#### Scenario: Only readable declared modules
- **GIVEN** `iam/account` and `iam/role` declare MCP exposure, `iam/tag` does not, and the account holds only `iam.account.get`
- **WHEN** the account calls `list_resources`
- **THEN** the result holds only `iam/account`

### Requirement: `describe_resource` returns the module's declared shape

`describe_resource(module)` SHALL return the module description and, read from the module's field schema,
each scalar property's name, type, description, nullability and enum options, and each relation's name,
target module and cardinality. Properties of type `password` or `encrypted` SHALL be omitted. A module that `list_resources` would
not return for this account SHALL yield the same tool error as an unknown module.

#### Scenario: Shape of a declared module
- **WHEN** an account holding `iam.account.get` calls `describe_resource("iam/account")`
- **THEN** the result lists `type` with its enum options `USER` and `SERVICE` and the YAML description of each property

#### Scenario: Unreadable module indistinguishable from unknown
- **WHEN** an account without `iam.role.get` calls `describe_resource("iam/role")`, and another call names `iam/nope`
- **THEN** both calls return the same tool error and no shape

### Requirement: `query_resource` runs the module's paginate operation as the caller

`query_resource(module, where, order, limit)` SHALL execute the module's generated paginate operation on this
same backend's GraphQL endpoint with the caller's own bearer token, so permission, tenant and masking rules
apply as for any GraphQL client. `where` and `order` SHALL be Aurora Query DSL; `limit` SHALL default to 25
and SHALL NOT exceed 100. The result SHALL carry `total`, `count` and `rows`.

#### Scenario: Filtered query
- **WHEN** an account holding `iam.account.get` calls `query_resource("iam/account", {"type": {"eq": "USER"}}, [{"field": "email", "dir": "asc"}], 10)`
- **THEN** the result carries at most 10 rows, all of type `USER`, ordered by `email`, and the `total` of matching rows

#### Scenario: Tenant scope applies
- **GIVEN** a tenant-scoped module and an account whose tenants are `{T1}`
- **WHEN** the account queries it without filters
- **THEN** no row of another tenant is returned

#### Scenario: Limit above the cap
- **WHEN** a call passes `limit: 500`
- **THEN** the tool returns an error naming the maximum of 100 and runs no query

#### Scenario: Invalid DSL surfaces as a tool error
- **WHEN** a call passes `where: {"email": {"like": "%a%"}}`
- **THEN** the tool returns an error carrying the DSL validation message, and the MCP session stays usable

### Requirement: The caller's token reaches no other server

The MCP endpoint SHALL send the caller's token only to the GraphQL endpoint of the same backend process that
validated it, never to another host or upstream API.

#### Scenario: Internal call target
- **WHEN** `query_resource` runs
- **THEN** the only outbound request carrying the caller's token targets this backend's own GraphQL endpoint
