import {
  MCP_CONFIGURATION,
  MCP_GRAPHQL_CLIENT,
  resolveMcpConfiguration,
} from '@app/mcp/domain/index.js';
import { McpGraphqlHttpClient, McpWiringValidator } from '@app/mcp/infrastructure/index.js';
import { boundedContexts, permissions } from '@app/mcp/mcp.seed.js';
import {
  AuthenticationJwtGuard,
  AuthenticationModule,
} from '@aurora/modules/authentication/index.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { mcpProviderBindings } from '@config/mcp/index.js';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { McpController, McpProtectedResourceMetadataController } from './controllers/index.js';
import { McpExceptionFilter, McpGuard } from './infrastructure/index.js';
import { McpRouteBinder } from './routing/index.js';

/**
 * Read-only MCP server over the application's own GraphQL (see `@app/mcp/README.md`). The `mcp`
 * package: the field-schema registry and the module entries arrive under DI tokens bound in
 * `@config/mcp/`. It consumes the authentication guard through the barrel and is never imported by
 * `AuthenticationModule` (HR-MODGRAPH-001).
 *
 * `MCP_RESOURCE_URL` is read once at boot: undeclared, no route answers; declared under a strategy
 * other than `local-provider`, the boot fails.
 */
@Module({
  // For `AudienceConfinementService`: the loopback client sends the secret that service owns.
  imports: [AuthenticationModule],
  controllers: [McpController, McpProtectedResourceMetadataController],
  providers: [
    AuthenticationJwtGuard,
    McpGuard,
    McpExceptionFilter,
    McpRouteBinder,
    McpWiringValidator,
    {
      provide: MCP_CONFIGURATION,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        resolveMcpConfiguration(
          configService.get<string>('MCP_RESOURCE_URL'),
          configService.get<string>('OAUTH_STRATEGY'),
        ),
    },
    { provide: MCP_GRAPHQL_CLIENT, useClass: McpGraphqlHttpClient },
    ...mcpProviderBindings,
    // Hands `mcp.access` to IAM, which collects it at boot (inert without IAM).
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
  ],
})
export class McpModule {}
