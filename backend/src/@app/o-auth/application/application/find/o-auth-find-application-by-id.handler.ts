/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { OAuthApplication } from '@api/graphql';
import { OAuthFindApplicationByIdService } from '@app/o-auth/application';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindApplicationByIdHandler {
  constructor(private readonly findByIdService: OAuthFindApplicationByIdService) {}

  @Format(OAuthApplicationFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplication> {
    const application = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!application) {
      throw new NotFoundException(`OAuthApplication with id: ${id}, not found`);
    }

    return application;
  }
}
