/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import { OAuthClient } from '@api/graphql.js';
import { OAuthDrizzleClientRepository } from '@app/o-auth/client/infrastructure/drizzle/o-auth-drizzle-client.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindClientService {
  constructor(private readonly repository: OAuthDrizzleClientRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthClient> {
    const client = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return client;
  }
}
