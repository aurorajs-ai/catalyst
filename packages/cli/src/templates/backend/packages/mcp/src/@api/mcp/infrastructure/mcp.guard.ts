import {
  MCP_ACCESS_PERMISSION,
  MCP_CONFIGURATION,
  type McpConfiguration,
} from '@app/mcp/domain/index.js';
import { AuthenticationJwtGuard } from '@aurora/modules/authentication/index.js';
import { Api } from '@aurorajs.dev/core-back';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { firstValueFrom, isObservable } from 'rxjs';

/**
 * Guard of the MCP endpoint. It composes `AuthenticationJwtGuard` (signature, issuer, `typ`, row
 * liveness, active account) and then requires the token to have been issued for THIS resource:
 * `aud` equal to `MCP_RESOURCE_URL`, so a token issued to an application is refused here. Last, the
 * account must hold `mcp.access`: 403, never 401, because a 401 makes the MCP client restart the
 * OAuth flow in a loop, and the token is valid, only the account is not allowed.
 *
 * Undeclared resource: 404, before any authentication, as if the route did not exist.
 */
@Injectable()
export class McpGuard implements CanActivate {
  constructor(
    private readonly jwtGuard: AuthenticationJwtGuard,
    @Inject(MCP_CONFIGURATION) private readonly configuration: McpConfiguration | undefined,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!this.configuration) throw new NotFoundException();

    const verdict = this.jwtGuard.canActivate(context);
    const authenticated = isObservable(verdict) ? await firstValueFrom(verdict) : await verdict;
    if (!authenticated) return false;

    const { user } = Api.getRequestFromExecutionContext<{
      user?: { audience?: string | null; dPermissions?: { all?: string[] } };
    }>(context);
    if (user?.audience !== this.configuration.resourceUrl) {
      throw new UnauthorizedException({
        statusCode: 401,
        error: 'invalid_token',
        error_description: 'The access token was not issued for this resource.',
      });
    }
    if (!user.dPermissions?.all?.includes(MCP_ACCESS_PERMISSION)) {
      throw new ForbiddenException({
        statusCode: 403,
        error: 'forbidden',
        error_description: `The account lacks the ${MCP_ACCESS_PERMISSION} permission.`,
      });
    }
    return true;
  }
}
