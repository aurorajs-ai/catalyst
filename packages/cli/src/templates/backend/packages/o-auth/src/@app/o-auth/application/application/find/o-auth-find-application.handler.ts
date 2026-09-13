/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { OAuthApplication } from '@api/graphql';
import { OAuthFindApplicationService } from '@app/o-auth/application/application/find/o-auth-find-application.service';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain';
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
