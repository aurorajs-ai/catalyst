/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/session.module.yaml
 */
import { OAuthSession } from '@api/graphql.js';
import { OAuthFindSessionService } from '@app/o-auth/session/application/find/o-auth-find-session.service.js';
import { OAuthSessionFieldSchema } from '@app/o-auth/session/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindSessionHandler {
  constructor(private readonly findService: OAuthFindSessionService) {}

  @Format(OAuthSessionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthSession> {
    const session = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!session) {
      throw new NotFoundException(`OAuthSession not found`);
    }

    return session;
  }
}
