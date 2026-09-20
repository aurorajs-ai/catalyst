/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import { OAuthClient } from '@api/graphql.js';
import { OAuthFindClientService } from '@app/o-auth/client/application/find/o-auth-find-client.service.js';
import { OAuthClientFieldSchema } from '@app/o-auth/client/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindClientHandler {
  constructor(private readonly findService: OAuthFindClientService) {}

  @Format(OAuthClientFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthClient> {
    const client = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!client) {
      throw new NotFoundException(`OAuthClient not found`);
    }

    return client;
  }
}
