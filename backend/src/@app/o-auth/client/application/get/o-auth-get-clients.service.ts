/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
import { OAuthClient } from '@api/graphql.js';
import { OAuthDrizzleClientRepository } from '@app/o-auth/client/infrastructure/drizzle/o-auth-drizzle-client.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthGetClientsService {
  constructor(private readonly repository: OAuthDrizzleClientRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthClient[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
