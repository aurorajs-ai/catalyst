import { createMcpServer } from '@app/mcp/application/index.js';
import {
  MCP_FIELD_SCHEMA_REGISTRY,
  MCP_GRAPHQL_CLIENT,
  MCP_MODULE_ENTRIES,
  type McpFieldSchemaRegistry,
  type McpGraphqlClient,
  type McpModuleEntry,
} from '@app/mcp/domain/index.js';
import { BearerOnly } from '@aurora/modules/authentication/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  Controller,
  Delete,
  Get,
  Inject,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { McpExceptionFilter, McpGuard } from '../infrastructure/index.js';

/**
 * The MCP endpoint (Streamable HTTP, stateless: no session id, one server per request). The
 * `mcp` path below is a default: `McpRouteBinder` replaces it with the path of `MCP_RESOURCE_URL`
 * before the router reads it.
 */
@Controller('mcp')
// An MCP client is not a browser: a session cookie is no credential here.
@BearerOnly()
@UseGuards(McpGuard)
@UseFilters(McpExceptionFilter)
export class McpController {
  constructor(
    @Inject(MCP_MODULE_ENTRIES) private readonly entries: McpModuleEntry[],
    @Inject(MCP_FIELD_SCHEMA_REGISTRY) private readonly registry: McpFieldSchemaRegistry,
    @Inject(MCP_GRAPHQL_CLIENT) private readonly graphql: McpGraphqlClient,
  ) {}

  @Post()
  async main(
    @Req() req: Request & { user: { dPermissions: { all: string[] } } },
    @Res() res: Response,
  ): Promise<void> {
    const server = createMcpServer({
      entries: this.entries,
      registry: this.registry,
      graphql: this.graphql,
      permissions: req.user.dPermissions.all,
      authorization: req.headers.authorization as string,
    });
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    res.on('close', () => {
      void transport.close();
      void server.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  }

  /** Stateless: there is no server-to-client stream or session to close (MCP transport spec). */
  @Get()
  methodNotAllowed(@Res() res: Response): void {
    this.replyMethodNotAllowed(res);
  }

  // Own method: stacking `@Get() @Delete()` keeps only the last route metadata, so GET would 404.
  @Delete()
  deleteNotAllowed(@Res() res: Response): void {
    this.replyMethodNotAllowed(res);
  }

  private replyMethodNotAllowed(res: Response): void {
    res
      .status(405)
      .setHeader('Allow', 'POST')
      .json({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed.' }, id: null });
  }
}
