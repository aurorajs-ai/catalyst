/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubApp } from '@api/graphql';
import { HubFindAppService } from '@app/hub/app';
import { HubAppFieldSchema } from '@app/hub/app/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class HubFindAppHandler {
  constructor(private readonly findService: HubFindAppService) {}

  @Format(HubAppFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubApp> {
    const app = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!app) {
      throw new NotFoundException(`HubApp not found`);
    }

    return app;
  }
}
