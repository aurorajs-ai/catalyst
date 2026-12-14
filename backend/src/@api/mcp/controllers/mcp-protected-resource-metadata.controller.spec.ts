import type { McpConfiguration } from '@app/mcp/domain/index.js';
import { NotFoundException } from '@nestjs/common';
import { McpProtectedResourceMetadataController } from './mcp-protected-resource-metadata.controller.js';

const CONFIGURATION: McpConfiguration = {
  resourceUrl: 'https://erp.example/mcp',
  resourcePath: 'mcp',
  metadataPath: '.well-known/oauth-protected-resource/mcp',
  metadataUrl: 'https://erp.example/.well-known/oauth-protected-resource/mcp',
  authorizationServer: 'https://erp.example',
};

describe('McpProtectedResourceMetadataController', () => {
  it('describes the resource: exact URL, issuer first, bearer in the header', () => {
    expect(new McpProtectedResourceMetadataController(CONFIGURATION).main()).toEqual({
      resource: 'https://erp.example/mcp',
      authorization_servers: ['https://erp.example'],
      bearer_methods_supported: ['header'],
    });
  });

  it('answers 404 while the resource is not declared', () => {
    expect(() => new McpProtectedResourceMetadataController(undefined).main()).toThrow(
      NotFoundException,
    );
  });
});
