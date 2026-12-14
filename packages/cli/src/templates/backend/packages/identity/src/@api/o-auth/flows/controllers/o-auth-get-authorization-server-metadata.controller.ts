import {
  type OAuthAuthorizationServerMetadata,
  OAuthGetAuthorizationServerMetadataHandler,
} from '@app/o-auth/flows/index.js';
import { Controller, Get } from '@nestjs/common';

/**
 * RFC 8414 authorization-server metadata. Public, mounted at the root path (NOT under the `/api`
 * global prefix; `main.ts` excludes `.well-known/oauth-authorization-server`). The handler answers
 * 404 while `MCP_RESOURCE_URL` is not declared.
 */
@Controller()
export class OAuthGetAuthorizationServerMetadataController {
  constructor(private readonly handler: OAuthGetAuthorizationServerMetadataHandler) {}

  @Get('.well-known/oauth-authorization-server')
  main(): OAuthAuthorizationServerMetadata {
    return this.handler.main();
  }
}
