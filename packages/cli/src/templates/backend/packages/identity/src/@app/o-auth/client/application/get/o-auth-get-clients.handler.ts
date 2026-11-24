/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
import { OAuthClient } from '@api/graphql.js';
import { OAuthGetClientsService } from '@app/o-auth/client/application/get/o-auth-get-clients.service.js';
import { OAuthClientFieldSchema } from '@app/o-auth/client/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthGetClientsHandler {
  constructor(private readonly getService: OAuthGetClientsService) {}

  @Format(OAuthClientFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthClient[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
