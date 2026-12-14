import { MCP_CONFIGURATION, type McpConfiguration } from '@app/mcp/domain/index.js';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';

/**
 * Renders the 401 of the MCP endpoint with `WWW-Authenticate: Bearer resource_metadata="…"` (RFC
 * 9728 §5.1), which MCP clients follow to discover the authorization server. `error="invalid_token"`
 * is added only when a bearer token was presented. The generic guard's RFC 6750 header lacks
 * `resource_metadata`, so it is overwritten here, for this route only.
 */
@Catch(UnauthorizedException)
@Injectable()
export class McpExceptionFilter implements ExceptionFilter<UnauthorizedException> {
  constructor(
    @Inject(MCP_CONFIGURATION) private readonly configuration: McpConfiguration | undefined,
  ) {}

  catch(exception: UnauthorizedException, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const tokenPresented = /^Bearer\s+\S+/i.test(request.headers.authorization ?? '');
    const parameters = [
      ...(tokenPresented ? ['error="invalid_token"'] : []),
      ...(this.configuration ? [`resource_metadata="${this.configuration.metadataUrl}"`] : []),
    ];

    response
      .status(401)
      .setHeader('WWW-Authenticate', `Bearer ${parameters.join(', ')}`)
      .json(exception.getResponse());
  }
}
