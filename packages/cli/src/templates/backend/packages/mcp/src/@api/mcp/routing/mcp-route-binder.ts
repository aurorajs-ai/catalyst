import { MCP_CONFIGURATION, type McpConfiguration } from '@app/mcp/domain/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { PATH_METADATA } from '@nestjs/common/constants.js';
import { McpController, McpProtectedResourceMetadataController } from '../controllers/index.js';

/**
 * Mounts the two controllers at the paths of the declared `MCP_RESOURCE_URL`. A controller path is
 * normally fixed by its decorator, but this one is deployment configuration, and `.env` is only
 * readable once Nest has built the `ConfigModule`, later than any decorator runs. Nest reads the
 * path metadata when it registers routes, which happens after every provider is instantiated, so
 * setting it here, in a constructor, is early enough and needs no second source of the URL.
 *
 * Undeclared: nothing is rebound; both controllers answer 404 on their default paths.
 */
@Injectable()
export class McpRouteBinder {
  constructor(@Inject(MCP_CONFIGURATION) configuration: McpConfiguration | undefined) {
    if (!configuration) return;
    Reflect.defineMetadata(PATH_METADATA, configuration.resourcePath, McpController);
    Reflect.defineMetadata(
      PATH_METADATA,
      configuration.metadataPath,
      McpProtectedResourceMetadataController,
    );
  }
}
