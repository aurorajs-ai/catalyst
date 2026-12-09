/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { HubApp } from '@api/graphql.js';
import { HubDrizzleAppRepository } from '@app/hub/app/infrastructure/drizzle/hub-drizzle-app.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubFindAppService {
  constructor(private readonly repository: HubDrizzleAppRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubApp> {
    const app = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return app;
  }
}
