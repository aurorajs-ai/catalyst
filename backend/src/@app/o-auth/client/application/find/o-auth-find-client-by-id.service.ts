/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
import { OAuthClient } from '@api/graphql.js';
import { OAuthDrizzleClientRepository } from '@app/o-auth/client/infrastructure/drizzle/o-auth-drizzle-client.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindClientByIdService {
  constructor(private readonly repository: OAuthDrizzleClientRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthClient> {
    const client = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return client;
  }
}
