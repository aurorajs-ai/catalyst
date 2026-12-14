import type { McpConfiguration } from '@app/mcp/domain/index.js';
import { ArgumentsHost, UnauthorizedException } from '@nestjs/common';
import { McpExceptionFilter } from './mcp-exception.filter.js';

const CONFIGURATION: McpConfiguration = {
  resourceUrl: 'https://erp.example/mcp',
  resourcePath: 'mcp',
  metadataPath: '.well-known/oauth-protected-resource/mcp',
  metadataUrl: 'https://erp.example/.well-known/oauth-protected-resource/mcp',
  authorizationServer: 'https://erp.example',
};

function run(
  headers: Record<string, string>,
  exception = new UnauthorizedException({ error: 'invalid_token' }),
) {
  const response = {
    status: vi.fn().mockReturnThis(),
    setHeader: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  const host = {
    switchToHttp: () => ({ getRequest: () => ({ headers }), getResponse: () => response }),
  } as unknown as ArgumentsHost;

  new McpExceptionFilter(CONFIGURATION).catch(exception, host);
  return response;
}

describe('McpExceptionFilter', () => {
  it('points a request with no token to the metadata, without an error code', () => {
    const response = run({});

    expect(response.status).toHaveBeenCalledWith(401);
    expect(response.setHeader).toHaveBeenCalledWith(
      'WWW-Authenticate',
      'Bearer resource_metadata="https://erp.example/.well-known/oauth-protected-resource/mcp"',
    );
  });

  it('adds error="invalid_token" when a bearer token was presented', () => {
    const response = run({ authorization: 'Bearer abc.def.ghi' });

    expect(response.setHeader).toHaveBeenCalledWith(
      'WWW-Authenticate',
      'Bearer error="invalid_token", resource_metadata="https://erp.example/.well-known/oauth-protected-resource/mcp"',
    );
  });

  it('keeps the body the guard produced', () => {
    const exception = new UnauthorizedException({
      statusCode: 401,
      error: 'invalid_token',
      error_description: 'The access token is missing or invalid.',
    });

    const response = run({ authorization: 'Bearer x' }, exception);

    expect(response.json).toHaveBeenCalledWith({
      statusCode: 401,
      error: 'invalid_token',
      error_description: 'The access token is missing or invalid.',
    });
  });
});
