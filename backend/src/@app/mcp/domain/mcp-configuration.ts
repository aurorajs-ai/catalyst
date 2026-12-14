import { resolveAuthenticationMode } from '@aurora/modules/authentication/index.js';

/** Where the MCP endpoint lives, derived once from `MCP_RESOURCE_URL`. Paths carry no leading slash. */
export interface McpConfiguration {
  /** The declared URL, compared verbatim with the `aud` of a presented token. */
  resourceUrl: string;
  /** Path of the endpoint, as the router mounts it. */
  resourcePath: string;
  /** RFC 9728 well-known path for this resource. */
  metadataPath: string;
  metadataUrl: string;
  /** Issuer of the authorization server, the origin of the resource URL. */
  authorizationServer: string;
}

const METADATA_PREFIX = '.well-known/oauth-protected-resource';

function derive(resourceUrl: string): Omit<McpConfiguration, 'resourceUrl'> {
  let url: URL;
  try {
    url = new URL(resourceUrl);
  } catch {
    throw new Error(`MCP_RESOURCE_URL="${resourceUrl}" is not an absolute URL.`);
  }
  const resourcePath = url.pathname.replace(/^\//, '');
  if (resourcePath === '') {
    throw new Error(
      `MCP_RESOURCE_URL="${resourceUrl}" has no path: the MCP endpoint needs one (for example /mcp).`,
    );
  }
  const metadataPath = `${METADATA_PREFIX}/${resourcePath}`;
  return {
    resourcePath,
    metadataPath,
    metadataUrl: `${url.origin}/${metadataPath}`,
    authorizationServer: url.origin,
  };
}

/**
 * Reads the deployment's MCP declaration. Undeclared: `undefined`, the feature is not there.
 * Declared under any strategy other than `local-provider`: the boot fails, naming both settings.
 */
export function resolveMcpConfiguration(
  rawResourceUrl: string | undefined,
  rawStrategy: string | undefined,
): McpConfiguration | undefined {
  const resourceUrl = rawResourceUrl?.trim() ?? '';
  if (resourceUrl === '') return undefined;

  const mode = resolveAuthenticationMode(rawStrategy);
  if (mode !== 'local-provider') {
    throw new Error(
      `MCP_RESOURCE_URL is declared but OAUTH_STRATEGY is "${mode}": the MCP endpoint requires OAUTH_STRATEGY=local-provider.`,
    );
  }
  return { resourceUrl, ...derive(resourceUrl) };
}
