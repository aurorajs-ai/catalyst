/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubApp } from '@api/graphql';
import { HubFindAppByIdService } from '@app/hub/app';
import { HubAppFieldSchema } from '@app/hub/app/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class HubFindAppByIdHandler {
  constructor(private readonly findByIdService: HubFindAppByIdService) {}

  @Format(HubAppFieldSchema)
  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<HubApp> {
    const app = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!app) {
      throw new NotFoundException(`HubApp with id: ${id}, not found`);
    }

    return app;
  }
}
