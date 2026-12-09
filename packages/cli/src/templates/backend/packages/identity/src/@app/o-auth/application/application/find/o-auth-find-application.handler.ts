/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import { OAuthApplication } from '@api/graphql.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/application/find/o-auth-find-application.service.js';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindApplicationHandler {
  constructor(private readonly findService: OAuthFindApplicationService) {}

  @Format(OAuthApplicationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplication> {
    const application = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!application) {
      throw new NotFoundException(`OAuthApplication not found`);
    }

    return application;
  }
}
