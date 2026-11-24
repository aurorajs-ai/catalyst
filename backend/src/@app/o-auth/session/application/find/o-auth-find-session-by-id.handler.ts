/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/session.module.yaml
 */
import { OAuthSession } from '@api/graphql.js';
import { OAuthFindSessionByIdService } from '@app/o-auth/session/application/find/o-auth-find-session-by-id.service.js';
import { OAuthSessionFieldSchema } from '@app/o-auth/session/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindSessionByIdHandler {
  constructor(private readonly findByIdService: OAuthFindSessionByIdService) {}

  @Format(OAuthSessionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthSession> {
    const session = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!session) {
      throw new NotFoundException(`OAuthSession with id: ${id}, not found`);
    }

    return session;
  }
}
