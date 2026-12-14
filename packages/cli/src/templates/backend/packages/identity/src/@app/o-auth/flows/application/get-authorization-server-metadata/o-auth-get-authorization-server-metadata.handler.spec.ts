import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuthGetAuthorizationServerMetadataHandler } from './o-auth-get-authorization-server-metadata.handler.js';

const buildHandler = (mcpResourceUrl: string | undefined) =>
  new OAuthGetAuthorizationServerMetadataHandler({
    get: (key: string) => (key === 'MCP_RESOURCE_URL' ? mcpResourceUrl : undefined),
  } as unknown as ConfigService);

describe('OAuthGetAuthorizationServerMetadataHandler', () => {
  it('derives issuer and absolute endpoints from the origin of the MCP resource URL', () => {
    const document = buildHandler('https://erp.example/mcp').main();

    expect(document).toMatchObject({
      issuer: 'https://erp.example',
      authorization_endpoint: 'https://erp.example/api/o-auth/authorize',
      token_endpoint: 'https://erp.example/api/o-auth/token',
      revocation_endpoint: 'https://erp.example/api/o-auth/revoke',
      jwks_uri: 'https://erp.example/.well-known/jwks.json',
    });
  });

  it('keeps a port in the origin and drops the resource path', () => {
    const document = buildHandler('https://erp.example:8443/some/mcp').main();

    expect(document.issuer).toBe('https://erp.example:8443');
    expect(document.token_endpoint).toBe('https://erp.example:8443/api/o-auth/token');
  });

  it('advertises exactly the supported flow', () => {
    const document = buildHandler('https://erp.example/mcp').main();

    expect(document.client_id_metadata_document_supported).toBe(true);
    expect(document.response_types_supported).toEqual(['code']);
    expect(document.grant_types_supported).toEqual(['authorization_code', 'refresh_token']);
    expect(document.code_challenge_methods_supported).toEqual(['S256']);
    expect(document.token_endpoint_auth_methods_supported).toContain('none');
    expect(document.scopes_supported).toContain('offline_access');
  });

  it.each([undefined, ''])('answers 404 when the MCP resource URL is %j', (declared) => {
    expect(() => buildHandler(declared).main()).toThrow(NotFoundException);
  });
});
