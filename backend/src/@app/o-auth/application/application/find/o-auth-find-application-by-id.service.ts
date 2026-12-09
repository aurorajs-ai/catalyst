/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import { OAuthApplication } from '@api/graphql.js';
import { OAuthDrizzleApplicationRepository } from '@app/o-auth/application/infrastructure/drizzle/o-auth-drizzle-application.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindApplicationByIdService {
  constructor(private readonly repository: OAuthDrizzleApplicationRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplication> {
    const application = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return application;
  }
}
