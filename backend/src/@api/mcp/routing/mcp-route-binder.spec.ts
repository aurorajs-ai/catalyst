import type { McpConfiguration } from '@app/mcp/domain/index.js';
import { PATH_METADATA } from '@nestjs/common/constants.js';
import { McpController, McpProtectedResourceMetadataController } from '../controllers/index.js';
import { McpRouteBinder } from './mcp-route-binder.js';

const pathOf = (controller: object): string => Reflect.getMetadata(PATH_METADATA, controller);

describe('McpRouteBinder', () => {
  const defaults = {
    endpoint: pathOf(McpController),
    metadata: pathOf(McpProtectedResourceMetadataController),
  };
  afterEach(() => {
    Reflect.defineMetadata(PATH_METADATA, defaults.endpoint, McpController);
    Reflect.defineMetadata(
      PATH_METADATA,
      defaults.metadata,
      McpProtectedResourceMetadataController,
    );
  });

  it('mounts both controllers at the paths derived from the declared URL', () => {
    const configuration: McpConfiguration = {
      resourceUrl: 'https://erp.example/api/v1/mcp',
      resourcePath: 'api/v1/mcp',
      metadataPath: '.well-known/oauth-protected-resource/api/v1/mcp',
      metadataUrl: 'https://erp.example/.well-known/oauth-protected-resource/api/v1/mcp',
      authorizationServer: 'https://erp.example',
    };

    new McpRouteBinder(configuration);

    expect(pathOf(McpController)).toBe('api/v1/mcp');
    expect(pathOf(McpProtectedResourceMetadataController)).toBe(
      '.well-known/oauth-protected-resource/api/v1/mcp',
    );
  });

  it('leaves the controllers on their defaults while the resource is not declared', () => {
    new McpRouteBinder(undefined);

    expect(pathOf(McpController)).toBe(defaults.endpoint);
    expect(pathOf(McpProtectedResourceMetadataController)).toBe(defaults.metadata);
  });
});
