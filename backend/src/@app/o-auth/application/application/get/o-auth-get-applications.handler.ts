/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import { OAuthApplication } from '@api/graphql.js';
import { OAuthGetApplicationsService } from '@app/o-auth/application/application/get/o-auth-get-applications.service.js';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthGetApplicationsHandler {
  constructor(private readonly getService: OAuthGetApplicationsService) {}

  @Format(OAuthApplicationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplication[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
