import { resolveMcpConfiguration } from './mcp-configuration.js';

describe('resolveMcpConfiguration', () => {
  it('returns undefined when the resource URL is not declared, whatever the strategy', () => {
    expect(resolveMcpConfiguration(undefined, 'aurora-hub')).toBeUndefined();
    expect(resolveMcpConfiguration('', 'none')).toBeUndefined();
    expect(resolveMcpConfiguration('   ', undefined)).toBeUndefined();
  });

  it('derives the endpoint path and the protected-resource metadata path and URL', () => {
    expect(resolveMcpConfiguration('https://erp.example/mcp', 'local-provider')).toEqual({
      resourceUrl: 'https://erp.example/mcp',
      resourcePath: 'mcp',
      metadataPath: '.well-known/oauth-protected-resource/mcp',
      metadataUrl: 'https://erp.example/.well-known/oauth-protected-resource/mcp',
      authorizationServer: 'https://erp.example',
    });
  });

  it('keeps nested paths of the resource URL in both derived paths', () => {
    const configuration = resolveMcpConfiguration(
      'https://erp.example/api/v1/mcp',
      'local-provider',
    );

    expect(configuration?.resourcePath).toBe('api/v1/mcp');
    expect(configuration?.metadataPath).toBe('.well-known/oauth-protected-resource/api/v1/mcp');
  });

  it.each(['aurora-hub', 'none', undefined])(
    'fails the boot naming both settings when declared under OAUTH_STRATEGY=%s',
    (strategy) => {
      expect(() => resolveMcpConfiguration('https://erp.example/mcp', strategy)).toThrow(
        /MCP_RESOURCE_URL.*OAUTH_STRATEGY/s,
      );
    },
  );

  it('fails the boot when the declared value is not an absolute URL', () => {
    expect(() => resolveMcpConfiguration('/mcp', 'local-provider')).toThrow(/MCP_RESOURCE_URL/);
  });

  it('rejects a URL with no path, since the endpoint would shadow the root', () => {
    expect(() => resolveMcpConfiguration('https://erp.example', 'local-provider')).toThrow(/path/);
  });
});
