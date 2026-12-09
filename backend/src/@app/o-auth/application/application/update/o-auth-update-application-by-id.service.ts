/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import { OAuthUpdateApplicationByIdInput } from '@api/graphql.js';
import { OAuthDrizzleApplicationRepository } from '@app/o-auth/application/infrastructure/drizzle/o-auth-drizzle-application.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthUpdateApplicationByIdService {
  constructor(private readonly repository: OAuthDrizzleApplicationRepository) {}

  async main(
    payload: OAuthUpdateApplicationByIdInput,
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
