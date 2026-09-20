/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthUpdateApplicationClientByIdInput } from '@api/graphql.js';
import { OAuthDrizzleApplicationClientRepository } from '@app/o-auth/application-client/infrastructure/drizzle/o-auth-drizzle-application-client.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthUpdateApplicationClientByIdService {
  constructor(private readonly repository: OAuthDrizzleApplicationClientRepository) {}

  async main(
    payload: OAuthUpdateApplicationClientByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
