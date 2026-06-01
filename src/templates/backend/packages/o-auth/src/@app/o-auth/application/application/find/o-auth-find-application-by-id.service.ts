/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { OAuthApplication } from '@api/graphql';
import { OAuthSequelizeApplicationRepository } from '@app/o-auth/application';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindApplicationByIdService {
  constructor(private readonly repository: OAuthSequelizeApplicationRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplication> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
