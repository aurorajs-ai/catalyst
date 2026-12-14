import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** RFC 8414 authorization-server metadata, limited to the members this server advertises. */
export interface OAuthAuthorizationServerMetadata {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  revocation_endpoint: string;
  jwks_uri: string;
  client_id_metadata_document_supported: true;
  response_types_supported: string[];
  grant_types_supported: string[];
  code_challenge_methods_supported: string[];
  token_endpoint_auth_methods_supported: string[];
  scopes_supported: string[];
}

/**
 * Builds the document served at `GET /.well-known/oauth-authorization-server`. It exists only
 * while the deployment declares `MCP_RESOURCE_URL`: undeclared, it answers 404. The issuer is the
 * origin of that URL and every endpoint is an absolute URL on it.
 *
 * `offline_access` is advertised but authorizes nothing: scopes stay non-authorizing and the
 * token endpoint always issues a refresh token for an authorization code.
 */
@Injectable()
export class OAuthGetAuthorizationServerMetadataHandler {
  constructor(private readonly configService: ConfigService) {}

  main(): OAuthAuthorizationServerMetadata {
    const mcpResourceUrl = this.configService.get<string>('MCP_RESOURCE_URL');
    if (!mcpResourceUrl) throw new NotFoundException();

    const origin = new URL(mcpResourceUrl).origin;
    return {
      issuer: origin,
      authorization_endpoint: `${origin}/api/o-auth/authorize`,
      token_endpoint: `${origin}/api/o-auth/token`,
      revocation_endpoint: `${origin}/api/o-auth/revoke`,
      jwks_uri: `${origin}/.well-known/jwks.json`,
      client_id_metadata_document_supported: true,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none', 'client_secret_basic'],
      scopes_supported: ['offline_access'],
    };
  }
}
