/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import { OAuthBrowserSession } from '@api/graphql.js';
import { OAuthFindBrowserSessionByIdService } from '@app/o-auth/browser-session/application/find/o-auth-find-browser-session-by-id.service.js';
import { OAuthBrowserSessionFieldSchema } from '@app/o-auth/browser-session/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindBrowserSessionByIdHandler {
  constructor(private readonly findByIdService: OAuthFindBrowserSessionByIdService) {}

  @Format(OAuthBrowserSessionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthBrowserSession> {
    const browserSession = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!browserSession) {
      throw new NotFoundException(`OAuthBrowserSession with id: ${id}, not found`);
    }

    return browserSession;
  }
}
