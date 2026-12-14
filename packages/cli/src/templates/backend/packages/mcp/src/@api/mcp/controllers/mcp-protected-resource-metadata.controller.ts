import { MCP_CONFIGURATION, type McpConfiguration } from '@app/mcp/domain/index.js';
import { Controller, Get, Inject, NotFoundException } from '@nestjs/common';

export interface McpProtectedResourceMetadata {
  resource: string;
  authorization_servers: string[];
  bearer_methods_supported: string[];
}

/**
 * RFC 9728 protected-resource metadata. Public. The path below is a default: `McpRouteBinder`
 * replaces it with the well-known path derived from `MCP_RESOURCE_URL`. Undeclared: 404.
 */
@Controller('.well-known/oauth-protected-resource/mcp')
export class McpProtectedResourceMetadataController {
  constructor(
    @Inject(MCP_CONFIGURATION) private readonly configuration: McpConfiguration | undefined,
  ) {}

  @Get()
  main(): McpProtectedResourceMetadata {
    if (!this.configuration) throw new NotFoundException();
    return {
      resource: this.configuration.resourceUrl,
      authorization_servers: [this.configuration.authorizationServer],
      bearer_methods_supported: ['header'],
    };
  }
}
