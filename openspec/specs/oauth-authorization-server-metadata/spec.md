# oauth-authorization-server-metadata Specification

## Purpose
Publishes the RFC 8414 authorization-server metadata an OAuth client reads to discover how to authorize
against Aurora, including CIMD support, public clients, PKCE and refresh tokens.

## Requirements

### Requirement: Authorization-server metadata is published with the MCP endpoint

When the MCP endpoint is declared, the system SHALL serve `GET /.well-known/oauth-authorization-server`
outside the `/api` prefix, publicly, as JSON. When it is not declared, the route SHALL answer HTTP 404. `issuer`
SHALL be the origin of the MCP resource URL, and `authorization_endpoint`, `token_endpoint`,
`revocation_endpoint` and `jwks_uri` SHALL be absolute URLs on that origin.

#### Scenario: Document served
- **GIVEN** the MCP resource URL `https://erp.example/mcp`
- **WHEN** a client sends `GET /.well-known/oauth-authorization-server` with no credentials
- **THEN** the response is HTTP 200 JSON with `issuer: "https://erp.example"`
- **AND** `authorization_endpoint` is `https://erp.example/api/o-auth/authorize`, `token_endpoint` is `https://erp.example/api/o-auth/token`, `revocation_endpoint` is `https://erp.example/api/o-auth/revoke` and `jwks_uri` is `https://erp.example/.well-known/jwks.json`

#### Scenario: Not declared
- **WHEN** the MCP resource URL is not declared
- **THEN** `GET /.well-known/oauth-authorization-server` answers HTTP 404

### Requirement: The metadata advertises exactly the supported flow

The document SHALL declare `client_id_metadata_document_supported: true`, `response_types_supported:
["code"]`, `grant_types_supported: ["authorization_code", "refresh_token"]`,
`code_challenge_methods_supported: ["S256"]`, `token_endpoint_auth_methods_supported` containing `"none"`, and
`scopes_supported` containing `offline_access`. Advertising a scope SHALL NOT make it authorizing (scopes stay
non-authorizing per `oauth-authorization-code`).

#### Scenario: Advertised capabilities
- **WHEN** the document is read
- **THEN** it holds `client_id_metadata_document_supported: true`, `code_challenge_methods_supported: ["S256"]`, `"none"` in `token_endpoint_auth_methods_supported` and `offline_access` in `scopes_supported`

#### Scenario: offline_access grants nothing
- **WHEN** two codes for the same account are exchanged, one requested with `scope=offline_access` and one without
- **THEN** both exchanges return a refresh token and the same effective permissions
