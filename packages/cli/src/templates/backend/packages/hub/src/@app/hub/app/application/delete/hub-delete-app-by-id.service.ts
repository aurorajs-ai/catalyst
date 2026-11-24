/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { HubDrizzleAppRepository } from '@app/hub/app/infrastructure/drizzle/hub-drizzle-app.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubDeleteAppByIdService {
  constructor(private readonly repository: HubDrizzleAppRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const app = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(app.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
